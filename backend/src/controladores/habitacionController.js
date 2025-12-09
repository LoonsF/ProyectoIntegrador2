const { Habitacion, Reserva } = require('../modelos');
const { AppError, errores } = require('../middleware/error.middleware');
const ValidacionMiddleware = require('../middleware/validacion.middleware');
const DisponibilidadService = require('../servicios/disponibilidad.service');

class HabitacionController {
  // Obtener todas las habitaciones
  static obtenerHabitaciones = async (req, res, next) => {
    try {
      const { 
        pagina = 1, 
        limite = 10, 
        estado, 
        tipo, 
        categoria, 
        piso,
        disponible 
      } = req.query;

      const filtro = { activa: true };
      
      if (estado) filtro.estado = estado;
      if (tipo) filtro.tipo = tipo;
      if (categoria) filtro.categoria = categoria;
      if (piso) filtro.piso = piso;
      if (disponible !== undefined) {
        filtro.disponibleParaReservar = disponible === 'true';
      }

      const habitaciones = await Habitacion.find(filtro)
        .sort({ piso: 1, numero: 1 })
        .skip((pagina - 1) * limite)
        .limit(parseInt(limite));

      const total = await Habitacion.countDocuments(filtro);

      // Calcular estadísticas
      const estadisticas = await this.obtenerEstadisticasHabitaciones();

      res.json({
        success: true,
        data: { habitaciones },
        estadisticas,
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

  // Obtener habitación por ID
  static obtenerHabitacion = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const habitacion = await Habitacion.findById(req.params.id);
        
        if (!habitacion) {
          throw errores.noEncontrado('Habitación no encontrada');
        }

        // Obtener reservas activas
        const reservasActivas = await Reserva.find({
          'habitaciones.habitacion': habitacion._id,
          estado: { $in: ['check-in', 'en-estadia'] }
        }).populate('huespedPrincipal', 'nombres apellidos');

        // Obtener próximas reservas
        const proximasReservas = await Reserva.find({
          'habitaciones.habitacion': habitacion._id,
          estado: 'confirmada',
          fechaEntrada: { $gte: new Date() }
        })
        .sort({ fechaEntrada: 1 })
        .limit(5)
        .populate('huespedPrincipal', 'nombres apellidos');

        res.json({
          success: true,
          data: {
            habitacion,
            reservasActivas,
            proximasReservas
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Crear habitación
  static crearHabitacion = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.habitacion),
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const datosHabitacion = req.body;

        // Verificar si el número de habitación ya existe
        const habitacionExistente = await Habitacion.findOne({ 
          numero: datosHabitacion.numero 
        });
        
        if (habitacionExistente) {
          throw errores.conflicto('El número de habitación ya existe');
        }

        // Crear habitación
        const habitacion = await Habitacion.create({
          ...datosHabitacion,
          usuarioCreacion: req.usuario._id
        });

        res.status(201).json({
          success: true,
          data: { habitacion },
          message: 'Habitación creada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Actualizar habitación
  static actualizarHabitacion = [
    ValidacionMiddleware.validarObjectId('id'),
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const datosActualizacion = req.body;

        const habitacion = await Habitacion.findById(id);
        
        if (!habitacion) {
          throw errores.noEncontrado('Habitación no encontrada');
        }

        // Verificar si se está cambiando el número
        if (datosActualizacion.numero && datosActualizacion.numero !== habitacion.numero) {
          const habitacionConNumero = await Habitacion.findOne({ 
            numero: datosActualizacion.numero,
            _id: { $ne: id }
          });
          
          if (habitacionConNumero) {
            throw errores.conflicto('El número de habitación ya está en uso');
          }
        }

        // Actualizar habitación
        Object.assign(habitacion, datosActualizacion);
        habitacion.usuarioModificacion = req.usuario._id;
        
        await habitacion.save();

        res.json({
          success: true,
          data: { habitacion },
          message: 'Habitación actualizada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Eliminar habitación (soft delete)
  static eliminarHabitacion = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const habitacion = await Habitacion.findById(req.params.id);
        
        if (!habitacion) {
          throw errores.noEncontrado('Habitación no encontrada');
        }

        // Verificar si hay reservas activas o futuras
        const reservasActivas = await Reserva.find({
          'habitaciones.habitacion': habitacion._id,
          estado: { $in: ['confirmada', 'check-in', 'en-estadia'] },
          fechaSalida: { $gte: new Date() }
        });

        if (reservasActivas.length > 0) {
          throw errores.conflicto('No se puede eliminar una habitación con reservas activas o futuras');
        }

        // Soft delete
        habitacion.activa = false;
        habitacion.disponibleParaReservar = false;
        habitacion.estado = 'fuera-servicio';
        await habitacion.save();

        res.json({
          success: true,
          message: 'Habitación eliminada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Cambiar estado de habitación
  static cambiarEstado = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { estado, motivo } = req.body;

        const habitacion = await Habitacion.findById(id);
        
        if (!habitacion) {
          throw errores.noEncontrado('Habitación no encontrada');
        }

        // Cambiar estado
        await habitacion.cambiarEstado(estado, motivo);

        // Registrar en notas
        await habitacion.agregarNota(
          `Estado cambiado a ${estado}: ${motido}`,
          req.usuario._id
        );

        res.json({
          success: true,
          data: { habitacion },
          message: `Estado de habitación cambiado a ${estado}`
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Verificar disponibilidad
  static verificarDisponibilidad = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin, tipo, categoria, capacidadMinima } = req.query;

        const disponibilidad = await DisponibilidadService.verificarDisponibilidad(
          fechaInicio,
          fechaFin,
          { tipo, categoria, capacidadMinima }
        );

        res.json({
          success: true,
          data: disponibilidad
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener mapa de habitaciones
  static obtenerMapaHabitaciones = async (req, res, next) => {
    try {
      const { piso } = req.query;

      const filtro = { activa: true };
      if (piso) filtro.piso = piso;

      const habitaciones = await Habitacion.find(filtro)
        .sort({ numero: 1 });

      // Agrupar por piso
      const mapaPorPiso = {};
      habitaciones.forEach(habitacion => {
        if (!mapaPorPiso[habitacion.piso]) {
          mapaPorPiso[habitacion.piso] = [];
        }
        
        mapaPorPiso[habitacion.piso].push({
          _id: habitacion._id,
          numero: habitacion.numero,
          tipo: habitacion.tipo,
          estado: habitacion.estado,
          categoria: habitacion.categoria,
          capacidadMaxima: habitacion.capacidadMaxima,
          amenidades: habitacion.amenidades
        });
      });

      // Estadísticas por piso
      const estadisticasPorPiso = Object.keys(mapaPorPiso).map(piso => {
        const habitacionesPiso = mapaPorPiso[piso];
        
        return {
          piso: parseInt(piso),
          totalHabitaciones: habitacionesPiso.length,
          disponibles: habitacionesPiso.filter(h => h.estado === 'disponible').length,
          ocupadas: habitacionesPiso.filter(h => h.estado === 'ocupada').length,
          enLimpieza: habitacionesPiso.filter(h => h.estado === 'limpieza').length,
          enMantenimiento: habitacionesPiso.filter(h => h.estado === 'mantenimiento').length
        };
      });

      res.json({
        success: true,
        data: {
          mapaPorPiso,
          estadisticasPorPiso,
          pisos: Object.keys(mapaPorPiso).sort((a, b) => a - b)
        }
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener estadísticas de habitaciones
  static obtenerEstadisticas = async (req, res, next) => {
    try {
      const estadisticas = await this.obtenerEstadisticasHabitaciones();
      
      res.json({
        success: true,
        data: estadisticas
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener tipos de habitación
  static obtenerTiposHabitacion = async (req, res, next) => {
    try {
      const tipos = await Habitacion.aggregate([
        {
          $group: {
            _id: '$tipo',
            cantidad: { $sum: 1 },
            tarifaPromedio: { $avg: '$tarifaBase' },
            ocupacion: {
              $push: '$estado'
            }
          }
        },
        {
          $project: {
            tipo: '$_id',
            cantidad: 1,
            tarifaPromedio: { $round: ['$tarifaPromedio', 2] },
            disponibles: {
              $size: {
                $filter: {
                  input: '$ocupacion',
                  as: 'estado',
                  cond: { $eq: ['$$estado', 'disponible'] }
                }
              }
            },
            ocupadas: {
              $size: {
                $filter: {
                  input: '$ocupacion',
                  as: 'estado',
                  cond: { $eq: ['$$estado', 'ocupada'] }
                }
              }
            }
          }
        },
        {
          $sort: { tipo: 1 }
        }
      ]);

      // Calcular porcentajes
      tipos.forEach(tipo => {
        tipo.porcentajeOcupacion = tipo.cantidad > 0 
          ? Math.round((tipo.ocupadas / tipo.cantidad) * 100) 
          : 0;
        tipo.porcentajeDisponible = tipo.cantidad > 0 
          ? Math.round((tipo.disponibles / tipo.cantidad) * 100) 
          : 0;
      });

      res.json({
        success: true,
        data: { tipos }
      });

    } catch (error) {
      next(error);
    }
  };

  // Agregar nota a habitación
  static agregarNota = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { contenido } = req.body;

        const habitacion = await Habitacion.findById(id);
        
        if (!habitacion) {
          throw errores.noEncontrado('Habitación no encontrada');
        }

        await habitacion.agregarNota(contenido, req.usuario._id);

        res.json({
          success: true,
          message: 'Nota agregada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Programar mantenimiento
  static programarMantenimiento = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { fechaInicio, fechaFin, motivo } = req.body;

        const habitacion = await Habitacion.findById(id);
        
        if (!habitacion) {
          throw errores.noEncontrado('Habitación no encontrada');
        }

        // Verificar si hay reservas en ese período
        const reservasEnPeriodo = await Reserva.find({
          'habitaciones.habitacion': id,
          $or: [
            {
              fechaEntrada: { $lt: new Date(fechaFin) },
              fechaSalida: { $gt: new Date(fechaInicio) }
            }
          ],
          estado: { $in: ['confirmada', 'pendiente'] }
        });

        if (reservasEnPeriodo.length > 0) {
          throw errores.conflicto('Hay reservas confirmadas en el período de mantenimiento');
        }

        // Programar mantenimiento
        habitacion.fueraServicioDesde = new Date(fechaInicio);
        habitacion.fueraServicioHasta = new Date(fechaFin);
        habitacion.motivoFueraServicio = motivo;
        habitacion.estado = 'fuera-servicio';
        
        await habitacion.save();

        // Agregar nota
        await habitacion.agregarNota(
          `Mantenimiento programado: ${motido}. Desde: ${fechaInicio}, Hasta: ${fechaFin}`,
          req.usuario._id
        );

        res.json({
          success: true,
          data: { habitacion },
          message: 'Mantenimiento programado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Métodos auxiliares
  static obtenerEstadisticasHabitaciones = async () => {
    const totalHabitaciones = await Habitacion.countDocuments({ activa: true });
    
    const estados = await Habitacion.aggregate([
      {
        $match: { activa: true }
      },
      {
        $group: {
          _id: '$estado',
          cantidad: { $sum: 1 }
        }
      }
    ]);

    const categorias = await Habitacion.aggregate([
      {
        $match: { activa: true }
      },
      {
        $group: {
          _id: '$categoria',
          cantidad: { $sum: 1 },
          tarifaPromedio: { $avg: '$tarifaBase' }
        }
      }
    ]);

    const ocupacion = await Reserva.aggregate([
      {
        $match: {
          estado: { $in: ['check-in', 'en-estadia'] },
          fechaEntrada: { $lte: new Date() },
          fechaSalida: { $gte: new Date() }
        }
      },
      {
        $unwind: '$habitaciones'
      },
      {
        $group: {
          _id: null,
          habitacionesOcupadas: { $sum: 1 }
        }
      }
    ]);

    const habitacionesOcupadas = ocupacion[0]?.habitacionesOcupadas || 0;
    const porcentajeOcupacion = totalHabitaciones > 0 
      ? Math.round((habitacionesOcupadas / totalHabitaciones) * 100) 
      : 0;

    return {
      totalHabitaciones,
      habitacionesOcupadas,
      porcentajeOcupacion,
      estados: estados.reduce((acc, curr) => {
        acc[curr._id] = curr.cantidad;
        return acc;
      }, {}),
      categorias: categorias.map(cat => ({
        categoria: cat._id,
        cantidad: cat.cantidad,
        tarifaPromedio: Math.round(cat.tarifaPromedio * 100) / 100
      }))
    };
  };
}

module.exports = HabitacionController;