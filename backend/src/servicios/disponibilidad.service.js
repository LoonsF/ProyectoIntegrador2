const { Habitacion, Reserva } = require('../modelos');
const { AppError } = require('../middleware/error.middleware');
const dayjs = require('dayjs');
const isBetween = require('dayjs/plugin/isBetween');

dayjs.extend(isBetween);

class DisponibilidadService {
  // Verificar disponibilidad de habitaciones
  static async verificarDisponibilidad(fechaEntrada, fechaSalida, criterios = {}) {
    try {
      const fechaInicio = new Date(fechaEntrada);
      const fechaFin = new Date(fechaSalida);

      if (fechaInicio >= fechaFin) {
        throw new AppError('La fecha de entrada debe ser anterior a la fecha de salida', 400);
      }

      // Validar que las fechas no sean en el pasado
      const hoy = new Date();
      if (fechaInicio < hoy) {
        throw new AppError('No se pueden hacer reservas para fechas pasadas', 400);
      }

      // Construir filtro para habitaciones
      const filtroHabitaciones = {
        disponibleParaReservar: true,
        activa: true,
        $or: [
          { estado: 'disponible' },
          { estado: 'reservada' }
        ]
      };

      // Aplicar criterios adicionales
      if (criterios.tipo) {
        filtroHabitaciones.tipo = criterios.tipo;
      }

      if (criterios.categoria) {
        filtroHabitaciones.categoria = criterios.categoria;
      }

      if (criterios.piso) {
        filtroHabitaciones.piso = criterios.piso;
      }

      if (criterios.capacidadMinima) {
        filtroHabitaciones.capacidadMaxima = { $gte: criterios.capacidadMinima };
      }

      if (criterios.amenidades && criterios.amenidades.length > 0) {
        filtroHabitaciones.amenidades = { $all: criterios.amenidades };
      }

      // Obtener habitaciones que coinciden con los criterios
      const habitaciones = await Habitacion.find(filtroHabitaciones);

      // Obtener reservas que se superponen con el rango de fechas
      const reservasSuperpuestas = await Reserva.find({
        $or: [
          {
            fechaEntrada: { $lt: fechaFin },
            fechaSalida: { $gt: fechaInicio }
          }
        ],
        estado: { $in: ['confirmada', 'pendiente', 'check-in', 'en-estadia'] }
      }).select('habitaciones fechaEntrada fechaSalida');

      // Crear mapa de ocupación por habitación
      const ocupacionPorHabitacion = new Map();

      // Inicializar mapa con todas las habitaciones
      habitaciones.forEach(habitacion => {
        ocupacionPorHabitacion.set(habitacion._id.toString(), {
          habitacion,
          ocupada: false,
          periodosOcupacion: []
        });
      });

      // Marcar habitaciones ocupadas
      reservasSuperpuestas.forEach(reserva => {
        reserva.habitaciones.forEach(h => {
          const habitacionId = h.habitacion.toString();
          const datos = ocupacionPorHabitacion.get(habitacionId);
          
          if (datos) {
            datos.ocupada = true;
            datos.periodosOcupacion.push({
              desde: reserva.fechaEntrada,
              hasta: reserva.fechaSalida,
              reservaId: reserva._id
            });
          }
        });
      });

      // Filtrar habitaciones disponibles
      const habitacionesDisponibles = [];
      const habitacionesOcupadas = [];

      ocupacionPorHabitacion.forEach((datos, habitacionId) => {
        // Verificar si la habitación está fuera de servicio
        if (datos.habitacion.estaFueraServicio) {
          return;
        }

        // Verificar si está ocupada en el período solicitado
        const estaOcupadaEnPeriodo = datos.periodosOcupacion.some(periodo => {
          const periodoInicio = new Date(periodo.desde);
          const periodoFin = new Date(periodo.hasta);
          return fechaInicio < periodoFin && fechaFin > periodoInicio;
        });

        if (estaOcupadaEnPeriodo) {
          habitacionesOcupadas.push({
            habitacion: datos.habitacion,
            periodosOcupacion: datos.periodosOcupacion
          });
        } else {
          habitacionesDisponibles.push(datos.habitacion);
        }
      });

      // Calcular estadísticas
      const estadisticas = {
        totalHabitaciones: habitaciones.length,
        disponibles: habitacionesDisponibles.length,
        ocupadas: habitacionesOcupadas.length,
        fueraServicio: habitaciones.filter(h => h.estaFueraServicio).length,
        porcentajeDisponibilidad: Math.round((habitacionesDisponibles.length / habitaciones.length) * 100)
      };

      // Agrupar por tipo
      const habitacionesPorTipo = {};
      habitacionesDisponibles.forEach(habitacion => {
        if (!habitacionesPorTipo[habitacion.tipo]) {
          habitacionesPorTipo[habitacion.tipo] = [];
        }
        habitacionesPorTipo[habitacion.tipo].push(habitacion);
      });

      // Calcular tarifas para el período
      const habitacionesConTarifa = habitacionesDisponibles.map(habitacion => {
        const noches = Math.ceil((fechaFin - fechaInicio) / (1000 * 60 * 60 * 24));
        const tarifaNoche = habitacion.tarifaActual;
        const tarifaTotal = tarifaNoche * noches;
        
        return {
          ...habitacion.toObject(),
          tarifaNoche,
          tarifaTotal,
          noches
        };
      });

      return {
        fechaEntrada: fechaInicio,
        fechaSalida: fechaFin,
        estadisticas,
        habitacionesDisponibles: habitacionesConTarifa,
        habitacionesPorTipo,
        sugerencias: this.generarSugerencias(habitacionesDisponibles, criterios)
      };

    } catch (error) {
      throw error;
    }
  }

  // Generar sugerencias basadas en criterios
  static generarSugerencias(habitaciones, criterios) {
    const sugerencias = [];

    // Si no hay habitaciones disponibles, sugerir fechas alternativas
    if (habitaciones.length === 0) {
      sugerencias.push({
        tipo: 'fechas-alternativas',
        mensaje: 'No hay habitaciones disponibles para las fechas seleccionadas',
        alternativas: [
          { dias: 1, mensaje: 'Intenta un día antes o después' },
          { dias: 7, mensaje: 'Prueba la próxima semana' }
        ]
      });
    }

    // Si hay criterios específicos y no hay coincidencias exactas
    if (criterios.capacidadMinima && habitaciones.length === 0) {
      // Encontrar habitaciones con capacidad cercana
      const habitacionesCercanas = habitaciones.filter(h => 
        h.capacidadMaxima >= criterios.capacidadMinima - 1
      );

      if (habitacionesCercanas.length > 0) {
        sugerencias.push({
          tipo: 'capacidad-cercana',
          mensaje: 'No hay habitaciones con la capacidad exacta, pero tenemos opciones cercanas',
          habitaciones: habitacionesCercanas
        });
      }
    }

    // Sugerir categorías superiores si no hay en la categoría solicitada
    const categoriasOrden = ['estandar', 'superior', 'lujo', 'premium'];
    if (criterios.categoria) {
      const categoriaIndex = categoriasOrden.indexOf(criterios.categoria);
      if (categoriaIndex !== -1) {
        const categoriasSuperiores = categoriasOrden.slice(categoriaIndex + 1);
        const habitacionesSuperiores = habitaciones.filter(h =>
          categoriasSuperiores.includes(h.categoria)
        );

        if (habitacionesSuperiores.length > 0) {
          sugerencias.push({
            tipo: 'categoria-superior',
            mensaje: `Te ofrecemos opciones en categorías superiores`,
            categorias: categoriasSuperiores,
            habitaciones: habitacionesSuperiores
          });
        }
      }
    }

    return sugerencias;
  }

  // Verificar disponibilidad para una habitación específica
  static async verificarDisponibilidadHabitacion(habitacionId, fechaEntrada, fechaSalida) {
    try {
      const habitacion = await Habitacion.findById(habitacionId);
      
      if (!habitacion) {
        throw new AppError('Habitación no encontrada', 404);
      }

      // Verificar si la habitación está disponible para reservar
      if (!habitacion.disponibleParaReservar) {
        return {
          disponible: false,
          motivo: 'Habitación no disponible para reservar',
          detalles: habitacion.estado
        };
      }

      // Verificar si está fuera de servicio
      if (habitacion.estaFueraServicio) {
        return {
          disponible: false,
          motivo: 'Habitación fuera de servicio',
          detalles: {
            desde: habitacion.fueraServicioDesde,
            hasta: habitacion.fueraServicioHasta,
            motivo: habitacion.motivoFueraServicio
          }
        };
      }

      // Verificar reservas superpuestas
      const reservasSuperpuestas = await Reserva.find({
        'habitaciones.habitacion': habitacionId,
        $or: [
          {
            fechaEntrada: { $lt: new Date(fechaSalida) },
            fechaSalida: { $gt: new Date(fechaEntrada) }
          }
        ],
        estado: { $in: ['confirmada', 'pendiente', 'check-in', 'en-estadia'] }
      });

      if (reservasSuperpuestas.length > 0) {
        const periodosOcupacion = reservasSuperpuestas.map(r => ({
          desde: r.fechaEntrada,
          hasta: r.fechaSalida,
          reservaId: r._id,
          estado: r.estado
        }));

        return {
          disponible: false,
          motivo: 'Habitación ocupada en el período solicitado',
          periodosOcupacion
        };
      }

      // Calcular tarifa
      const noches = Math.ceil(
        (new Date(fechaSalida) - new Date(fechaEntrada)) / (1000 * 60 * 60 * 24)
      );
      const tarifaNoche = habitacion.tarifaActual;
      const tarifaTotal = tarifaNoche * noches;

      return {
        disponible: true,
        habitacion: {
          _id: habitacion._id,
          numero: habitacion.numero,
          tipo: habitacion.tipo,
          categoria: habitacion.categoria,
          capacidadMaxima: habitacion.capacidadMaxima,
          amenidades: habitacion.amenidades
        },
        tarifas: {
          noche: tarifaNoche,
          total: tarifaTotal,
          noches,
          impuestosIncluidos: habitacion.impuestosIncluidos
        },
        checkIn: {
          hora: habitacion.horaCheckInPreferida,
          automatico: habitacion.checkInAutomatico
        },
        checkOut: {
          hora: habitacion.horaCheckOutPreferida,
          automatico: habitacion.checkOutAutomatico
        }
      };

    } catch (error) {
      throw error;
    }
  }

  // Obtener pronóstico de ocupación
  static async obtenerPronosticoOcupacion(dias = 30) {
    try {
      const hoy = new Date();
      const fechaFin = new Date();
      fechaFin.setDate(fechaFin.getDate() + dias);

      // Obtener todas las reservas futuras
      const reservasFuturas = await Reserva.find({
        fechaEntrada: { $lte: fechaFin },
        estado: { $in: ['confirmada', 'pendiente'] }
      }).select('fechaEntrada fechaSalida habitaciones');

      // Obtener todas las habitaciones
      const totalHabitaciones = await Habitacion.countDocuments({
        disponibleParaReservar: true,
        activa: true
      });

      // Calcular ocupación por día
      const pronostico = [];
      const fechaActual = new Date(hoy);

      for (let i = 0; i < dias; i++) {
        const fecha = new Date(fechaActual);
        let habitacionesOcupadas = 0;

        // Contar habitaciones ocupadas para esta fecha
        reservasFuturas.forEach(reserva => {
          if (fecha >= new Date(reserva.fechaEntrada) && fecha < new Date(reserva.fechaSalida)) {
            habitacionesOcupadas += reserva.habitaciones.length;
          }
        });

        const porcentajeOcupacion = totalHabitaciones > 0 
          ? (habitacionesOcupadas / totalHabitaciones) * 100 
          : 0;

        pronostico.push({
          fecha: new Date(fecha),
          diaSemana: fecha.toLocaleDateString('es-ES', { weekday: 'long' }),
          ocupadas: habitacionesOcupadas,
          disponibles: totalHabitaciones - habitacionesOcupadas,
          total: totalHabitaciones,
          porcentajeOcupacion: Math.round(porcentajeOcupacion * 100) / 100,
          tendencia: this.calcularTendencia(pronostico, porcentajeOcupacion)
        });

        fechaActual.setDate(fechaActual.getDate() + 1);
      }

      // Estadísticas del pronóstico
      const estadisticas = {
        periodo: {
          inicio: hoy,
          fin: fechaFin,
          dias
        },
        ocupacionPromedio: Math.round(
          pronostico.reduce((sum, dia) => sum + dia.porcentajeOcupacion, 0) / dias
        ),
        picoOcupacion: Math.max(...pronostico.map(dia => dia.porcentajeOcupacion)),
        diasAltaOcupacion: pronostico.filter(dia => dia.porcentajeOcupacion >= 80).length,
        diasBajaOcupacion: pronostico.filter(dia => dia.porcentajeOcupacion <= 30).length,
        recomendaciones: this.generarRecomendaciones(pronostico)
      };

      return {
        pronostico,
        estadisticas
      };

    } catch (error) {
      throw error;
    }
  }

  // Calcular tendencia de ocupación
  static calcularTendencia(datosHistoricos, valorActual) {
    if (datosHistoricos.length < 2) {
      return 'estable';
    }

    const valoresAnteriores = datosHistoricos.slice(-3).map(d => d.porcentajeOcupacion);
    const promedioAnterior = valoresAnteriores.reduce((a, b) => a + b, 0) / valoresAnteriores.length;
    
    const diferencia = valorActual - promedioAnterior;

    if (diferencia > 10) {
      return 'ascendente';
    } else if (diferencia < -10) {
      return 'descendente';
    } else {
      return 'estable';
    }
  }

  // Generar recomendaciones basadas en el pronóstico
  static generarRecomendaciones(pronostico) {
    const recomendaciones = [];

    // Identificar días de baja ocupación
    const diasBajaOcupacion = pronostico.filter(dia => dia.porcentajeOcupacion <= 30);
    if (diasBajaOcupacion.length > 3) {
      recomendaciones.push({
        tipo: 'promocion',
        mensaje: 'Período de baja ocupación detectado',
        accion: 'Considera ofertas especiales o promociones',
        dias: diasBajaOcupacion.map(dia => dia.fecha)
      });
    }

    // Identificar días de alta ocupación
    const diasAltaOcupacion = pronostico.filter(dia => dia.porcentajeOcupacion >= 90);
    if (diasAltaOcupacion.length > 0) {
      recomendaciones.push({
        tipo: 'alerta',
        mensaje: 'Días de alta ocupación pronosticados',
        accion: 'Asegurar disponibilidad de personal y recursos',
        dias: diasAltaOcupacion.map(dia => dia.fecha)
      });
    }

    // Identificar patrones de fin de semana
    const finesSemana = pronostico.filter(dia => {
      const diaSemana = dia.fecha.getDay();
      return diaSemana === 5 || diaSemana === 6 || diaSemana === 0;
    });

    const ocupacionFinSemana = finesSemana.reduce((sum, dia) => sum + dia.porcentajeOcupacion, 0) / finesSemana.length;
    const ocupacionEntreSemana = pronostico
      .filter(dia => !finesSemana.includes(dia))
      .reduce((sum, dia) => sum + dia.porcentajeOcupacion, 0) / (pronostico.length - finesSemana.length);

    if (ocupacionFinSemana - ocupacionEntreSemana > 20) {
      recomendaciones.push({
        tipo: 'patron',
        mensaje: 'Patrón de alta ocupación los fines de semana',
        accion: 'Ajustar tarifas dinámicas para fines de semana'
      });
    }

    return recomendaciones;
  }

  // Verificar disponibilidad para múltiples habitaciones
  static async verificarDisponibilidadGrupo(habitacionIds, fechaEntrada, fechaSalida) {
    try {
      const resultados = await Promise.all(
        habitacionIds.map(id => 
          this.verificarDisponibilidadHabitacion(id, fechaEntrada, fechaSalida)
        )
      );

      const disponibles = resultados.filter(r => r.disponible);
      const noDisponibles = resultados.filter(r => !r.disponible);

      return {
        totalSolicitadas: habitacionIds.length,
        disponibles: disponibles.length,
        noDisponibles: noDisponibles.length,
        detalles: {
          disponibles: disponibles.map(d => ({
            habitacionId: d.habitacion._id,
            numero: d.habitacion.numero,
            tarifa: d.tarifas
          })),
          noDisponibles: noDisponibles.map(nd => ({
            habitacionId: nd.habitacion?._id,
            motivo: nd.motivo,
            detalles: nd.detalles
          }))
        },
        todasDisponibles: disponibles.length === habitacionIds.length
      };

    } catch (error) {
      throw error;
    }
  }

  // Obtener historial de disponibilidad
  static async obtenerHistorialDisponibilidad(meses = 6) {
    try {
      const hoy = new Date();
      const fechaInicio = new Date();
      fechaInicio.setMonth(fechaInicio.getMonth() - meses);

      // Obtener reservas en el período
      const reservas = await Reserva.find({
        fechaCreacion: { $gte: fechaInicio, $lte: hoy }
      }).select('fechaEntrada fechaSalida habitaciones estado');

      // Obtener total de habitaciones
      const totalHabitaciones = await Habitacion.countDocuments({
        disponibleParaReservar: true
      });

      // Calcular ocupación por mes
      const ocupacionPorMes = {};
      const fechaActual = new Date(fechaInicio);

      while (fechaActual <= hoy) {
        const mesKey = `${fechaActual.getFullYear()}-${fechaActual.getMonth() + 1}`;
        
        if (!ocupacionPorMes[mesKey]) {
          ocupacionPorMes[mesKey] = {
            mes: mesKey,
            nombreMes: fechaActual.toLocaleString('es-ES', { month: 'long' }),
            dias: [],
            totalDias: 0,
            ocupacionTotal: 0
          };
        }

        // Calcular ocupación para este día
        let habitacionesOcupadas = 0;
        reservas.forEach(reserva => {
          const fechaReservaInicio = new Date(reserva.fechaEntrada);
          const fechaReservaFin = new Date(reserva.fechaSalida);
          
          if (fechaActual >= fechaReservaInicio && fechaActual < fechaReservaFin) {
            habitacionesOcupadas += reserva.habitaciones.length;
          }
        });

        const porcentajeOcupacion = totalHabitaciones > 0 
          ? (habitacionesOcupadas / totalHabitaciones) * 100 
          : 0;

        ocupacionPorMes[mesKey].dias.push({
          fecha: new Date(fechaActual),
          ocupadas: habitacionesOcupadas,
          porcentaje: porcentajeOcupacion
        });

        ocupacionPorMes[mesKey].totalDias++;
        ocupacionPorMes[mesKey].ocupacionTotal += porcentajeOcupacion;

        // Avanzar al siguiente día
        fechaActual.setDate(fechaActual.getDate() + 1);
      }

      // Calcular promedios
      const historial = Object.values(ocupacionPorMes).map(mes => ({
        mes: mes.mes,
        nombreMes: mes.nombreMes,
        ocupacionPromedio: Math.round((mes.ocupacionTotal / mes.totalDias) * 100) / 100,
        picoOcupacion: Math.max(...mes.dias.map(d => d.porcentaje)),
        diasAnalizados: mes.totalDias
      }));

      return {
        periodo: {
          inicio: fechaInicio,
          fin: hoy,
          meses
        },
        totalHabitaciones,
        historial,
        tendencia: this.analizarTendencia(historial)
      };

    } catch (error) {
      throw error;
    }
  }

  // Analizar tendencia del historial
  static analizarTendencia(historial) {
    if (historial.length < 2) {
      return { direccion: 'insuficiente_datos', fuerza: 0 };
    }

    const ultimosMeses = historial.slice(-3);
    const ocupaciones = ultimosMeses.map(m => m.ocupacionPromedio);
    
    // Calcular pendiente (tendencia lineal simple)
    const n = ocupaciones.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = ocupaciones.reduce((a, b) => a + b, 0);
    const sumXY = ocupaciones.reduce((sum, valor, i) => sum + (valor * i), 0);
    const sumX2 = ocupaciones.reduce((sum, _, i) => sum + (i * i), 0);

    const pendiente = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    
    let direccion;
    let fuerza = Math.abs(pendiente);

    if (pendiente > 0.5) {
      direccion = 'fuerte_ascenso';
    } else if (pendiente > 0.1) {
      direccion = 'ascenso';
    } else if (pendiente < -0.5) {
      direccion = 'fuerte_descenso';
    } else if (pendiente < -0.1) {
      direccion = 'descenso';
    } else {
      direccion = 'estable';
      fuerza = 0;
    }

    return { direccion, fuerza, pendiente };
  }
}

module.exports = DisponibilidadService;