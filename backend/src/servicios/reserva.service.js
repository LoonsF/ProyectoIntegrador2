const { Reserva, Habitacion, Huesped, Pago, Consumo } = require('../modelos');
const { AppError } = require('../middleware/error.middleware');
const dayjs = require('dayjs');
const mongoose = require('mongoose');

class ReservaService {
  // Crear una nueva reserva
  static async crearReserva(datosReserva, usuarioId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Verificar disponibilidad de habitaciones
      for (const habitacionReserva of datosReserva.habitaciones) {
        const habitacion = await Habitacion.findById(habitacionReserva.habitacion);
        
        if (!habitacion) {
          throw new AppError(`Habitación ${habitacionReserva.habitacion} no encontrada`, 404);
        }
        
        if (!habitacion.estaDisponible(datosReserva.fechaEntrada, datosReserva.fechaSalida)) {
          throw new AppError(`Habitación ${habitacion.numero} no disponible para las fechas seleccionadas`, 409);
        }
      }

      // Verificar que el huésped principal existe
      const huespedPrincipal = await Huesped.findById(datosReserva.huespedPrincipal);
      if (!huespedPrincipal) {
        throw new AppError('Huésped principal no encontrado', 404);
      }

      // Calcular tarifas
      let tarifaTotal = 0;
      const habitacionesConTarifa = [];

      for (const habitacionReserva of datosReserva.habitaciones) {
        const habitacion = await Habitacion.findById(habitacionReserva.habitacion);
        
        const noches = Math.ceil(
          (new Date(datosReserva.fechaSalida) - new Date(datosReserva.fechaEntrada)) / 
          (1000 * 60 * 60 * 24)
        );
        
        const tarifaHabitacion = habitacion.tarifaActual * noches;
        tarifaTotal += tarifaHabitacion;

        habitacionesConTarifa.push({
          ...habitacionReserva,
          habitacion: habitacion._id,
          tarifaAplicada: tarifaHabitacion,
          tarifaBase: habitacion.tarifaBase
        });
      }

      // Calcular impuestos (ejemplo simple)
      const impuestosTotal = tarifaTotal * 0.16; // 16% de IVA

      // Crear reserva
      const reserva = new Reserva({
        ...datosReserva,
        habitaciones: habitacionesConTarifa,
        tarifaTotal,
        impuestosTotal,
        total: tarifaTotal + impuestosTotal,
        saldoPendiente: tarifaTotal + impuestosTotal,
        usuarioCreacion: usuarioId,
        estado: datosReserva.origen === 'walk-in' ? 'confirmada' : 'pendiente'
      });

      await reserva.save({ session });

      // Cambiar estado de habitaciones a reservadas
      for (const habitacionReserva of reserva.habitaciones) {
        const habitacion = await Habitacion.findById(habitacionReserva.habitacion);
        await habitacion.cambiarEstado('reservada', 'Reserva creada', { session });
      }

      await session.commitTransaction();
      session.endSession();

      return await Reserva.findById(reserva._id)
        .populate('huespedPrincipal')
        .populate('habitaciones.habitacion')
        .populate('usuarioCreacion', 'nombres apellidos');

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  // Obtener disponibilidad de habitaciones
  static async obtenerDisponibilidad(fechaEntrada, fechaSalida, tipoHabitacion = null) {
    try {
      const fechaInicio = new Date(fechaEntrada);
      const fechaFin = new Date(fechaSalida);
      
      if (fechaInicio >= fechaFin) {
        throw new AppError('La fecha de entrada debe ser anterior a la fecha de salida', 400);
      }

      // Obtener todas las habitaciones
      let filtro = { 
        disponibleParaReservar: true,
        estado: { $in: ['disponible', 'reservada'] }
      };

      if (tipoHabitacion) {
        filtro.tipo = tipoHabitacion;
      }

      const habitaciones = await Habitacion.find(filtro);

      // Obtener reservas que se superponen con las fechas solicitadas
      const reservasSuperpuestas = await Reserva.find({
        $or: [
          {
            fechaEntrada: { $lt: fechaFin },
            fechaSalida: { $gt: fechaInicio }
          }
        ],
        estado: { $in: ['confirmada', 'pendiente', 'check-in', 'en-estadia'] }
      }).select('habitaciones');

      // IDs de habitaciones ocupadas
      const habitacionesOcupadas = new Set();
      reservasSuperpuestas.forEach(reserva => {
        reserva.habitaciones.forEach(h => {
          habitacionesOcupadas.add(h.habitacion.toString());
        });
      });

      // Filtrar habitaciones disponibles
      const habitacionesDisponibles = habitaciones.filter(habitacion => 
        !habitacionesOcupadas.has(habitacion._id.toString()) &&
        !habitacion.estaFueraServicio
      );

      // Calcular estadísticas
      const estadisticas = {
        totalHabitaciones: habitaciones.length,
        disponibles: habitacionesDisponibles.length,
        ocupadas: habitacionesOcupadas.size,
        fueraServicio: habitaciones.filter(h => h.estaFueraServicio).length,
        porcentajeOcupacion: Math.round((habitacionesOcupadas.size / habitaciones.length) * 100)
      };

      return {
        fechaEntrada: fechaInicio,
        fechaSalida: fechaFin,
        estadisticas,
        habitaciones: habitacionesDisponibles
      };

    } catch (error) {
      throw error;
    }
  }

  // Realizar check-in
  static async realizarCheckIn(reservaId, datosCheckIn, usuarioId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reserva = await Reserva.findById(reservaId);
      
      if (!reserva) {
        throw new AppError('Reserva no encontrada', 404);
      }

      // Verificar que la reserva esté confirmada
      if (!['confirmada', 'pendiente'].includes(reserva.estado)) {
        throw new AppError('No se puede hacer check-in de una reserva en este estado', 400);
      }

      // Verificar que sea el día del check-in
      const hoy = dayjs().startOf('day');
      const fechaCheckIn = dayjs(reserva.fechaEntrada).startOf('day');
      
      if (!hoy.isSame(fechaCheckIn)) {
        throw new AppError('El check-in solo puede realizarse el día de entrada', 400);
      }

      // Realizar check-in
      await reserva.realizarCheckIn(usuarioId, datosCheckIn);

      await session.commitTransaction();
      session.endSession();

      return await Reserva.findById(reservaId)
        .populate('huespedPrincipal')
        .populate('habitaciones.habitacion')
        .populate('datosCheckIn.recibidoPor', 'nombres apellidos');

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  // Realizar check-out
  static async realizarCheckOut(reservaId, datosCheckOut, usuarioId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reserva = await Reserva.findById(reservaId);
      
      if (!reserva) {
        throw new AppError('Reserva no encontrada', 404);
      }

      // Verificar que la reserva esté en estadía
      if (reserva.estado !== 'en-estadia') {
        throw new AppError('No se puede hacer check-out de una reserva que no está en estadía', 400);
      }

      // Calcular multas por check-out tardío si aplica
      const horaCheckOutHotel = process.env.RESERVA_CHECKOUT_HORA || '11:00';
      const [hora, minuto] = horaCheckOutHotel.split(':').map(Number);
      const horaCheckOutLimite = dayjs()
        .set('hour', hora)
        .set('minute', minuto);
      
      const ahora = dayjs();
      let multas = [];

      if (ahora.isAfter(horaCheckOutLimite)) {
        const horasRetraso = ahora.diff(horaCheckOutLimite, 'hour');
        const multaPorHora = 100; // $100 por hora de retraso
        const multaTotal = Math.ceil(horasRetraso) * multaPorHora;
        
        multas.push({
          concepto: `Check-out tardío: ${horasRetraso} horas`,
          monto: multaTotal
        });
      }

      // Realizar check-out
      await reserva.realizarCheckOut(usuarioId, {
        ...datosCheckOut,
        multas
      });

      // Crear pago por saldo pendiente si existe
      if (reserva.saldoPendiente > 0) {
        const pago = new Pago({
          reserva: reserva._id,
          huesped: reserva.huespedPrincipal,
          tipo: 'pago-total',
          metodo: datosCheckOut.metodoPago || 'efectivo',
          monto: reserva.saldoPendiente,
          estado: 'completado',
          registradoPor: usuarioId,
          caja: datosCheckOut.caja || 'principal',
          turno: datosCheckOut.turno || 'matutino'
        });

        await pago.save({ session });
        reserva.pagos.push(pago._id);
        reserva.saldoPendiente = 0;
        await reserva.save({ session });
      }

      await session.commitTransaction();
      session.endSession();

      return await Reserva.findById(reservaId)
        .populate('huespedPrincipal')
        .populate('habitaciones.habitacion')
        .populate('datosCheckOut.procesadoPor', 'nombres apellidos')
        .populate('pagos');

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  // Cancelar reserva
  static async cancelarReserva(reservaId, motivo, usuarioId) {
    try {
      const reserva = await Reserva.findById(reservaId);
      
      if (!reserva) {
        throw new AppError('Reserva no encontrada', 404);
      }

      // Verificar que se pueda cancelar
      if (['cancelada', 'check-out', 'no-show'].includes(reserva.estado)) {
        throw new AppError('La reserva ya está cancelada o finalizada', 400);
      }

      // Aplicar penalización si aplica
      const ahora = new Date();
      const diasAntesCheckIn = Math.ceil(
        (new Date(reserva.fechaEntrada) - ahora) / (1000 * 60 * 60 * 24)
      );

      let penalizacion = 0;
      if (diasAntesCheckIn < 2) {
        penalizacion = reserva.tarifaTotal * 0.5; // 50% si cancela con menos de 2 días
      } else if (diasAntesCheckIn < 7) {
        penalizacion = reserva.tarifaTotal * 0.25; // 25% si cancela con menos de 7 días
      }

      // Cancelar reserva
      await reserva.cancelar(motivo, usuarioId);

      // Reembolsar anticipo menos penalización si aplica
      if (reserva.anticipoPagado > 0) {
        const reembolso = Math.max(0, reserva.anticipoPagado - penalizacion);
        
        if (reembolso > 0) {
          const pagoReembolso = new Pago({
            reserva: reserva._id,
            huesped: reserva.huespedPrincipal,
            tipo: 'reembolso',
            metodo: 'transferencia',
            monto: reembolso,
            estado: 'completado',
            registradoPor: usuarioId,
            caja: 'principal',
            turno: 'matutino',
            reembolso: {
              monto: reembolso,
              fecha: new Date(),
              motivo: `Reembolso por cancelación: ${motivo}`,
              metodo: 'transferencia'
            }
          });

          await pagoReembolso.save();
        }
      }

      return reserva;

    } catch (error) {
      throw error;
    }
  }

  // Obtener estadísticas de reservas
  static async obtenerEstadisticas(rangoFecha = 'mes') {
    try {
      let fechaInicio, fechaFin;
      const hoy = new Date();

      switch (rangoFecha) {
        case 'hoy':
          fechaInicio = new Date(hoy.setHours(0, 0, 0, 0));
          fechaFin = new Date(hoy.setHours(23, 59, 59, 999));
          break;
        case 'semana':
          fechaInicio = new Date(hoy.setDate(hoy.getDate() - 7));
          fechaFin = new Date();
          break;
        case 'mes':
          fechaInicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
          fechaFin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
          break;
        case 'anio':
          fechaInicio = new Date(hoy.getFullYear(), 0, 1);
          fechaFin = new Date(hoy.getFullYear(), 11, 31);
          break;
        default:
          fechaInicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
          fechaFin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
      }

      // Estadísticas de reservas
      const totalReservas = await Reserva.countDocuments({
        fechaCreacion: { $gte: fechaInicio, $lte: fechaFin }
      });

      const reservasConfirmadas = await Reserva.countDocuments({
        estado: 'confirmada',
        fechaCreacion: { $gte: fechaInicio, $lte: fechaFin }
      });

      const reservasCheckIn = await Reserva.countDocuments({
        estado: { $in: ['check-in', 'en-estadia'] },
        fechaCreacion: { $gte: fechaInicio, $lte: fechaFin }
      });

      const reservasCanceladas = await Reserva.countDocuments({
        estado: 'cancelada',
        fechaCreacion: { $gte: fechaInicio, $lte: fechaFin }
      });

      // Ingresos
      const ingresosResultado = await Reserva.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: fechaInicio, $lte: fechaFin },
            estado: { $ne: 'cancelada' }
          }
        },
        {
          $group: {
            _id: null,
            totalIngresos: { $sum: '$total' },
            promedioReserva: { $avg: '$total' }
          }
        }
      ]);

      const ingresos = ingresosResultado[0] || { totalIngresos: 0, promedioReserva: 0 };

      // Reservas por canal
      const reservasPorCanal = await Reserva.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: fechaInicio, $lte: fechaFin }
          }
        },
        {
          $group: {
            _id: '$canal',
            cantidad: { $sum: 1 },
            ingresos: { $sum: '$total' }
          }
        },
        {
          $sort: { cantidad: -1 }
        }
      ]);

      // Reservas por origen
      const reservasPorOrigen = await Reserva.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: fechaInicio, $lte: fechaFin }
          }
        },
        {
          $group: {
            _id: '$origen',
            cantidad: { $sum: 1 }
          }
        }
      ]);

      // Huéspedes frecuentes
      const huespedesFrecuentes = await Reserva.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: fechaInicio, $lte: fechaFin },
            estado: { $ne: 'cancelada' }
          }
        },
        {
          $group: {
            _id: '$huespedPrincipal',
            reservas: { $sum: 1 },
            noches: { $sum: '$noches' },
            gasto: { $sum: '$total' }
          }
        },
        {
          $lookup: {
            from: 'huespeds',
            localField: '_id',
            foreignField: '_id',
            as: 'huesped'
          }
        },
        {
          $unwind: '$huesped'
        },
        {
          $project: {
            _id: 1,
            nombre: { $concat: ['$huesped.nombres', ' ', '$huesped.apellidos'] },
            email: '$huesped.email',
            reservas: 1,
            noches: 1,
            gasto: 1
          }
        },
        {
          $sort: { gasto: -1 }
        },
        {
          $limit: 10
        }
      ]);

      return {
        rangoFecha: {
          inicio: fechaInicio,
          fin: fechaFin,
          tipo: rangoFecha
        },
        estadisticas: {
          totalReservas,
          reservasConfirmadas,
          reservasCheckIn,
          reservasCanceladas,
          tasaCancelacion: totalReservas > 0 ? (reservasCanceladas / totalReservas) * 100 : 0
        },
        ingresos: {
          total: ingresos.totalIngresos,
          promedioReserva: ingresos.promedioReserva
        },
        canales: reservasPorCanal,
        origenes: reservasPorOrigen,
        huespedesFrecuentes
      };

    } catch (error) {
      throw error;
    }
  }

  // Obtener ocupación por día
  static async obtenerOcupacionDiaria(fechaInicio, fechaFin) {
    try {
      const inicio = new Date(fechaInicio);
      const fin = new Date(fechaFin);

      // Obtener todas las reservas en el rango
      const reservas = await Reserva.find({
        $or: [
          {
            fechaEntrada: { $lte: fin },
            fechaSalida: { $gte: inicio }
          }
        ],
        estado: { $in: ['confirmada', 'check-in', 'en-estadia'] }
      }).select('fechaEntrada fechaSalida habitaciones');

      // Calcular ocupación por día
      const ocupacionPorDia = [];
      const currentDate = new Date(inicio);

      while (currentDate <= fin) {
        const fecha = new Date(currentDate);
        const habitacionesOcupadas = new Set();

        // Encontrar habitaciones ocupadas en esta fecha
        reservas.forEach(reserva => {
          if (fecha >= new Date(reserva.fechaEntrada) && fecha < new Date(reserva.fechaSalida)) {
            reserva.habitaciones.forEach(h => {
              habitacionesOcupadas.add(h.habitacion.toString());
            });
          }
        });

        // Total de habitaciones disponibles
        const totalHabitaciones = await Habitacion.countDocuments({
          disponibleParaReservar: true
        });

        const ocupadas = habitacionesOcupadas.size;
        const porcentajeOcupacion = totalHabitaciones > 0 
          ? (ocupadas / totalHabitaciones) * 100 
          : 0;

        ocupacionPorDia.push({
          fecha: new Date(fecha),
          ocupadas,
          disponibles: totalHabitaciones - ocupadas,
          total: totalHabitaciones,
          porcentajeOcupacion: Math.round(porcentajeOcupacion * 100) / 100
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }

      return ocupacionPorDia;

    } catch (error) {
      throw error;
    }
  }

  // Buscar reservas con filtros
  static async buscarReservas(filtros = {}) {
    try {
      const {
        estado,
        fechaEntradaDesde,
        fechaEntradaHasta,
        codigoReserva,
        huesped,
        habitacion,
        pagina = 1,
        limite = 10
      } = filtros;

      const query = {};

      // Aplicar filtros
      if (estado) query.estado = estado;
      
      if (fechaEntradaDesde || fechaEntradaHasta) {
        query.fechaEntrada = {};
        if (fechaEntradaDesde) query.fechaEntrada.$gte = new Date(fechaEntradaDesde);
        if (fechaEntradaHasta) query.fechaEntrada.$lte = new Date(fechaEntradaHasta);
      }
      
      if (codigoReserva) query.codigoReserva = { $regex: codigoReserva, $options: 'i' };
      
      if (huesped) {
        const huespedes = await Huesped.find({
          $or: [
            { nombres: { $regex: huesped, $options: 'i' } },
            { apellidos: { $regex: huesped, $options: 'i' } },
            { email: { $regex: huesped, $options: 'i' } }
          ]
        }).select('_id');
        
        query.huespedPrincipal = { $in: huespedes.map(h => h._id) };
      }
      
      if (habitacion) {
        const habitaciones = await Habitacion.find({
          $or: [
            { numero: { $regex: habitacion, $options: 'i' } },
            { nombre: { $regex: habitacion, $options: 'i' } }
          ]
        }).select('_id');
        
        query['habitaciones.habitacion'] = { $in: habitaciones.map(h => h._id) };
      }

      // Paginación
      const skip = (pagina - 1) * limite;

      // Ejecutar consulta
      const [reservas, total] = await Promise.all([
        Reserva.find(query)
          .populate('huespedPrincipal', 'nombres apellidos email telefono')
          .populate('habitaciones.habitacion', 'numero tipo categoria')
          .sort({ fechaCreacion: -1 })
          .skip(skip)
          .limit(limite)
          .lean(),
        Reserva.countDocuments(query)
      ]);

      const paginasTotales = Math.ceil(total / limite);

      return {
        reservas,
        paginacion: {
          total,
          pagina,
          limite,
          paginasTotales,
          hasPrev: pagina > 1,
          hasNext: pagina < paginasTotales
        }
      };

    } catch (error) {
      throw error;
    }
  }
}

module.exports = ReservaService;