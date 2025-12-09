const mongoose = require('mongoose');
const validator = require('validator');

const huespedSchema = new mongoose.Schema({
  // Información Personal
  nombres: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true,
    maxlength: [100, 'El nombre no puede exceder 100 caracteres']
  },
  apellidos: {
    type: String,
    required: [true, 'Los apellidos son obligatorios'],
    trim: true,
    maxlength: [100, 'Los apellidos no pueden exceder 100 caracteres']
  },
  email: {
    type: String,
    required: [true, 'El email es obligatorio'],
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Por favor ingrese un email válido']
  },
  telefono: {
    type: String,
    required: [true, 'El teléfono es obligatorio'],
    validate: {
      validator: function(v) {
        return /^[+]?[0-9\s\-\(\)]{10,}$/.test(v);
      },
      message: 'Por favor ingrese un número de teléfono válido'
    }
  },
  fechaNacimiento: {
    type: Date,
    required: true
  },
  genero: {
    type: String,
    enum: ['masculino', 'femenino', 'otro', 'prefiero-no-decir'],
    required: true
  },
  
  // Documentos de Identificación
  tipoDocumento: {
    type: String,
    enum: ['pasaporte', 'cedula', 'licencia', 'dni', 'otro'],
    required: true
  },
  numeroDocumento: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  paisOrigen: {
    type: String,
    required: true,
    default: 'US'
  },
  paisExpedicion: {
    type: String,
    required: true
  },
  fechaExpiracionDocumento: Date,
  
  // Dirección
  direccion: {
    calle: String,
    ciudad: String,
    estado: String,
    codigoPostal: String,
    pais: String
  },
  
  // Preferencias
  preferencias: {
    habitacion: {
      pisoPreferido: Number,
      vistaPreferida: {
        type: String,
        enum: ['mar', 'montaña', 'ciudad', 'jardin', 'piscina']
      },
      tipoCama: {
        type: String,
        enum: ['king', 'queen', 'doble', 'individual']
      }
    },
    servicios: [{
      type: String,
      enum: ['desayuno-en-habitacion', 'periodico', 'almohadas-extra', 'toallas-extra']
    }],
    alergias: [String],
    requerimientosEspeciales: String,
    idiomas: [String]
  },
  
  // Historial del Huésped
  estadisticas: {
    totalEstancias: {
      type: Number,
      default: 0
    },
    nochesTotales: {
      type: Number,
      default: 0
    },
    gastoTotal: {
      type: Number,
      default: 0
    },
    ultimaVisita: Date,
    categoria: {
      type: String,
      enum: ['bronce', 'plata', 'oro', 'platino', 'diamante'],
      default: 'bronce'
    }
  },
  
  // Información de Contacto de Emergencia
  contactoEmergencia: {
    nombre: String,
    relacion: String,
    telefono: String,
    email: String
  },
  
  // Metadata
  fechaRegistro: {
    type: Date,
    default: Date.now
  },
  usuarioRegistro: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  activo: {
    type: Boolean,
    default: true
  },
  notas: [{
    contenido: String,
    fecha: {
      type: Date,
      default: Date.now
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario'
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices para búsqueda rápida
huespedSchema.index({ email: 1 });
huespedSchema.index({ numeroDocumento: 1 });
huespedSchema.index({ nombres: 'text', apellidos: 'text' });
huespedSchema.index({ 'estadisticas.categoria': 1 });
huespedSchema.index({ activo: 1 });

// Virtual para nombre completo
huespedSchema.virtual('nombreCompleto').get(function() {
  return `${this.nombres} ${this.apellidos}`;
});

// Virtual para edad
huespedSchema.virtual('edad').get(function() {
  const hoy = new Date();
  const nacimiento = new Date(this.fechaNacimiento);
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const mes = hoy.getMonth() - nacimiento.getMonth();
  
  if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad--;
  }
  
  return edad;
});

// Middleware pre-save para validar fecha de nacimiento
huespedSchema.pre('save', function(next) {
  if (this.fechaNacimiento > new Date()) {
    next(new Error('La fecha de nacimiento no puede ser en el futuro'));
  }
  next();
});

// Método para actualizar estadísticas
huespedSchema.methods.actualizarEstadisticas = async function(reserva) {
  this.estadisticas.totalEstancias += 1;
  this.estadisticas.nochesTotales += reserva.noches;
  this.estadisticas.gastoTotal += reserva.total;
  this.estadisticas.ultimaVisita = new Date();
  
  // Actualizar categoría basada en gasto total
  if (this.estadisticas.gastoTotal >= 10000) {
    this.estadisticas.categoria = 'diamante';
  } else if (this.estadisticas.gastoTotal >= 5000) {
    this.estadisticas.categoria = 'platino';
  } else if (this.estadisticas.gastoTotal >= 2000) {
    this.estadisticas.categoria = 'oro';
  } else if (this.estadisticas.gastoTotal >= 1000) {
    this.estadisticas.categoria = 'plata';
  }
  
  await this.save();
};

// Método para agregar nota
huespedSchema.methods.agregarNota = function(contenido, usuarioId) {
  this.notas.push({
    contenido,
    usuario: usuarioId
  });
  return this.save();
};

module.exports = mongoose.model('Huesped', huespedSchema);