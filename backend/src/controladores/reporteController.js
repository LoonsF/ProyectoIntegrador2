const { Reserva, Huesped, Habitacion, Pago, Consumo } = require('../modelos');
const ReservaService = require('../servicios/reserva.service');
const FacturacionService = require('../servicios/facturacion.service');
const { AppError, errores } = require('../middleware/error.middleware');
const ValidacionMiddleware = require('../middleware/validacion.middleware');
const dayjs = require('dayjs');
const ExcelJS = require('exceljs');

class ReporteController {
  // Generar reporte de ocupación
  static generarReporteOcupacion = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin, formato = 'json' } = req.query;

        const ocupacion = await ReservaService.obtenerOcupacionDiaria(
          fechaInicio,
          fechaFin
        );

        if (formato === 'excel') {
          return await this.generarExcelOcupacion(res, ocupacion, fechaInicio, fechaFin);
        }

        // Calcular estadísticas
        const estadisticas = this.calcularEstadisticasOcupacion(ocupacion);

        res.json({
          success: true,
          data: {
            periodo: { fechaInicio, fechaFin },
            ocupacion,
            estadisticas
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Generar reporte financiero
  static generarReporteFinanciero = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin, formato = 'json' } = req.query;

        const reporte = await FacturacionService.generarReporteFinanciero(
          fechaInicio,
          fechaFin
        );

        if (formato === 'excel') {
          return await this.generarExcelFinanciero(res, reporte, fechaInicio, fechaFin);
        }

        res.json({
          success: true,
          data: reporte
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Generar reporte de huéspedes
  static generarReporteHuespedes = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin, formato = 'json' } = req.query;

        const reporte = await this.generarDatosReporteHuespedes(fechaInicio, fechaFin);

        if (formato === 'excel') {
          return await this.generarExcelHuespedes(res, reporte, fechaInicio, fechaFin);
        }

        res.json({
          success: true,
          data: reporte
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Generar reporte de habitaciones
  static generarReporteHabitaciones = async (req, res, next) => {
    try {
      const { formato = 'json' } = req.query;

      const reporte = await this.generarDatosReporteHabitaciones();

      if (formato === 'excel') {
        return await this.generarExcelHabitaciones(res, reporte);
      }

      res.json({
        success: true,
        data: reporte
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener reporte de ventas por canal
  static obtenerReporteVentasCanal = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin } = req.query;

        const ventasPorCanal = await Reserva.aggregate([
          {
            $match: {
              fechaCreacion: { 
                $gte: new Date(fechaInicio), 
                $lte: new Date(fechaFin) 
              },
              estado: { $ne: 'cancelada' }
            }
          },
          {
            $group: {
              _id: '$canal',
              cantidadReservas: { $sum: 1 },
              ingresosTotales: { $sum: '$total' },
              nochesTotales: { $sum: '$noches' },
              promedioReserva: { $avg: '$total' }
            }
          },
          {
            $sort: { ingresosTotales: -1 }
          }
        ]);

        // Calcular porcentajes
        const ingresosTotales = ventasPorCanal.reduce((sum, canal) => sum + canal.ingresosTotales, 0);
        
        const ventasConPorcentaje = ventasPorCanal.map(canal => ({
          ...canal,
          porcentajeIngresos: ingresosTotales > 0 
            ? Math.round((canal.ingresosTotales / ingresosTotales) * 10000) / 100 
            : 0,
          porcentajeReservas: ventasPorCanal.reduce((sum, c) => sum + c.cantidadReservas, 0) > 0
            ? Math.round((canal.cantidadReservas / ventasPorCanal.reduce((sum, c) => sum + c.cantidadReservas, 0)) * 10000) / 100
            : 0
        }));

        res.json({
          success: true,
          data: {
            periodo: { fechaInicio, fechaFin },
            totalIngresos: ingresosTotales,
            canales: ventasConPorcentaje,
            resumen: this.generarResumenCanales(ventasConPorcentaje)
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener reporte de cancelaciones
  static obtenerReporteCancelaciones = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin } = req.query;

        const cancelaciones = await Reserva.aggregate([
          {
            $match: {
              fechaCreacion: { 
                $gte: new Date(fechaInicio), 
                $lte: new Date(fechaFin) 
              },
              estado: 'cancelada'
            }
          },
          {
            $group: {
              _id: {
                canal: '$canal',
                motivo: '$motivoCancelacion'
              },
              cantidad: { $sum: 1 },
              ingresosPerdidos: { $sum: '$total' }
            }
          },
          {
            $sort: { cantidad: -1 }
          }
        ]);

        // Cancelaciones por día
        const cancelacionesPorDia = await Reserva.aggregate([
          {
            $match: {
              fechaCreacion: { 
                $gte: new Date(fechaInicio), 
                $lte: new Date(fechaFin) 
              },
              estado: 'cancelada'
            }
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$fechaCreacion' }
              },
              cantidad: { $sum: 1 },
              ingresosPerdidos: { $sum: '$total' }
            }
          },
          {
            $sort: { _id: 1 }
          }
        ]);

        // Tasa de cancelación
        const totalReservas = await Reserva.countDocuments({
          fechaCreacion: { 
            $gte: new Date(fechaInicio), 
            $lte: new Date(fechaFin) 
          }
        });

        const totalCancelaciones = cancelaciones.reduce((sum, c) => sum + c.cantidad, 0);
        const tasaCancelacion = totalReservas > 0 
          ? Math.round((totalCancelaciones / totalReservas) * 10000) / 100 
          : 0;

        res.json({
          success: true,
          data: {
            periodo: { fechaInicio, fechaFin },
            tasaCancelacion,
            totalCancelaciones,
            ingresosPerdidos: cancelaciones.reduce((sum, c) => sum + c.ingresosPerdidos, 0),
            detalle: cancelaciones,
            tendenciaDiaria: cancelacionesPorDia,
            recomendaciones: this.generarRecomendacionesCancelaciones(cancelaciones, tasaCancelacion)
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Obtener reporte de consumos
  static obtenerReporteConsumos = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.rangoFechas, 'query'),
    
    async (req, res, next) => {
      try {
        const { fechaInicio, fechaFin } = req.query;

        const consumos = await Consumo.aggregate([
          {
            $match: {
              fechaConsumo: { 
                $gte: new Date(fechaInicio), 
                $lte: new Date(fechaFin) 
              },
              estado: 'facturado'
            }
          },
          {
            $group: {
              _id: {
                tipo: '$tipo',
                departamento: '$departamento'
              },
              cantidad: { $sum: 1 },
              ingresos: { $sum: '$total' },
              promedio: { $avg: '$total' }
            }
          },
          {
            $sort: { ingresos: -1 }
          }
        ]);

        // Consumos por hora del día
        const consumosPorHora = await Consumo.aggregate([
          {
            $match: {
              fechaConsumo: { 
                $gte: new Date(fechaInicio), 
                $lte: new Date(fechaFin) 
              },
              estado: 'facturado'
            }
          },
          {
            $project: {
              hora: { $hour: '$fechaConsumo' }
            }
          },
          {
            $group: {
              _id: '$hora',
              cantidad: { $sum: 1 }
            }
          },
          {
            $sort: { _id: 1 }
          }
        ]);

        // Top productos/servicios
        const topProductos = await Consumo.aggregate([
          {
            $match: {
              fechaConsumo: { 
                $gte: new Date(fechaInicio), 
                $lte: new Date(fechaFin) 
              },
              estado: 'facturado'
            }
          },
          {
            $unwind: '$items'
          },
          {
            $group: {
              _id: '$items.nombre',
              cantidad: { $sum: '$items.cantidad' },
              ingresos: { $sum: '$items.total' }
            }
          },
          {
            $sort: { ingresos: -1 }
          },
          {
            $limit: 10
          }
        ]);

        const ingresosTotales = consumos.reduce((sum, c) => sum + c.ingresos, 0);

        res.json({
          success: true,
          data: {
            periodo: { fechaInicio, fechaFin },
            ingresosTotales,
            detalle: consumos,
            distribucionHora: consumosPorHora,
            topProductos,
            estadisticas: {
              promedioConsumo: ingresosTotales / Math.max(1, consumos.reduce((sum, c) => sum + c.cantidad, 0)),
              consumosPorDia: Math.round(consumos.reduce((sum, c) => sum + c.cantidad, 0) / Math.max(1, dayjs(fechaFin).diff(dayjs(fechaInicio), 'day'))),
              tipoMasPopular: consumos[0]?._id.tipo || 'N/A'
            }
          }
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Métodos auxiliares para reportes
  static calcularEstadisticasOcupacion = (ocupacion) => {
    if (ocupacion.length === 0) {
      return {
        ocupacionPromedio: 0,
        picoOcupacion: 0,
        diasCompleto: 0,
        diasBajo: 0
      };
    }

    const ocupacionPromedio = ocupacion.reduce((sum, dia) => sum + dia.porcentajeOcupacion, 0) / ocupacion.length;
    const picoOcupacion = Math.max(...ocupacion.map(dia => dia.porcentajeOcupacion));
    const diasCompleto = ocupacion.filter(dia => dia.porcentajeOcupacion >= 90).length;
    const diasBajo = ocupacion.filter(dia => dia.porcentajeOcupacion <= 30).length;

    return {
      ocupacionPromedio: Math.round(ocupacionPromedio * 100) / 100,
      picoOcupacion: Math.round(picoOcupacion * 100) / 100,
      diasCompleto,
      diasBajo,
      porcentajeOcupacionEfectiva: Math.round((ocupacion.reduce((sum, dia) => sum + dia.ocupadas, 0) / 
        ocupacion.reduce((sum, dia) => sum + dia.total, 0)) * 10000) / 100
    };
  };

  static generarResumenCanales = (canales) => {
    const resumen = {
      canalPrincipal: canales[0] || null,
      canalesEfectivos: canales.filter(c => c.porcentajeIngresos > 10),
      canalesPorMejorar: canales.filter(c => c.porcentajeIngresos < 5),
      recomendaciones: []
    };

    // Generar recomendaciones
    if (resumen.canalesPorMejorar.length > 0) {
      resumen.recomendaciones.push({
        tipo: 'optimizacion_canales',
        mensaje: 'Algunos canales tienen bajo rendimiento',
        accion: 'Considerar reasignar recursos o mejorar estrategias en canales de bajo rendimiento'
      });
    }

    if (resumen.canalPrincipal && resumen.canalPrincipal.porcentajeIngresos > 50) {
      resumen.recomendaciones.push({
        tipo: 'dependencia_canal',
        mensaje: 'Alta dependencia de un solo canal',
        accion: 'Diversificar canales de venta para reducir riesgo'
      });
    }

    return resumen;
  };

  static generarRecomendacionesCancelaciones = (cancelaciones, tasaCancelacion) => {
    const recomendaciones = [];

    if (tasaCancelacion > 20) {
      recomendaciones.push({
        prioridad: 'alta',
        mensaje: 'Tasa de cancelación muy alta',
        accion: 'Revisar políticas de cancelación y estrategias de retención'
      });
    }

    // Identificar motivos principales
    const motivosPrincipales = cancelaciones
      .filter(c => c._id.motivo)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 3);

    if (motivosPrincipales.length > 0) {
      recomendaciones.push({
        prioridad: 'media',
        mensaje: 'Motivos principales de cancelación identificados',
        accion: 'Abordar los siguientes motivos: ' + motivosPrincipales.map(m => `${m._id.motivo} (${m.cantidad})`).join(', ')
      });
    }

    return recomendaciones;
  };

  // Métodos para generación de Excel
  static generarExcelOcupacion = async (res, ocupacion, fechaInicio, fechaFin) => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Ocupación');

      // Título
      worksheet.mergeCells('A1:F1');
      worksheet.getCell('A1').value = `Reporte de Ocupación - ${fechaInicio} al ${fechaFin}`;
      worksheet.getCell('A1').font = { size: 16, bold: true };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };

      // Encabezados
      worksheet.columns = [
        { header: 'Fecha', key: 'fecha', width: 15 },
        { header: 'Día', key: 'dia', width: 15 },
        { header: 'Ocupadas', key: 'ocupadas', width: 12 },
        { header: 'Disponibles', key: 'disponibles', width: 12 },
        { header: 'Total', key: 'total', width: 10 },
        { header: 'Ocupación %', key: 'ocupacion', width: 15 }
      ];

      // Datos
      ocupacion.forEach(dia => {
        worksheet.addRow({
          fecha: dayjs(dia.fecha).format('DD/MM/YYYY'),
          dia: dayjs(dia.fecha).format('dddd'),
          ocupadas: dia.ocupadas,
          disponibles: dia.disponibles,
          total: dia.total,
          ocupacion: `${dia.porcentajeOcupacion}%`
        });
      });

      // Estadísticas
      const estadisticas = this.calcularEstadisticasOcupacion(ocupacion);
      worksheet.addRow([]);
      worksheet.addRow(['ESTADÍSTICAS', '', '', '', '', '']);
      worksheet.addRow(['Ocupación Promedio', '', '', '', '', `${estadisticas.ocupacionPromedio}%`]);
      worksheet.addRow(['Pico de Ocupación', '', '', '', '', `${estadisticas.picoOcupacion}%`]);
      worksheet.addRow(['Días Completos (>90%)', '', '', '', '', estadisticas.diasCompleto]);
      worksheet.addRow(['Días Bajos (<30%)', '', '', '', '', estadisticas.diasBajo]);

      // Formato
      worksheet.getRow(2).font = { bold: true };
      worksheet.getRow(2).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // Configurar respuesta
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=reporte-ocupacion-${dayjs().format('YYYY-MM-DD')}.xlsx`
      );

      await workbook.xlsx.write(res);
      res.end();

    } catch (error) {
      throw error;
    }
  };

  static generarExcelFinanciero = async (res, reporte, fechaInicio, fechaFin) => {
    try {
      const workbook = new ExcelJS.Workbook();

      // Hoja 1: Resumen
      const resumenSheet = workbook.addWorksheet('Resumen');
      
      resumenSheet.mergeCells('A1:D1');
      resumenSheet.getCell('A1').value = `Reporte Financiero - ${fechaInicio} al ${fechaFin}`;
      resumenSheet.getCell('A1').font = { size: 16, bold: true };
      resumenSheet.getCell('A1').alignment = { horizontal: 'center' };

      resumenSheet.addRow([]);
      resumenSheet.addRow(['PERÍODO', `${fechaInicio} al ${fechaFin}`]);
      resumenSheet.addRow(['INGRESOS TOTALES', `$${reporte.resumen.totalIngresos.toFixed(2)}`]);
      resumenSheet.addRow(['TOTAL PAGOS', reporte.resumen.totalPagos]);
      resumenSheet.addRow(['TICKET PROMEDIO', `$${reporte.resumen.promedioPago.toFixed(2)}`]);
      resumenSheet.addRow(['INGRESOS DIARIOS PROM.', `$${reporte.kpis.ingresosDiariosPromedio.toFixed(2)}`]);
      resumenSheet.addRow(['EFICIENCIA COBRANZA', `${reporte.kpis.eficienciaCobranza.eficiencia}%`]);

      // Hoja 2: Métodos de Pago
      const metodosSheet = workbook.addWorksheet('Métodos de Pago');
      
      metodosSheet.columns = [
        { header: 'Método', key: 'metodo', width: 20 },
        { header: 'Cantidad', key: 'cantidad', width: 12 },
        { header: 'Total', key: 'total', width: 15 },
        { header: 'Promedio', key: 'promedio', width: 15 },
        { header: 'Participación %', key: 'participacion', width: 15 }
      ];

      reporte.desglose.metodosPago.forEach(metodo => {
        metodosSheet.addRow({
          metodo: metodo._id,
          cantidad: metodo.cantidad,
          total: metodo.total,
          promedio: metodo.promedio,
          participacion: `${((metodo.total / reporte.resumen.totalIngresos) * 100).toFixed(2)}%`
        });
      });

      // Hoja 3: Ingresos por Día
      const ingresosSheet = workbook.addWorksheet('Ingresos Diarios');
      
      ingresosSheet.columns = [
        { header: 'Fecha', key: 'fecha', width: 15 },
        { header: 'Ingresos', key: 'ingresos', width: 15 },
        { header: 'Pagos', key: 'pagos', width: 10 }
      ];

      reporte.seriesTemporales.ingresosPorDia.forEach(dia => {
        ingresosSheet.addRow({
          fecha: dia._id,
          ingresos: dia.total,
          pagos: dia.cantidad
        });
      });

      // Configurar respuesta
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=reporte-financiero-${dayjs().format('YYYY-MM-DD')}.xlsx`
      );

      await workbook.xlsx.write(res);
      res.end();

    } catch (error) {
      throw error;
    }
  };

  static generarExcelHuespedes = async (res, reporte, fechaInicio, fechaFin) => {
    try {
      const workbook = new ExcelJS.Workbook();

      // Hoja 1: Huéspedes Frecuentes
      const frecuentesSheet = workbook.addWorksheet('Huéspedes Frecuentes');
      
      frecuentesSheet.mergeCells('A1:E1');
      frecuentesSheet.getCell('A1').value = `Huéspedes Frecuentes - ${fechaInicio} al ${fechaFin}`;
      frecuentesSheet.getCell('A1').font = { size: 16, bold: true };
      frecuentesSheet.getCell('A1').alignment = { horizontal: 'center' };

      frecuentesSheet.columns = [
        { header: 'Nombre', key: 'nombre', width: 30 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Reservas', key: 'reservas', width: 12 },
        { header: 'Noches', key: 'noches', width: 12 },
        { header: 'Gasto Total', key: 'gasto', width: 15 }
      ];

      reporte.huespedesFrecuentes.forEach(huesped => {
        frecuentesSheet.addRow({
          nombre: huesped.nombre,
          email: huesped.email,
          reservas: huesped.reservas,
          noches: huesped.noches,
          gasto: huesped.gasto
        });
      });

      // Hoja 2: Por Nacionalidad
      const nacionalidadSheet = workbook.addWorksheet('Por Nacionalidad');
      
      nacionalidadSheet.columns = [
        { header: 'País', key: 'pais', width: 20 },
        { header: 'Huéspedes', key: 'cantidad', width: 12 },
        { header: 'Participación %', key: 'participacion', width: 15 }
      ];

      reporte.porPais.forEach(pais => {
        nacionalidadSheet.addRow({
          pais: pais._id,
          cantidad: pais.cantidad,
          participacion: `${((pais.cantidad / reporte.totalHuespedes) * 100).toFixed(2)}%`
        });
      });

      // Hoja 3: Por Categoría
      const categoriaSheet = workbook.addWorksheet('Por Categoría');
      
      categoriaSheet.columns = [
        { header: 'Categoría', key: 'categoria', width: 15 },
        { header: 'Huéspedes', key: 'cantidad', width: 12 },
        { header: 'Gasto Promedio', key: 'gastoPromedio', width: 15 },
        { header: 'Participación %', key: 'participacion', width: 15 }
      ];

      reporte.porCategoria.forEach(cat => {
        categoriaSheet.addRow({
          categoria: cat._id,
          cantidad: cat.cantidad,
          gastoPromedio: cat.gastoPromedio,
          participacion: `${((cat.cantidad / reporte.totalHuespedes) * 100).toFixed(2)}%`
        });
      });

      // Configurar respuesta
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=reporte-huespedes-${dayjs().format('YYYY-MM-DD')}.xlsx`
      );

      await workbook.xlsx.write(res);
      res.end();

    } catch (error) {
      throw error;
    }
  };

  static generarExcelHabitaciones = async (res, reporte) => {
    try {
      const workbook = new ExcelJS.Workbook();

      // Hoja 1: Estado de Habitaciones
      const estadoSheet = workbook.addWorksheet('Estado de Habitaciones');
      
      estadoSheet.mergeCells('A1:D1');
      estadoSheet.getCell('A1').value = 'Reporte de Estado de Habitaciones';
      estadoSheet.getCell('A1').font = { size: 16, bold: true };
      estadoSheet.getCell('A1').alignment = { horizontal: 'center' };

      estadoSheet.addRow([]);
      estadoSheet.addRow(['TOTAL HABITACIONES', reporte.totalHabitaciones]);
      estadoSheet.addRow(['OCUPACIÓN ACTUAL', `${reporte.porcentajeOcupacion}%`]);
      estadoSheet.addRow(['HABITACIONES OCUPADAS', reporte.habitacionesOcupadas]);

      estadoSheet.addRow([]);
      estadoSheet.addRow(['ESTADO', 'CANTIDAD', 'PORCENTAJE']);
      
      Object.entries(reporte.estados).forEach(([estado, cantidad]) => {
        estadoSheet.addRow([
          estado,
          cantidad,
          `${((cantidad / reporte.totalHabitaciones) * 100).toFixed(2)}%`
        ]);
      });

      // Hoja 2: Por Categoría
      const categoriaSheet = workbook.addWorksheet('Por Categoría');
      
      categoriaSheet.columns = [
        { header: 'Categoría', key: 'categoria', width: 15 },
        { header: 'Cantidad', key: 'cantidad', width: 12 },
        { header: 'Tarifa Promedio', key: 'tarifa', width: 15 },
        { header: 'Participación %', key: 'participacion', width: 15 }
      ];

      reporte.categorias.forEach(cat => {
        categoriaSheet.addRow({
          categoria: cat.categoria,
          cantidad: cat.cantidad,
          tarifa: cat.tarifaPromedio,
          participacion: `${((cat.cantidad / reporte.totalHabitaciones) * 100).toFixed(2)}%`
        });
      });

      // Configurar respuesta
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=reporte-habitaciones-${dayjs().format('YYYY-MM-DD')}.xlsx`
      );

      await workbook.xlsx.write(res);
      res.end();

    } catch (error) {
      throw error;
    }
  };

  // Métodos para generar datos de reportes
  static generarDatosReporteHuespedes = async (fechaInicio, fechaFin) => {
    const huespedesFrecuentes = await Huesped.aggregate([
      {
        $match: {
          fechaRegistro: { 
            $gte: new Date(fechaInicio), 
            $lte: new Date(fechaFin) 
          },
          activo: true
        }
      },
      {
        $project: {
          nombre: { $concat: ['$nombres', ' ', '$apellidos'] },
          email: 1,
          paisOrigen: 1,
          estadisticas: 1
        }
      },
      {
        $sort: { 'estadisticas.totalEstancias': -1 }
      },
      {
        $limit: 20
      }
    ]);

    const porPais = await Huesped.aggregate([
      {
        $match: {
          fechaRegistro: { 
            $gte: new Date(fechaInicio), 
            $lte: new Date(fechaFin) 
          },
          activo: true
        }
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
        $limit: 15
      }
    ]);

    const porCategoria = await Huesped.aggregate([
      {
        $match: {
          fechaRegistro: { 
            $gte: new Date(fechaInicio), 
            $lte: new Date(fechaFin) 
          },
          activo: true
        }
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

    const totalHuespedes = await Huesped.countDocuments({
      fechaRegistro: { 
        $gte: new Date(fechaInicio), 
        $lte: new Date(fechaFin) 
      },
      activo: true
    });

    return {
      totalHuespedes,
      huespedesFrecuentes,
      porPais,
      porCategoria,
      periodo: { fechaInicio, fechaFin }
    };
  };

  static generarDatosReporteHabitaciones = async () => {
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

module.exports = ReporteController;