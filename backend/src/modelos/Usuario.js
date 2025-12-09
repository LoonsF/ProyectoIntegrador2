const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const usuarioSchema = new mongoose.Schema({
  // Información Personal
  nombres: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true
  },
  apellidos: {
    type: String,
    required: [true, 'Los apellidos son obligatorios'],
    trim: true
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
    required: [true, 'El teléfono es obligatorio']
  },
  fechaNacimiento: Date,
  genero: {
    type: String,
    enum: ['masculino', 'femenino', 'otro', 'prefiero-no-decir']
  },
  
  // Autenticación
  password: {
    type: String,
    required: [true, 'La contraseña es obligatoria'],
    minlength: [8, 'La contraseña debe tener al menos 8 caracteres'],
    select: false
  },
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  // Roles y Permisos
  rol: {
    type: String,
    enum: [
      'superadmin',
      'administrador',
      'gerente',
      'recepcionista',
      'housekeeping',
      'mantenimiento',
      'restaurante',
      'seguridad',
      'contabilidad',
      'marketing'
    ],
    default: 'recepcionista'
  },
  permisos: [{
    modulo: String,
    acciones: [String]
  }],
  departamento: {
    type: String,
    required: true
  },
  
  // Estado
  activo: {
    type: Boolean,
    default: true
  },
  bloqueado: {
    type: Boolean,
    default: false
  },
  motivoBloqueo: String,
  fechaBloqueo: Date,
  intentosLogin: {
    type: Number,
    default: 0
  },
  ultimoLogin: Date,
  fechaExpiracionCuenta: Date,
  
  // Configuración
  idiomaPreferido: {
    type: String,
    default: 'es',
    enum: ['es', 'en', 'fr', 'de', 'pt']
  },
  zonaHoraria: {
    type: String,
    default: 'America/Mexico_City'
  },
  tema: {
    type: String,
    enum: ['claro', 'oscuro', 'auto'],
    default: 'claro'
  },
  notificaciones: {
    email: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: true
    },
    reservas: {
      type: Boolean,
      default: true
    },
    alertas: {
      type: Boolean,
      default: true
    }
  },
  
  // Información Laboral
  empleadoId: {
    type: String,
    unique: true,
    sparse: true
  },
  fechaContratacion: Date,
  fechaTerminacion: Date,
  puesto: String,
  turno: {
    type: String,
    enum: ['matutino', 'vespertino', 'nocturno', 'mixto']
  },
  supervisor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  
  // Seguridad
  ultimoCambioPassword: Date,
  historialPasswords: [{
    password: String,
    fecha: Date
  }],
  sesionesActivas: [{
    token: String,
    fechaInicio: Date,
    ultimaActividad: Date,
    dispositivo: String,
    ip: String,
    userAgent: String
  }],
  
  // Contacto de Emergencia
  contactoEmergencia: {
    nombre: String,
    relacion: String,
    telefono: String
  },
  
  // Documentos
  documentos: [{
    tipo: String,
    numero: String,
    archivoUrl: String,
    fechaExpiracion: Date
  }],
  
  // Auditoría
  creadoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  modificadoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  
  // Metadata
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  notas: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices
usuarioSchema.index({ email: 1 }, { unique: true });
usuarioSchema.index({ empleadoId: 1 }, { unique: true, sparse: true });
usuarioSchema.index({ rol: 1 });
usuarioSchema.index({ departamento: 1 });
usuarioSchema.index({ activo: 1 });
usuarioSchema.index({ 'sesionesActivas.token': 1 });

// Virtual para nombre completo
usuarioSchema.virtual('nombreCompleto').get(function() {
  return `${this.nombres} ${this.apellidos}`;
});

// Virtual para si está activo
usuarioSchema.virtual('estaActivo').get(function() {
  return this.activo && !this.bloqueado;
});

// Middleware para encriptar password antes de guardar
usuarioSchema.pre('save', async function(next) {
  // Solo encriptar si el password fue modificado
  if (!this.isModified('password')) return next();
  
  try {
    // Encriptar password
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    
    // Guardar en historial
    this.historialPasswords.push({
      password: this.password,
      fecha: new Date()
    });
    
    // Mantener solo los últimos 5 passwords
    if (this.historialPasswords.length > 5) {
      this.historialPasswords = this.historialPasswords.slice(-5);
    }
    
    this.ultimoCambioPassword = new Date();
    next();
  } catch (error) {
    next(error);
  }
});

// Middleware para generar empleadoId si no existe
usuarioSchema.pre('save', function(next) {
  if (!this.empleadoId && this.rol !== 'superadmin') {
    const year = new Date().getFullYear().toString().slice(-2);
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.empleadoId = `EMP-${year}-${random}`;
  }
  next();
});

// Método para comparar passwords
usuarioSchema.methods.compararPassword = async function(passwordCandidata) {
  return await bcrypt.compare(passwordCandidata, this.password);
};

// Método para verificar si el password ha expirado
usuarioSchema.methods.passwordExpirado = function() {
  if (!this.ultimoCambioPassword) return false;
  
  const diasExpiracion = 90; // Cambiar password cada 90 días
  const ahora = new Date();
  const diferenciaDias = Math.floor((ahora - this.ultimoCambioPassword) / (1000 * 60 * 60 * 24));
  
  return diferenciaDias > diasExpiracion;
};

// Método para verificar si el password ha sido usado antes
usuarioSchema.methods.passwordUsadoAntes = async function(passwordCandidata) {
  for (const historial of this.historialPasswords) {
    const coincide = await bcrypt.compare(passwordCandidata, historial.password);
    if (coincide) return true;
  }
  return false;
};

// Método para registrar sesión
usuarioSchema.methods.registrarSesion = function(token, dispositivo, ip, userAgent) {
  this.sesionesActivas.push({
    token,
    fechaInicio: new Date(),
    ultimaActividad: new Date(),
    dispositivo,
    ip,
    userAgent
  });
  
  // Mantener máximo 10 sesiones activas
  if (this.sesionesActivas.length > 10) {
    this.sesionesActivas = this.sesionesActivas.slice(-10);
  }
  
  return this.save();
};

// Método para cerrar sesión
usuarioSchema.methods.cerrarSesion = function(token) {
  this.sesionesActivas = this.sesionesActivas.filter(s => s.token !== token);
  return this.save();
};

// Método para actualizar última actividad
usuarioSchema.methods.actualizarActividad = function(token) {
  const sesion = this.sesionesActivas.find(s => s.token === token);
  if (sesion) {
    sesion.ultimaActividad = new Date();
    return this.save();
  }
  return this;
};

// Método para incrementar intentos de login
usuarioSchema.methods.incrementarIntentosLogin = function() {
  this.intentosLogin += 1;
  
  // Bloquear después de 5 intentos fallidos
  if (this.intentosLogin >= 5) {
    this.bloqueado = true;
    this.motivoBloqueo = 'Demasiados intentos fallidos de login';
    this.fechaBloqueo = new Date();
  }
  
  return this.save();
};

// Método para resetear intentos de login
usuarioSchema.methods.resetearIntentosLogin = function() {
  this.intentosLogin = 0;
  this.ultimoLogin = new Date();
  return this.save();
};

module.exports = mongoose.model('Usuario', usuarioSchema);