const { Huesped, Reserva } = require('../modelos');
const { AppError, errores } = require('../middleware/error.middleware');
const ValidacionMiddleware = require('../middleware/validacion.middleware');

class HuespedController {
  // Obtener todos los huéspedes
  static obtenerHuespedes = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.paginacion, 'query'),
    
    async (req, res, next) => {
      try {
        const { 
          pagina = 1, 
          limite = 10, 
          buscar,
          categoria,
          pais 
        } = req.query;

        const filtro = { activo: true };
        
        if (categoria) filtro['estadisticas.categoria'] = categoria;
        if (pais) filtro.paisOrigen = pais;

        // Búsqueda por texto
        if (buscar) {
          filtro.$or = [
            { nombres: { $regex: buscar, $options: 'i' } },
            { apellidos: { $regex: buscar, $options: 'i' } },
            { email: { $regex: buscar, $options: 'i' } },
            { numeroDocumento: { $regex: buscar, $options: 'i' } }
          ];
        }

        const huespedes = await Huesped.find(filtro)
          .sort({ fechaRegistro: -1 })
          .skip((pagina - 1) * limite)
          .limit(parseInt(limite));

        const total = await Huesped.countDocuments(filtro);

        res.json({
          success: true,
          data: { huespedes },
          paginacion: {
            total,
            pagina: parseInt(pagina),
            limite: parseInt(limite),
            paginasTotales: Math.ceil(total / limite)
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener huésped por ID
  static obtenerHuesped = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const huesped = await Huesped.findById(req.params.id);
        
        if (!huesped) {
          throw errores.noEncontrado('Huésped no encontrado');
        }

        // Obtener reservas del huésped
        const reservas = await Reserva.find({
          huespedPrincipal: huesped._id
        })
        .sort({ fechaEntrada: -1 })
        .limit(10)
        .populate('habitaciones.habitacion', 'numero tipo');

        // Obtener estadísticas detalladas
        const estadisticas = await this.obtenerEstadisticasHuesped(huesped._id);

        res.json({
          success: true,
          data: {
            huesped,
            reservas,
            estadisticas
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Crear huésped
  static crearHuesped = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.huesped),
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const datosHuesped = req.body;

        // Verificar si el email ya existe
        const huespedExistenteEmail = await Huesped.findOne({ 
          email: datosHuesped.email 
        });
        
        if (huespedExistenteEmail) {
          throw errores.conflicto('El email ya está registrado');
        }

        // Verificar si el documento ya existe
        const huespedExistenteDocumento = await Huesped.findOne({ 
          numeroDocumento: datosHuesped.numeroDocumento 
        });
        
        if (huespedExistenteDocumento) {
          throw errores.conflicto('El número de documento ya está registrado');
        }

        // Crear huésped
        const huesped = await Huesped.create({
          ...datosHuesped,
          usuarioRegistro: req.usuario._id
        });

        res.status(201).json({
          success: true,
          data: { huesped },
          message: 'Huésped creado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Actualizar huésped
  static actualizarHuesped = [
    ValidacionMiddleware.validarObjectId('id'),
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const datosActualizacion = req.body;

        const huesped = await Huesped.findById(id);
        
        if (!huesped) {
          throw errores.noEncontrado('Huésped no encontrado');
        }

        // Verificar si se está cambiando el email
        if (datosActualizacion.email && datosActualizacion.email !== huesped.email) {
          const huespedConEmail = await Huesped.findOne({ 
            email: datosActualizacion.email,
            _id: { $ne: id }
          });
          
          if (huespedConEmail) {
            throw errores.conflicto('El email ya está registrado por otro huésped');
          }
        }

        // Verificar si se está cambiando el documento
        if (datosActualizacion.numeroDocumento && datosActualizacion.numeroDocumento !== huesped.numeroDocumento) {
          const huespedConDocumento = await Huesped.findOne({ 
            numeroDocumento: datosActualizacion.numeroDocumento,
            _id: { $ne: id }
          });
          
          if (huespedConDocumento) {
            throw errores.conflicto('El número de documento ya está registrado por otro huésped');
          }
        }

        // Actualizar huésped
        Object.assign(huesped, datosActualizacion);
        huesped.usuarioModificacion = req.usuario._id;
        
        await huesped.save();

        res.json({
          success: true,
          data: { huesped },
          message: 'Huésped actualizado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Eliminar huésped (soft delete)
  static eliminarHuesped = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const huesped = await Huesped.findById(req.params.id);
        
        if (!huesped) {
          throw errores.noEncontrado('Huésped no encontrado');
        }

        // Verificar si tiene reservas activas
        const reservasActivas = await Reserva.find({
          huespedPrincipal: huesped._id,
          estado: { $in: ['confirmada', 'check-in', 'en-estadia'] },
          fechaSalida: { $gte: new Date() }
        });

        if (reservasActivas.length > 0) {
          throw errores.conflicto('No se puede eliminar un huésped con reservas activas');
        }

        // Soft delete
        huesped.activo = false;
        await huesped.save();

        res.json({
          success: true,
          message: 'Huésped eliminado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Buscar huéspedes
  static buscarHuespedes = async (req, res, next) => {
    try {
      const { termino } = req.query;

      if (!termino || termino.length < 2) {
        throw errores.validacion('El término de búsqueda debe tener al menos 2 caracteres');
      }

      const huespedes = await Huesped.find({
        activo: true,
        $or: [
          { nombres: { $regex: termino, $options: 'i' } },
          { apellidos: { $regex: termino, $options: 'i' } },
          { email: { $regex: termino, $options: 'i' } },
          { numeroDocumento: { $regex: termino, $options: 'i' } },
          { telefono: { $regex: termino, $options: 'i' } }
        ]
      })
      .limit(10)
      .select('nombres apellidos email telefono numeroDocumento estadisticas.categoria');

      res.json({
        success: true,
        data: huespedes
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener estadísticas de huéspedes
  static obtenerEstadisticas = async (req, res, next) => {
    try {
      // Estadísticas generales
      const totalHuespedes = await Huesped.countDocuments({ activo: true });
      
      const porCategoria = await Huesped.aggregate([
        {
          $match: { activo: true }
        },
        {
          $group: {
            _id: '$estadisticas.categoria',
            cantidad: { $sum: 1 },
            gastoPromedio: { $avg: '$estadisticas.gastoTotal' },
            estanciasPromedio: { $avg: '$estadisticas.totalEstancias' }
          }
        },
        {
          $sort: { cantidad: -1 }
        }
      ]);

      const porPais = await Huesped.aggregate([
        {
          $match: { activo: true }
        },
        {
          $group: {
            _id: '$paisOrigen',
            cantidad: { $sum: 1 }
          }
        },
        {
          $sort: { cantidad: -1 }
        },
        {
          $limit: 10
        }
      ]);

      // Huéspedes frecuentes
      const huespedesFrecuentes = await Huesped.find({ activo: true })
        .sort({ 'estadisticas.totalEstancias': -1 })
        .limit(5)
        .select('nombres apellidos email estadisticas');

      // Nuevos huéspedes este mes
      const inicioMes = new Date();
      inicioMes.setDate(1);
      inicioMes.setHours(0, 0, 0, 0);

      const nuevosEsteMes = await Huesped.countDocuments({
        activo: true,
        fechaRegistro: { $gte: inicioMes }
      });

      // Tendencias
      const tendencia = await this.analizarTendenciaHuespedes();

      res.json({
        success: true,
        data: {
          totalHuespedes,
          porCategoria,
          porPais,
          huespedesFrecuentes,
          nuevosEsteMes,
          tendencia
        }
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener historial completo de huésped
  static obtenerHistorial = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;

        const huesped = await Huesped.findById(id);
        
        if (!huesped) {
          throw errores.noEncontrado('Huésped no encontrado');
        }

        // Obtener todas las reservas
        const reservas = await Reserva.find({
          huespedPrincipal: id
        })
        .sort({ fechaEntrada: -1 })
        .populate('habitaciones.habitacion', 'numero tipo')
        .populate('usuarioCreacion', 'nombres apellidos');

        // Calcular estadísticas detalladas
        const estadisticas = await this.obtenerEstadisticasHuesped(id);

        // Obtener preferencias de consumo (si estuviera implementado)
        const preferencias = await this.obtenerPreferenciasHuesped(id);

        res.json({
          success: true,
          data: {
            huesped,
            reservas,
            estadisticas,
            preferencias
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Agregar nota a huésped
  static agregarNota = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { contenido } = req.body;

        const huesped = await Huesped.findById(id);
        
        if (!huesped) {
          throw errores.noEncontrado('Huésped no encontrado');
        }

        await huesped.agregarNota(contenido, req.usuario._id);

        res.json({
          success: true,
          message: 'Nota agregada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Actualizar categoría de huésped
  static actualizarCategoria = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { categoria } = req.body;

        const categoriasValidas = ['bronce', 'plata', 'oro', 'platino', 'diamante'];
        
        if (!categoriasValidas.includes(categoria)) {
          throw errores.validacion(`Categoría inválida. Válidas: ${categoriasValidas.join(', ')}`);
        }

        const huesped = await Huesped.findById(id);
        
        if (!huesped) {
          throw errores.noEncontrado('Huésped no encontrado');
        }

        huesped.estadisticas.categoria = categoria;
        await huesped.save();

        // Agregar nota
        await huesped.agregarNota(
          `Categoría actualizada a ${categoria}`,
          req.usuario._id
        );

        res.json({
          success: true,
          data: { huesped },
          message: `Categoría actualizada a ${categoria}`
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener huéspedes por nacionalidad
  static obtenerPorNacionalidad = async (req, res, next) => {
    try {
      const { pais } = req.params;
      const { pagina = 1, limite = 10 } = req.query;

      const huespedes = await Huesped.find({
        activo: true,
        paisOrigen: pais
      })
      .sort({ fechaRegistro: -1 })
      .skip((pagina - 1) * limite)
      .limit(parseInt(limite));

      const total = await Huesped.countDocuments({
        activo: true,
        paisOrigen: pais
      });

      // Estadísticas del país
      const estadisticasPais = await Huesped.aggregate([
        {
          $match: {
            activo: true,
            paisOrigen: pais
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            gastoTotal: { $sum: '$estadisticas.gastoTotal' },
            estanciasTotales: { $sum: '$estadisticas.totalEstancias' },
            categoriaPromedio: {
              $avg: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$estadisticas.categoria', 'bronce'] }, then: 1 },
                    { case: { $eq: ['$estadisticas.categoria', 'plata'] }, then: 2 },
                    { case: { $eq: ['$estadisticas.categoria', 'oro'] }, then: 3 },
                    { case: { $eq: ['$estadisticas.categoria', 'platino'] }, then: 4 },
                    { case: { $eq: ['$estadisticas.categoria', 'diamante'] }, then: 5 }
                  ],
                  default: 1
                }
              }
            }
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          pais,
          huespedes,
          estadisticas: estadisticasPais[0] || {}
        },
        paginacion: {
          total,
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          paginasTotales: Math.ceil(total / limite)
        }
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener huéspedes por categoría
  static obtenerPorCategoria = async (req, res, next) => {
    try {
      const { categoria } = req.params;
      const { pagina = 1, limite = 10 } = req.query;

      const categoriasValidas = ['bronce', 'plata', 'oro', 'platino', 'diamante'];
      
      if (!categoriasValidas.includes(categoria)) {
        throw errores.validacion(`Categoría inválida. Válidas: ${categoriasValidas.join(', ')}`);
      }

      const huespedes = await Huesped.find({
        activo: true,
        'estadisticas.categoria': categoria
      })
      .sort({ 'estadisticas.gastoTotal': -1 })
      .skip((pagina - 1) * limite)
      .limit(parseInt(limite));

      const total = await Huesped.countDocuments({
        activo: true,
        'estadisticas.categoria': categoria
      });

      res.json({
        success: true,
        data: { huespedes },
        paginacion: {
          total,
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          paginasTotales: Math.ceil(total / limite)
        }
      });

    } catch (error) {
      next(error);
    }
  };

  // Métodos auxiliares
  static obtenerEstadisticasHuesped = async (huespedId) => {
    const reservas = await Reserva.find({
      huespedPrincipal: huespedId,
      estado: { $ne: 'cancelada' }
    });

    let totalNoches = 0;
    let totalGasto = 0;
    let reservasCanceladas = 0;
    const mesesVisitados = new Set();

    reservas.forEach(reserva => {
      if (reserva.estado === 'cancelada') {
        reservasCanceladas++;
      } else {
        totalNoches += reserva.noches || 0;
        totalGasto += reserva.total || 0;
        
        // Agregar mes de visita
        const mes = reserva.fechaEntrada.toISOString().slice(0, 7);
        mesesVisitados.add(mes);
      }
    });

    const huesped = await Huesped.findById(huespedId);
    const antiguedadMeses = Math.floor(
      (new Date() - new Date(huesped.fechaRegistro)) / 
      (1000 * 60 * 60 * 24 * 30)
    );

    return {
      totalReservas: reservas.length,
      reservasCanceladas,
      totalNoches,
      totalGasto,
      nochesPromedio: reservas.length > 0 ? Math.round(totalNoches / reservas.length) : 0,
      gastoPromedio: reservas.length > 0 ? Math.round(totalGasto / reservas.length) : 0,
      mesesVisitados: mesesVisitados.size,
      antiguedadMeses,
      tasaCancelacion: reservas.length > 0 
        ? Math.round((reservasCanceladas / reservas.length) * 100) 
        : 0,
      ultimaVisita: huesped.estadisticas.ultimaVisita,
      proximaVisita: await this.obtenerProximaVisita(huespedId)
    };
  };

  static obtenerProximaVisita = async (huespedId) => {
    const proximaReserva = await Reserva.findOne({
      huespedPrincipal: huespedId,
      estado: { $in: ['confirmada', 'pendiente'] },
      fechaEntrada: { $gte: new Date() }
    })
    .sort({ fechaEntrada: 1 })
    .select('fechaEntrada fechaSalida habitaciones');

    return proximaReserva;
  };

  static analizarTendenciaHuespedes = async () => {
    const seisMesesAtras = new Date();
    seisMesesAtras.setMonth(seisMesesAtras.getMonth() - 6);

    const registrosPorMes = await Huesped.aggregate([
      {
        $match: {
          fechaRegistro: { $gte: seisMesesAtras }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$fechaRegistro' }
          },
          cantidad: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    if (registrosPorMes.length < 2) {
      return { direccion: 'insuficiente_datos', crecimiento: 0 };
    }

    const ultimoMes = registrosPorMes[registrosPorMes.length - 1];
    const penultimoMes = registrosPorMes[registrosPorMes.length - 2];

    const crecimiento = ultimoMes.cantidad - penultimoMes.cantidad;
    const porcentajeCrecimiento = penultimoMes.cantidad > 0 
      ? Math.round((crecimiento / penultimoMes.cantidad) * 100) 
      : 100;

    let direccion;
    if (crecimiento > 5) {
      direccion = 'fuerte_crecimiento';
    } else if (crecimiento > 0) {
      direccion = 'crecimiento';
    } else if (crecimiento < -5) {
      direccion = 'fuerte_decrecimiento';
    } else if (crecimiento < 0) {
      direccion = 'decrecimiento';
    } else {
      direccion = 'estable';
    }

    return {
      direccion,
      crecimiento,
      porcentajeCrecimiento,
      ultimoMes: {
        mes: ultimoMes._id,
        registros: ultimoMes.cantidad
      },
      tendenciaMensual: registrosPorMes
    };
  };

  static obtenerPreferenciasHuesped = async (huespedId) => {
    // En un sistema real, esto se obtendría de los consumos y reservas
    const reservas = await Reserva.find({
      huespedPrincipal: huespedId
    })
    .select('habitaciones.habitacion preferencias')
    .populate('habitaciones.habitacion', 'tipo categoria');

    const preferencias = {
      tiposHabitacion: {},
      temporadas: {},
      servicios: []
    };

    reservas.forEach(reserva => {
      // Tipo de habitación preferido
      reserva.habitaciones.forEach(hab => {
        const tipo = hab.habitacion?.tipo;
        if (tipo) {
          preferencias.tiposHabitacion[tipo] = (preferencias.tiposHabitacion[tipo] || 0) + 1;
        }
      });

      // Temporada preferida (basada en fechas de reserva)
      const mes = reserva.fechaEntrada.getMonth();
      preferencias.temporadas[mes] = (preferencias.temporadas[mes] || 0) + 1;

      // Preferencias de la reserva
      if (reserva.preferencias) {
        preferencias.servicios.push(reserva.preferencias);
      }
    });

    // Ordenar por frecuencia
    preferencias.tipoPreferido = Object.entries(preferencias.tiposHabitacion)
      .sort((a, b) => b[1] - a[1])
      .map(([tipo]) => tipo)[0];

    preferencias.temporadaPreferida = Object.entries(preferencias.temporadas)
      .sort((a, b) => b[1] - a[1])
      .map(([mes]) => parseInt(mes))[0];

    return preferencias;
  };
}

module.exports = HuespedController;