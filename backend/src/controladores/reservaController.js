const { Reserva, Habitacion, Huesped, Pago } = require('../modelos');
const ReservaService = require('../servicios/reserva.service');
const { AppError, errores } = require('../middleware/error.middleware');
const ValidacionMiddleware = require('../middleware/validacion.middleware');

class ReservaController {
  // Obtener todas las reservas
  static obtenerReservas = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.paginacion, 'query'),
    
    async (req, res, next) => {
      try {
        const filtros = req.query;
        
        const resultado = await ReservaService.buscarReservas(filtros);

        res.json({
          success: true,
          data: resultado.reservas,
          paginacion: resultado.paginacion
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener reserva por ID
  static obtenerReserva = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const reserva = await Reserva.findById(req.params.id)
          .populate('huespedPrincipal')
          .populate('habitaciones.habitacion')
          .populate('acompanantes.huesped')
          .populate('consumos')
          .populate('pagos')
          .populate('usuarioCreacion', 'nombres apellidos')
          .populate('datosCheckIn.recibidoPor', 'nombres apellidos')
          .populate('datosCheckOut.procesadoPor', 'nombres apellidos');

        if (!reserva) {
          throw errores.noEncontrado('Reserva no encontrada');
        }

        // Obtener detalles adicionales
        const factura = await ReservaService.generarFactura(reserva._id);

        res.json({
          success: true,
          data: {
            reserva,
            factura
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Crear reserva
  static crearReserva = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.reserva),
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const datosReserva = req.body;
        
        const reserva = await ReservaService.crearReserva(
          datosReserva,
          req.usuario._id
        );

        res.status(201).json({
          success: true,
          data: { reserva },
          message: 'Reserva creada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Actualizar reserva
  static actualizarReserva = [
    ValidacionMiddleware.validarObjectId('id'),
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const datosActualizacion = req.body;

        const reserva = await Reserva.findById(id);
        
        if (!reserva) {
          throw errores.noEncontrado('Reserva no encontrada');
        }

        // Verificar que se pueda modificar
        if (['check-out', 'cancelada', 'no-show'].includes(reserva.estado)) {
          throw errores.conflicto('No se puede modificar una reserva finalizada');
        }

        // Actualizar reserva
        Object.assign(reserva, datosActualizacion);
        reserva.usuarioModificacion = req.usuario._id;
        reserva.version += 1;
        
        await reserva.save();

        // Recalcular totales si se modificaron habitaciones o fechas
        if (datosActualizacion.habitaciones || datosActualizacion.fechaEntrada || datosActualizacion.fechaSalida) {
          await reserva.save(); // Esto disparará el middleware pre-save para recalcular
        }

        res.json({
          success: true,
          data: { reserva },
          message: 'Reserva actualizada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Cancelar reserva
  static cancelarReserva = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { motivo } = req.body;

        const reserva = await ReservaService.cancelarReserva(
          id,
          motivo,
          req.usuario._id
        );

        res.json({
          success: true,
          data: { reserva },
          message: 'Reserva cancelada exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Realizar check-in
  static realizarCheckIn = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const datosCheckIn = req.body;

        const reserva = await ReservaService.realizarCheckIn(
          id,
          datosCheckIn,
          req.usuario._id
        );

        res.json({
          success: true,
          data: { reserva },
          message: 'Check-in realizado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Realizar check-out
  static realizarCheckOut = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const datosCheckOut = req.body;

        const reserva = await ReservaService.realizarCheckOut(
          id,
          datosCheckOut,
          req.usuario._id
        );

        res.json({
          success: true,
          data: { reserva },
          message: 'Check-out realizado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener disponibilidad
  static obtenerDisponibilidad = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin, tipoHabitacion } = req.query;

        const disponibilidad = await ReservaService.obtenerDisponibilidad(
          fechaInicio,
          fechaFin,
          tipoHabitacion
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

  // Obtener estadísticas de reservas
  static obtenerEstadisticas = async (req, res, next) => {
    try {
      const { rango = 'mes' } = req.query;

      const estadisticas = await ReservaService.obtenerEstadisticas(rango);

      res.json({
        success: true,
        data: estadisticas
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener ocupación diaria
  static obtenerOcupacionDiaria = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin } = req.query;

        const ocupacion = await ReservaService.obtenerOcupacionDiaria(
          fechaInicio,
          fechaFin
        );

        res.json({
          success: true,
          data: ocupacion
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener reservas activas
  static obtenerReservasActivas = async (req, res, next) => {
    try {
      const { pagina = 1, limite = 10 } = req.query;

      const reservas = await Reserva.find({
        estado: { $in: ['check-in', 'en-estadia'] }
      })
      .populate('huespedPrincipal', 'nombres apellidos')
      .populate('habitaciones.habitacion', 'numero tipo')
      .sort({ fechaEntrada: 1 })
      .skip((pagina - 1) * limite)
      .limit(parseInt(limite));

      const total = await Reserva.countDocuments({
        estado: { $in: ['check-in', 'en-estadia'] }
      });

      res.json({
        success: true,
        data: { reservas },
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

  // Obtener reservas próximas
  static obtenerReservasProximas = async (req, res, next) => {
    try {
      const { dias = 3 } = req.query;
      const fechaLimite = new Date();
      fechaLimite.setDate(fechaLimite.getDate() + parseInt(dias));

      const reservas = await Reserva.find({
        estado: { $in: ['confirmada', 'pendiente'] },
        fechaEntrada: { $lte: fechaLimite }
      })
      .populate('huespedPrincipal', 'nombres apellidos telefono')
      .populate('habitaciones.habitacion', 'numero tipo')
      .sort({ fechaEntrada: 1 });

      res.json({
        success: true,
        data: { reservas },
        total: reservas.length
      });

    } catch (error) {
      next(error);
    }
  };

  // Agregar consumo a reserva
  static agregarConsumo = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { consumoId } = req.body;

        const reserva = await Reserva.findById(id);
        
        if (!reserva) {
          throw errores.noEncontrado('Reserva no encontrada');
        }

        // Verificar que la reserva esté activa
        if (!['check-in', 'en-estadia'].includes(reserva.estado)) {
          throw errores.conflicto('Solo se pueden agregar consumos a reservas activas');
        }

        await reserva.agregarConsumo(consumoId);

        res.json({
          success: true,
          message: 'Consumo agregado a la reserva'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener factura de reserva
  static obtenerFactura = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const { id } = req.params;

        const factura = await ReservaService.generarFactura(id);

        res.json({
          success: true,
          data: factura
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Buscar reservas por código o huésped
  static buscarReservas = async (req, res, next) => {
    try {
      const { termino } = req.query;

      if (!termino || termino.length < 2) {
        throw errores.validacion('El término de búsqueda debe tener al menos 2 caracteres');
      }

      // Buscar por código de reserva
      const porCodigo = await Reserva.find({
        codigoReserva: { $regex: termino, $options: 'i' }
      })
      .limit(5)
      .populate('huespedPrincipal', 'nombres apellidos');

      // Buscar por nombre de huésped
      const huespedes = await Huesped.find({
        $or: [
          { nombres: { $regex: termino, $options: 'i' } },
          { apellidos: { $regex: termino, $options: 'i' } },
          { email: { $regex: termino, $options: 'i' } }
        ]
      }).select('_id');

      const porHuesped = await Reserva.find({
        huespedPrincipal: { $in: huespedes.map(h => h._id) }
      })
      .limit(5)
      .populate('huespedPrincipal', 'nombres apellidos');

      // Combinar resultados
      const resultados = [...porCodigo, ...porHuesped];
      const resultadosUnicos = Array.from(
        new Map(resultados.map(r => [r._id.toString(), r])).values()
      );

      res.json({
        success: true,
        data: resultadosUnicos
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener dashboard de recepción
  static obtenerDashboardRecepcion = async (req, res, next) => {
    try {
      const hoy = new Date();
      const inicioDia = new Date(hoy.setHours(0, 0, 0, 0));
      const finDia = new Date(hoy.setHours(23, 59, 59, 999));

      // Check-ins de hoy
      const checkInsHoy = await Reserva.find({
        fechaEntrada: { $gte: inicioDia, $lte: finDia },
        estado: { $in: ['confirmada', 'pendiente'] }
      })
      .populate('huespedPrincipal', 'nombres apellidos telefono')
      .populate('habitaciones.habitacion', 'numero tipo');

      // Check-outs de hoy
      const checkOutsHoy = await Reserva.find({
        fechaSalida: { $gte: inicioDia, $lte: finDia },
        estado: { $in: ['en-estadia', 'check-in'] }
      })
      .populate('huespedPrincipal', 'nombres apellidos telefono')
      .populate('habitaciones.habitacion', 'numero tipo');

      // Reservas en estadía
      const enEstadia = await Reserva.find({
        estado: { $in: ['check-in', 'en-estadia'] }
      }).countDocuments();

      // Habitaciones ocupadas
      const habitacionesOcupadas = await Reserva.aggregate([
        {
          $match: {
            estado: { $in: ['check-in', 'en-estadia'] }
          }
        },
        {
          $unwind: '$habitaciones'
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 }
          }
        }
      ]);

      // Reservas pendientes
      const pendientes = await Reserva.find({
        estado: 'pendiente'
      }).countDocuments();

      // Próximas llegadas (próximas 24 horas)
      const mañana = new Date();
      mañana.setDate(mañana.getDate() + 1);
      
      const proximasLlegadas = await Reserva.find({
        fechaEntrada: { $gte: new Date(), $lte: mañana },
        estado: { $in: ['confirmada', 'pendiente'] }
      }).countDocuments();

      res.json({
        success: true,
        data: {
          checkInsHoy: {
            total: checkInsHoy.length,
            detalles: checkInsHoy
          },
          checkOutsHoy: {
            total: checkOutsHoy.length,
            detalles: checkOutsHoy
          },
          estadisticas: {
            enEstadia,
            habitacionesOcupadas: habitacionesOcupadas[0]?.total || 0,
            pendientes,
            proximasLlegadas
          }
        }
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener historial de cambios de reserva
  static obtenerHistorialCambios = [
    ValidacionMiddleware.validarObjectId('id'),
    
    async (req, res, next) => {
      try {
        const reserva = await Reserva.findById(req.params.id)
          .select('notas version fechaModificacion usuarioModificacion');
        
        if (!reserva) {
          throw errores.noEncontrado('Reserva no encontrada');
        }

        // En un sistema real, aquí se consultaría una colección de auditoría
        const historial = [
          {
            fecha: reserva.fechaCreacion,
            accion: 'Creación',
            usuario: reserva.usuarioCreacion,
            version: 1
          }
        ];

        if (reserva.fechaModificacion) {
          historial.push({
            fecha: reserva.fechaModificacion,
            accion: 'Modificación',
            usuario: reserva.usuarioModificacion,
            version: reserva.version
          });
        }

        // Agregar notas como eventos
        if (reserva.notas && reserva.notas.length > 0) {
          reserva.notas.forEach(nota => {
            historial.push({
              fecha: nota.fecha,
              accion: 'Nota',
              usuario: nota.usuario,
              detalles: nota.contenido
            });
          });
        }

        res.json({
          success: true,
          data: historial
        });

      } catch (error) {
        next(error);
      }
    }
  ];
}

module.exports = ReservaController;