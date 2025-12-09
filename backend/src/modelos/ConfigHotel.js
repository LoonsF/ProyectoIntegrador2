const mongoose = require('mongoose');

const configHotelSchema = new mongoose.Schema({
  // Información del Hotel
  nombre: {
    type: String,
    required: true,
    default: 'Grand Luxury Hotel'
  },
  slogan: String,
  categoria: {
    type: String,
    enum: ['1-estrella', '2-estrellas', '3-estrellas', '4-estrellas', '5-estrellas', 'boutique', 'apart-hotel'],
    default: '4-estrellas'
  },
  
  // Contacto
  email: {
    type: String,
    required: true,
    default: 'info@grandluxury.com'
  },
  telefono: {
    type: String,
    required: true,
    default: '+1 234 567 890'
  },
  telefonoEmergencia: String,
  fax: String,
  whatsapp: String,
  
  // Dirección
  direccion: {
    calle: String,
    numero: String,
    colonia: String,
    ciudad: String,
    estado: String,
    codigoPostal: String,
    pais: {
      type: String,
      default: 'México'
    },
    coordenadas: {
      lat: Number,
      lng: Number
    }
  },
  
  // Configuración de Horarios
  horarios: {
    checkIn: {
      horaInicio: {
        type: String,
        default: '15:00'
      },
      horaFin: {
        type: String,
        default: '00:00'
      }
    },
    checkOut: {
      horaInicio: {
        type: String,
        default: '00:00'
      },
      horaFin: {
        type: String,
        default: '11:00'
      }
    },
    recepcion: {
      abierto24Horas: {
        type: Boolean,
        default: true
      },
      horarios: [{
        dia: {
          type: String,
          enum: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
        },
        apertura: String,
        cierre: String
      }]
    },
    restaurante: [{
      nombre: String,
      horarios: String
    }],
    bar: [{
      nombre: String,
      horarios: String
    }],
    gimnasio: String,
    spa: String,
    piscina: String
  },
  
  // Políticas
  politicas: {
    cancelacion: [{
      nombre: String,
      descripcion: String,
      horasAnticipacion: Number,
      penalizacionPorcentaje: Number,
      aplicaPara: [String]
    }],
    ninos: {
      permitidos: {
        type: Boolean,
        default: true
      },
      edadMaximaGratis: {
        type: Number,
        default: 12
      },
      cunaGratis: {
        type: Boolean,
        default: true
      },
      camasExtra: {
        costoPorNoche: Number,
        edadMinima: Number
      }
    },
    mascotas: {
      permitidas: {
        type: Boolean,
        default: false
      },
      costoPorNoche: Number,
      tamanioMaximo: String,
      tiposPermitidos: [String],
      reglas: String
    },
    fumar: {
      permitido: {
        type: Boolean,
        default: false
      },
      areasDesignadas: [String],
      multa: Number
    },
    depositoGarantia: {
      requerido: {
        type: Boolean,
        default: true
      },
      monto: Number,
      devolucionHoras: {
        type: Number,
        default: 24
      }
    },
    edadMinimaCheckIn: {
      type: Number,
      default: 18
    }
  },
  
  // Tarifas e Impuestos
  impuestos: [{
    nombre: {
      type: String,
      required: true
    },
    porcentaje: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    aplicaA: [{
      type: String,
      enum: ['hospedaje', 'alimentos', 'bebidas', 'servicios', 'todos']
    }],
    obligatorio: {
      type: Boolean,
      default: true
    },
    incluidoEnPrecio: {
      type: Boolean,
      default: false
    }
  }],
  comisiones: {
    otaPorcentaje: {
      type: Number,
      default: 15,
      min: 0,
      max: 50
    },
    agenciaPorcentaje: {
      type: Number,
      default: 10,
      min: 0,
      max: 30
    }
  },
  
  // Configuración de Habitaciones
  habitaciones: {
    totalHabitaciones: {
      type: Number,
      default: 100
    },
    tipos: [{
      nombre: String,
      codigo: String,
      capacidadMaxima: Number,
      tarifaBase: Number,
      descripcion: String,
      amenities: [String],
      imagenes: [String]
    }],
    categorias: [{
      nombre: String,
      orden: Number,
      color: String
    }]
  },
  
  // Configuración de Pagos
  pagos: {
    metodosAceptados: [{
      type: String,
      enum: ['efectivo', 'tarjeta-credito', 'tarjeta-debito', 'transferencia', 'paypal', 'cheque']
    }],
    tarjetasAceptadas: [{
      type: String,
      enum: ['visa', 'mastercard', 'amex', 'discover']
    }],
    monedaPrincipal: {
      type: String,
      default: 'USD'
    },
    monedasAceptadas: [{
      codigo: String,
      nombre: String,
      simbolo: String,
      tasaCambio: Number
    }],
    propinaIncluida: {
      type: Boolean,
      default: false
    },
    propinaPorcentaje: {
      type: Number,
      default: 10,
      min: 0,
      max: 30
    }
  },
  
  // Configuración del Sistema
  sistema: {
    zonaHoraria: {
      type: String,
      default: 'America/Mexico_City'
    },
    idiomaPrincipal: {
      type: String,
      default: 'es'
    },
    idiomasSoportados: [{
      codigo: String,
      nombre: String
    }],
    formatoFecha: {
      type: String,
      default: 'DD/MM/YYYY'
    },
    formatoHora: {
      type: String,
      default: '24h'
    },
    diasAnticipacionReserva: {
      type: Number,
      default: 365
    },
    estanciaMaxima: {
      type: Number,
      default: 30
    },
    notificaciones: {
      emailReservas: {
        type: Boolean,
        default: true
      },
      smsCheckIn: {
        type: Boolean,
        default: true
      },
      recordatorioCheckOut: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Integraciones
  integraciones: {
    otas: [{
      nombre: String,
      activa: Boolean,
      apiKey: String,
      syncAutomatica: Boolean
    }],
    pms: {
      nombre: String,
      activa: Boolean,
      configuracion: mongoose.Schema.Types.Mixed
    },
    canalManager: {
      nombre: String,
      activa: Boolean,
      configuracion: mongoose.Schema.Types.Mixed
    },
    puntoVenta: {
      nombre: String,
      activa: Boolean,
      configuracion: mongoose.Schema.Types.Mixed
    }
  },
  
  // Personalización
  personalizacion: {
    logoUrl: String,
    faviconUrl: String,
    colores: {
      primario: {
        type: String,
        default: '#1e40af'
      },
      secundario: {
        type: String,
        default: '#3b82f6'
      },
      acento: {
        type: String,
        default: '#f59e0b'
      }
    },
    estilos: {
      fuentePrincipal: {
        type: String,
        default: 'Inter'
      },
      borderRadius: {
        type: String,
        default: '8px'
      }
    }
  },
  
  // Metadata
  version: {
    type: Number,
    default: 1
  },
  fechaActualizacion: {
    type: Date,
    default: Date.now
  },
  actualizadoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  notas: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices
configHotelSchema.index({ version: 1 });

// Middleware para actualizar fecha y versión
configHotelSchema.pre('save', function(next) {
  this.fechaActualizacion = new Date();
  this.version += 1;
  next();
});

// Método para obtener configuración activa
configHotelSchema.statics.obtenerConfigActiva = async function() {
  const config = await this.findOne().sort({ version: -1 });
  if (!config) {
    // Crear configuración por defecto si no existe
    return await this.create({});
  }
  return config;
};

// Método para actualizar configuración
configHotelSchema.statics.actualizarConfig = async function(datos, usuarioId) {
  const configActual = await this.obtenerConfigActiva();
  
  // Crear nueva versión
  const nuevaConfig = new this({
    ...configActual.toObject(),
    ...datos,
    _id: undefined, // Generar nuevo _id
    actualizadoPor: usuarioId
  });
  
  return await nuevaConfig.save();
};

// Virtual para obtener impuestos totales
configHotelSchema.virtual('impuestosTotales').get(function() {
  return this.impuestos.reduce((total, impuesto) => {
    return total + impuesto.porcentaje;
  }, 0);
});

// Virtual para obtener monedas aceptadas como string
configHotelSchema.virtual('monedasAceptadasString').get(function() {
  return this.pagos.monedasAceptadas.map(m => m.codigo).join(', ');
});

// Virtual para obtener métodos de pago como string
configHotelSchema.virtual('metodosPagoString').get(function() {
  return this.pagos.metodosAceptados.join(', ');
});

module.exports = mongoose.model('ConfigHotel', configHotelSchema);