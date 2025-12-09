const { Reserva, Pago, Consumo, ConfigHotel } = require('../modelos');
const { AppError } = require('../middleware/error.middleware');
const mongoose = require('mongoose');

class FacturacionService {
  // Generar factura para una reserva
  static async generarFactura(reservaId) {
    try {
      const reserva = await Reserva.findById(reservaId)
        .populate('huespedPrincipal')
        .populate('habitaciones.habitacion')
        .populate('consumos')
        .populate('pagos');

      if (!reserva) {
        throw new AppError('Reserva no encontrada', 404);
      }

      // Obtener configuración del hotel
      const configHotel = await ConfigHotel.obtenerConfigActiva();

      // Calcular totales
      const factura = {
        encabezado: {
          numeroFactura: `FAC-${reserva.codigoReserva}-${Date.now()}`,
          fechaEmision: new Date(),
          fechaVencimiento: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 días
          moneda: reserva.moneda || 'USD'
        },

        hotel: {
          nombre: configHotel.nombre,
          direccion: configHotel.direccion,
          telefono: configHotel.telefono,
          email: configHotel.email,
          rfc: configHotel.rfc || 'XAXX010101000'
        },

        cliente: {
          nombre: reserva.huespedPrincipal.nombreCompleto,
          email: reserva.huespedPrincipal.email,
          telefono: reserva.huespedPrincipal.telefono,
          documento: `${reserva.huespedPrincipal.tipoDocumento}: ${reserva.huespedPrincipal.numeroDocumento}`,
          direccion: reserva.huespedPrincipal.direccion
        },

        reserva: {
          codigo: reserva.codigoReserva,
          fechaEntrada: reserva.fechaEntrada,
          fechaSalida: reserva.fechaSalida,
          noches: reserva.noches,
          estado: reserva.estado
        },

        detalles: {
          habitaciones: [],
          consumos: [],
          otros: []
        },

        desglose: {
          subtotalHospedaje: 0,
          subtotalConsumos: 0,
          subtotalOtros: 0,
          descuentos: 0,
          impuestos: [],
          total: 0,
          saldoPendiente: 0,
          pagos: []
        }
      };

      // Procesar habitaciones
      for (const habitacionReserva of reserva.habitaciones) {
        const habitacion = habitacionReserva.habitacion;
        
        const item = {
          concepto: `Habitación ${habitacion.numero} - ${habitacion.tipo}`,
          cantidad: reserva.noches,
          precioUnitario: habitacionReserva.tarifaAplicada / reserva.noches,
          total: habitacionReserva.tarifaAplicada
        };

        factura.detalles.habitaciones.push(item);
        factura.desglose.subtotalHospedaje += item.total;
      }

      // Procesar consumos
      for (const consumo of reserva.consumos) {
        if (consumo.facturado) {
          const item = {
            concepto: `${consumo.tipo}: ${consumo.descripcion}`,
            cantidad: consumo.items.reduce((sum, i) => sum + i.cantidad, 0),
            precioUnitario: consumo.subtotal / consumo.items.reduce((sum, i) => sum + i.cantidad, 1),
            total: consumo.total
          };

          factura.detalles.consumos.push(item);
          factura.desglose.subtotalConsumos += item.total;
        }
      }

      // Procesar multas del check-out
      if (reserva.datosCheckOut && reserva.datosCheckOut.multas) {
        for (const multa of reserva.datosCheckOut.multas) {
          const item = {
            concepto: `Multa: ${multa.concepto}`,
            cantidad: 1,
            precioUnitario: multa.monto,
            total: multa.monto
          };

          factura.detalles.otros.push(item);
          factura.desglose.subtotalOtros += item.total;
        }
      }

      // Calcular descuentos
      factura.desglose.descuentos = reserva.totalDescuentos;

      // Calcular impuestos
      const subtotal = 
        factura.desglose.subtotalHospedaje + 
        factura.desglose.subtotalConsumos + 
        factura.desglose.subtotalOtros;

      // Aplicar impuestos según configuración
      for (const impuesto of configHotel.impuestos) {
        let baseImponible = 0;

        // Determinar qué partidas aplican este impuesto
        if (impuesto.aplicaA.includes('hospedaje') || impuesto.aplicaA.includes('todos')) {
          baseImponible += factura.desglose.subtotalHospedaje;
        }
        if (impuesto.aplicaA.includes('alimentos') || impuesto.aplicaA.includes('todos')) {
          baseImponible += factura.detalles.consumos
            .filter(c => c.concepto.includes('restaurante') || c.concepto.includes('room-service'))
            .reduce((sum, c) => sum + c.total, 0);
        }
        if (impuesto.aplicaA.includes('servicios') || impuesto.aplicaA.includes('todos')) {
          baseImponible += factura.detalles.consumos
            .filter(c => !c.concepto.includes('restaurante') && !c.concepto.includes('room-service'))
            .reduce((sum, c) => sum + c.total, 0);
        }

        const montoImpuesto = baseImponible * (impuesto.porcentaje / 100);

        if (montoImpuesto > 0) {
          factura.desglose.impuestos.push({
            nombre: impuesto.nombre,
            porcentaje: impuesto.porcentaje,
            baseImponible,
            monto: montoImpuesto
          });
        }
      }

      // Calcular total impuestos
      const totalImpuestos = factura.desglose.impuestos.reduce((sum, i) => sum + i.monto, 0);

      // Calcular total
      factura.desglose.total = subtotal - factura.desglose.descuentos + totalImpuestos;

      // Procesar pagos
      for (const pago of reserva.pagos) {
        if (pago.estado === 'completado') {
          factura.desglose.pagos.push({
            fecha: pago.fechaCompletado || pago.fechaCreacion,
            metodo: pago.metodo,
            monto: pago.monto,
            referencia: pago.referencia
          });
        }
      }

      // Calcular saldo pendiente
      const totalPagado = factura.desglose.pagos.reduce((sum, p) => sum + p.monto, 0);
      factura.desglose.saldoPendiente = Math.max(0, factura.desglose.total - totalPagado);

      // Agregar resumen
      factura.resumen = {
        subtotal,
        descuentos: factura.desglose.descuentos,
        impuestos: totalImpuestos,
        total: factura.desglose.total,
        pagado: totalPagado,
        saldoPendiente: factura.desglose.saldoPendiente
      };

      // Agregar condiciones
      factura.condiciones = {
        formaPago: configHotel.pagos.metodosAceptados.join(', '),
        plazoPago: '7 días',
        notas: 'Factura generada automáticamente por el sistema de gestión hotelera'
      };

      return factura;

    } catch (error) {
      throw error;
    }
  }

  // Registrar un pago
  static async registrarPago(datosPago, usuarioId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reserva = await Reserva.findById(datosPago.reserva);
      
      if (!reserva) {
        throw new AppError('Reserva no encontrada', 404);
      }

      // Verificar huésped
      const huesped = await mongoose.model('Huesped').findById(datosPago.huesped);
      if (!huesped) {
        throw new AppError('Huésped no encontrado', 404);
      }

      // Crear pago
      const pago = new Pago({
        ...datosPago,
        registradoPor: usuarioId,
        estado: datosPago.estado || 'pendiente'
      });

      await pago.save({ session });

      // Actualizar reserva
      reserva.pagos.push(pago._id);
      
      if (pago.tipo === 'anticipo') {
        reserva.anticipoPagado += pago.monto;
      }

      // Recalcular saldo pendiente
      const totalPagado = reserva.pagos
        .filter(p => p.estado === 'completado')
        .reduce((sum, p) => sum + p.monto, 0);
      
      reserva.saldoPendiente = Math.max(0, reserva.total - totalPagado);

      await reserva.save({ session });

      // Actualizar estadísticas del huésped si el pago es completado
      if (pago.estado === 'completado') {
        huesped.estadisticas.gastoTotal += pago.monto;
        await huesped.save({ session });
      }

      await session.commitTransaction();
      session.endSession();

      return await pago.populate([
        { path: 'reserva', select: 'codigoReserva' },
        { path: 'huesped', select: 'nombres apellidos' },
        { path: 'registradoPor', select: 'nombres apellidos' }
      ]);

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  // Generar reporte financiero
  static async generarReporteFinanciero(fechaInicio, fechaFin) {
    try {
      const inicio = new Date(fechaInicio);
      const fin = new Date(fechaFin);

      // Estadísticas de pagos
      const pagos = await Pago.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: inicio, $lte: fin },
            estado: 'completado'
          }
        },
        {
          $group: {
            _id: {
              metodo: '$metodo',
              tipo: '$tipo'
            },
            cantidad: { $sum: 1 },
            total: { $sum: '$monto' }
          }
        },
        {
          $sort: { total: -1 }
        }
      ]);

      // Ingresos por día
      const ingresosPorDia = await Pago.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: inicio, $lte: fin },
            estado: 'completado'
          }
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$fechaCreacion' }
            },
            total: { $sum: '$monto' },
            cantidad: { $sum: 1 }
          }
        },
        {
          $sort: { _id: 1 }
        }
      ]);

      // Reservas facturadas
      const reservasFacturadas = await Reserva.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: inicio, $lte: fin },
            estado: { $ne: 'cancelada' }
          }
        },
        {
          $group: {
            _id: '$estado',
            cantidad: { $sum: 1 },
            ingresos: { $sum: '$total' },
            promedio: { $avg: '$total' }
          }
        }
      ]);

      // Consumos facturados
      const consumosFacturados = await Consumo.aggregate([
        {
          $match: {
            fechaConsumo: { $gte: inicio, $lte: fin },
            facturado: true
          }
        },
        {
          $group: {
            _id: '$tipo',
            cantidad: { $sum: 1 },
            total: { $sum: '$total' }
          }
        },
        {
          $sort: { total: -1 }
        }
      ]);

      // Métodos de pago más utilizados
      const metodosPago = await Pago.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: inicio, $lte: fin },
            estado: 'completado'
          }
        },
        {
          $group: {
            _id: '$metodo',
            cantidad: { $sum: 1 },
            total: { $sum: '$monto' },
            promedio: { $avg: '$monto' }
          }
        },
        {
          $sort: { total: -1 }
        }
      ]);

      // Totales
      const totales = await Pago.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: inicio, $lte: fin },
            estado: 'completado'
          }
        },
        {
          $group: {
            _id: null,
            totalIngresos: { $sum: '$monto' },
            totalPagos: { $sum: 1 },
            promedioPago: { $avg: '$monto' }
          }
        }
      ]);

      const totalIngresos = totales[0]?.totalIngresos || 0;
      const totalPagos = totales[0]?.totalPagos || 0;
      const promedioPago = totales[0]?.promedioPago || 0;

      // Análisis de tendencia
      const tendencia = await this.analizarTendenciaFinanciera(inicio, fin, ingresosPorDia);

      return {
        periodo: {
          inicio,
          fin
        },
        resumen: {
          totalIngresos,
          totalPagos,
          promedioPago: Math.round(promedioPago * 100) / 100
        },
        desglose: {
          pagos,
          metodosPago,
          reservasFacturadas,
          consumosFacturados
        },
        seriesTemporales: {
          ingresosPorDia
        },
        analisis: tendencia,
        kpis: {
          ingresosDiariosPromedio: totalIngresos / Math.max(1, ingresosPorDia.length),
          ticketPromedio: promedioPago,
          eficienciaCobranza: await this.calcularEficienciaCobranza(inicio, fin)
        }
      };

    } catch (error) {
      throw error;
    }
  }

  // Analizar tendencia financiera
  static async analizarTendenciaFinanciera(fechaInicio, fechaFin, datosDiarios) {
    if (datosDiarios.length < 2) {
      return {
        direccion: 'insuficiente_datos',
        fuerza: 0,
        confianza: 0
      };
    }

    // Calcular tendencia lineal
    const valores = datosDiarios.map(d => d.total);
    const n = valores.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = valores.reduce((a, b) => a + b, 0);
    const sumXY = valores.reduce((sum, valor, i) => sum + (valor * i), 0);
    const sumX2 = valores.reduce((sum, _, i) => sum + (i * i), 0);

    const pendiente = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const promedioY = sumY / n;

    // Calcular R² (coeficiente de determinación)
    const ssRes = valores.reduce((sum, valor, i) => {
      const prediccion = promedioY + pendiente * i;
      return sum + Math.pow(valor - prediccion, 2);
    }, 0);

    const ssTot = valores.reduce((sum, valor) => {
      return sum + Math.pow(valor - promedioY, 2);
    }, 0);

    const r2 = ssTot > 0 ? 1 - (ssRes / ssTot) : 0;

    // Interpretar resultados
    let direccion;
    let fuerza = Math.abs(pendiente / promedioY) * 100; // Porcentaje de cambio

    if (pendiente > 0) {
      direccion = 'ascendente';
    } else if (pendiente < 0) {
      direccion = 'descendente';
    } else {
      direccion = 'estable';
    }

    const confianza = Math.min(r2 * 100, 100);

    // Proyección
    const proyeccion = promedioY + pendiente * (n + 7); // 7 días en el futuro

    return {
      direccion,
      fuerza: Math.round(fuerza * 100) / 100,
      confianza: Math.round(confianza * 100) / 100,
      pendiente: Math.round(pendiente * 100) / 100,
      proyeccion: {
        valor: Math.round(proyeccion * 100) / 100,
        cambioPorcentual: Math.round(((proyeccion - promedioY) / promedioY) * 10000) / 100
      },
      recomendaciones: this.generarRecomendacionesFinancieras(direccion, fuerza, promedioY)
    };
  }

  // Generar recomendaciones financieras
  static generarRecomendacionesFinancieras(direccion, fuerza, promedio) {
    const recomendaciones = [];

    if (direccion === 'descendente' && fuerza > 10) {
      recomendaciones.push({
        prioridad: 'alta',
        mensaje: 'Tendencia descendente significativa detectada',
        accion: 'Revisar estrategias de precios y promociones'
      });
    }

    if (direccion === 'ascendente' && fuerza > 15) {
      recomendaciones.push({
        prioridad: 'media',
        mensaje: 'Crecimiento acelerado detectado',
        accion: 'Considerar aumentar capacidad o ajustar tarifas'
      });
    }

    if (promedio < 1000) {
      recomendaciones.push({
        prioridad: 'baja',
        mensaje: 'Ingresos diarios por debajo del objetivo',
        accion: 'Analizar causas y considerar promociones'
      });
    }

    return recomendaciones;
  }

  // Calcular eficiencia de cobranza
  static async calcularEficienciaCobranza(fechaInicio, fechaFin) {
    try {
      // Total facturado
      const facturado = await Reserva.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: fechaInicio, $lte: fechaFin },
            estado: { $ne: 'cancelada' }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$total' }
          }
        }
      ]);

      // Total cobrado
      const cobrado = await Pago.aggregate([
        {
          $match: {
            fechaCreacion: { $gte: fechaInicio, $lte: fechaFin },
            estado: 'completado'
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$monto' }
          }
        }
      ]);

      const totalFacturado = facturado[0]?.total || 0;
      const totalCobrado = cobrado[0]?.total || 0;

      // Saldo pendiente
      const saldoPendiente = Math.max(0, totalFacturado - totalCobrado);

      // Eficiencia
      const eficiencia = totalFacturado > 0 
        ? (totalCobrado / totalFacturado) * 100 
        : 100;

      return {
        facturado: totalFacturado,
        cobrado: totalCobrado,
        saldoPendiente,
        eficiencia: Math.round(eficiencia * 100) / 100,
        clasificacion: eficiencia >= 95 ? 'excelente' : 
                      eficiencia >= 85 ? 'buena' : 
                      eficiencia >= 70 ? 'regular' : 'mejorable'
      };

    } catch (error) {
      throw error;
    }
  }

  // Reembolsar pago
  static async reembolsarPago(pagoId, motivo, usuarioId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const pago = await Pago.findById(pagoId);
      
      if (!pago) {
        throw new AppError('Pago no encontrado', 404);
      }

      // Verificar que el pago se pueda reembolsar
      if (pago.estado !== 'completado') {
        throw new AppError('Solo se pueden reembolsar pagos completados', 400);
      }

      if (!pago.esReembolsable) {
        throw new AppError('El pago no es reembolsable (pasaron más de 30 días)', 400);
      }

      // Crear pago de reembolso
      const reembolso = new Pago({
        reserva: pago.reserva,
        huesped: pago.huesped,
        tipo: 'reembolso',
        metodo: pago.metodo,
        monto: pago.monto,
        estado: 'completado',
        registradoPor: usuarioId,
        caja: 'principal',
        turno: 'matutino',
        reembolso: {
          monto: pago.monto,
          fecha: new Date(),
          motivo,
          metodo: pago.metodo,
          referenciaReembolso: `REEMB-${pago.referencia}`
        }
      });

      await reembolso.save({ session });

      // Actualizar pago original
      pago.estado = 'reembolsado';
      await pago.save({ session });

      // Actualizar reserva si aplica
      const reserva = await Reserva.findById(pago.reserva);
      if (reserva) {
        reserva.pagos.push(reembolso._id);
        reserva.saldoPendiente += pago.monto; // Aumentar saldo pendiente
        await reserva.save({ session });
      }

      await session.commitTransaction();
      session.endSession();

      return reembolso;

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  // Obtener estado de cuenta de un huésped
  static async obtenerEstadoCuenta(huespedId) {
    try {
      const huesped = await mongoose.model('Huesped').findById(huespedId);
      
      if (!huesped) {
        throw new AppError('Huésped no encontrado', 404);
      }

      // Obtener reservas del huésped
      const reservas = await Reserva.find({
        huespedPrincipal: huespedId,
        estado: { $ne: 'cancelada' }
      }).sort({ fechaCreacion: -1 });

      // Obtener pagos del huésped
      const pagos = await Pago.find({
        huesped: huespedId,
        estado: 'completado'
      }).sort({ fechaCreacion: -1 });

      // Calcular estadísticas
      let totalFacturado = 0;
      let totalPagado = 0;
      let reservasActivas = 0;
      let saldoPendienteTotal = 0;

      const detalleReservas = [];

      for (const reserva of reservas) {
        totalFacturado += reserva.total;
        saldoPendienteTotal += reserva.saldoPendiente;

        if (['check-in', 'en-estadia', 'confirmada'].includes(reserva.estado)) {
          reservasActivas++;
        }

        detalleReservas.push({
          reservaId: reserva._id,
          codigo: reserva.codigoReserva,
          estado: reserva.estado,
          fechaEntrada: reserva.fechaEntrada,
          fechaSalida: reserva.fechaSalida,
          total: reserva.total,
          saldoPendiente: reserva.saldoPendiente,
          pagos: reserva.pagos.length
        });
      }

      for (const pago of pagos) {
        totalPagado += pago.monto;
      }

      // Historial de pagos
      const historialPagos = pagos.map(pago => ({
        fecha: pago.fechaCreacion,
        referencia: pago.referencia,
        tipo: pago.tipo,
        metodo: pago.metodo,
        monto: pago.monto,
        reserva: pago.reserva
      }));

      return {
        huesped: {
          id: huesped._id,
          nombre: huesped.nombreCompleto,
          email: huesped.email,
          telefono: huesped.telefono,
          categoria: huesped.estadisticas.categoria
        },
        resumen: {
          totalFacturado,
          totalPagado,
          saldoPendienteTotal,
          reservasActivas,
          reservasTotales: reservas.length,
          eficienciaPago: totalFacturado > 0 
            ? (totalPagado / totalFacturado) * 100 
            : 100
        },
        detalle: {
          reservas: detalleReservas,
          historialPagos
        },
        alertas: await this.generarAlertasEstadoCuenta(huespedId, saldoPendienteTotal)
      };

    } catch (error) {
      throw error;
    }
  }

  // Generar alertas para estado de cuenta
  static async generarAlertasEstadoCuenta(huespedId, saldoPendiente) {
    const alertas = [];

    // Alerta por saldo pendiente alto
    if (saldoPendiente > 1000) {
      alertas.push({
        tipo: 'saldo-alto',
        nivel: 'advertencia',
        mensaje: 'Saldo pendiente significativo',
        accion: 'Contactar al huésped para coordinar pago'
      });
    }

    // Verificar pagos vencidos
    const reservasConSaldo = await Reserva.find({
      huespedPrincipal: huespedId,
      saldoPendiente: { $gt: 0 },
      estado: { $in: ['check-out', 'cancelada'] }
    });

    for (const reserva of reservasConSaldo) {
      const diasDesdeCheckOut = Math.floor(
        (new Date() - new Date(reserva.fechaRealCheckOut || reserva.fechaSalida)) / 
        (1000 * 60 * 60 * 24)
      );

      if (diasDesdeCheckOut > 30) {
        alertas.push({
          tipo: 'pago-vencido',
          nivel: 'urgente',
          mensaje: `Pago vencido de la reserva ${reserva.codigoReserva}`,
          accion: 'Tomar acciones de cobranza',
          detalles: {
            reserva: reserva.codigoReserva,
            monto: reserva.saldoPendiente,
            diasVencido: diasDesdeCheckOut
          }
        });
      }
    }

    return alertas;
  }
}

module.exports = FacturacionService;