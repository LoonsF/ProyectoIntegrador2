const mongoose = require('mongoose');

const habitacionSchema = new mongoose.Schema({
  // Identificación
  numero: {
    type: String,
    required: [true, 'El número de habitación es obligatorio'],
    unique: true,
    uppercase: true,
    trim: true
  },
  nombre: {
    type: String,
    trim: true
  },
  
  // Características
  tipo: {
    type: String,
    enum: [
      'individual-estandar',
      'individual-superior',
      'doble-estandar',
      'doble-superior',
      'suite-junior',
      'suite-ejecutiva',
      'suite-presidencial',
      'familiar',
      'accesible'
    ],
    required: true
  },
  categoria: {
    type: String,
    enum: ['estandar', 'superior', 'lujo', 'premium'],
    required: true
  },
  piso: {
    type: Number,
    required: true,
    min: [1, 'El piso debe ser al menos 1'],
    max: [50, 'El piso no puede exceder 50']
  },
  
  // Configuración
  capacidadMaxima: {
    type: Number,
    required: true,
    min: [1, 'La capacidad mínima es 1 persona'],
    max: [10, 'La capacidad máxima es 10 personas']
  },
  camas: [{
    tipo: {
      type: String,
      enum: ['king', 'queen', 'doble', 'individual', 'sofá-cama']
    },
    cantidad: {
      type: Number,
      min: 1
    }
  }],
  
  // Amenidades
  amenidades: [{
    type: String,
    enum: [
      'tv-pantalla-plana',
      'minibar',
      'caja-fuerte',
      'jacuzzi',
      'balcon',
      'vista-al-mar',
      'vista-a-la-ciudad',
      'cafetera',
      'tetera',
      'plancha',
      'secador',
      'aire-acondicionado',
      'calefaccion',
      'wifi',
      'escritorio',
      'sala-estar'
    ]
  }],
  tamaño: {
    type: Number,
    min: 10,
    max: 500
  },
  unidadMedida: {
    type: String,
    enum: ['m2', 'ft2'],
    default: 'm2'
  },
  
  // Estado y Disponibilidad
  estado: {
    type: String,
    enum: [
      'disponible',
      'ocupada',
      'reservada',
      'mantenimiento',
      'limpieza',
      'fuera-servicio',
      'bloqueada'
    ],
    default: 'disponible'
  },
  disponibleParaReservar: {
    type: Boolean,
    default: true
  },
  fueraServicioDesde: Date,
  fueraServicioHasta: Date,
  motivoFueraServicio: String,
  
  // Precios y Tarifas
  tarifaBase: {
    type: Number,
    required: true,
    min: [0, 'La tarifa no puede ser negativa']
  },
  tarifasEspeciales: [{
    fechaInicio: Date,
    fechaFin: Date,
    tarifa: Number,
    motivo: String
  }],
  impuestosIncluidos: {
    type: Boolean,
    default: false
  },
  comisionOTA: {
    type: Number,
    min: 0,
    max: 50,
    default: 15
  },
  
  // Configuración Check-in/out
  checkInAutomatico: {
    type: Boolean,
    default: false
  },
  checkOutAutomatico: {
    type: Boolean,
    default: false
  },
  horaCheckInPreferida: {
    type: String,
    default: '15:00'
  },
  horaCheckOutPreferida: {
    type: String,
    default: '11:00'
  },
  
  // Control de Acceso
  llavesDigitales: [{
    codigo: String,
    fechaInicio: Date,
    fechaFin: Date,
    activa: Boolean,
    huésped: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Huesped'
    }
  }],
  
  // Limpieza y Mantenimiento
  limpieza: {
    ultimaLimpieza: Date,
    proximaLimpieza: Date,
    nivelLimpieza: {
      type: String,
      enum: ['excelente', 'bueno', 'regular', 'necesita-mejora'],
      default: 'bueno'
    },
    notasLimpieza: String
  },
  
  // Inventario
  inventario: [{
    item: String,
    cantidad: Number,
    estado: {
      type: String,
      enum: ['bueno', 'regular', 'malo', 'faltante']
    },
    ultimaRevision: Date
  }],
  
  // Metadata
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  usuarioCreacion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  activa: {
    type: Boolean,
    default: true
  },
  notas: [{
    contenido: String,
    fecha: Date,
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

// Índices
habitacionSchema.index({ numero: 1 });
habitacionSchema.index({ tipo: 1 });
habitacionSchema.index({ piso: 1 });
habitacionSchema.index({ estado: 1 });
habitacionSchema.index({ 'tarifasEspeciales.fechaInicio': 1, 'tarifasEspeciales.fechaFin': 1 });
habitacionSchema.index({ activa: 1 });

// Virtual para tarifa actual
habitacionSchema.virtual('tarifaActual').get(function() {
  const ahora = new Date();
  
  // Buscar tarifa especial vigente
  const tarifaEspecial = this.tarifasEspeciales.find(t => 
    ahora >= t.fechaInicio && ahora <= t.fechaFin
  );
  
  return tarifaEspecial ? tarifaEspecial.tarifa : this.tarifaBase;
});

// Virtual para si está fuera de servicio
habitacionSchema.virtual('estaFueraServicio').get(function() {
  if (!this.fueraServicioDesde || !this.fueraServicioHasta) {
    return false;
  }
  
  const ahora = new Date();
  return ahora >= this.fueraServicioDesde && ahora <= this.fueraServicioHasta;
});

// Método para verificar disponibilidad
habitacionSchema.methods.estaDisponible = function(fechaInicio, fechaFin) {
  // Verificar si está fuera de servicio
  if (this.estaFueraServicio) {
    return false;
  }
  
  // Verificar estado actual
  if (!this.disponibleParaReservar || this.estado === 'fuera-servicio') {
    return false;
  }
  
  // Verificar fechas de tarifa especial si aplican
  const conflictoTarifa = this.tarifasEspeciales.some(t => 
    fechaInicio <= t.fechaFin && fechaFin >= t.fechaInicio
  );
  
  return !conflictoTarifa;
};

// Método para cambiar estado
habitacionSchema.methods.cambiarEstado = async function(nuevoEstado, motivo = '') {
  const estadosPermitidos = [
    'disponible',
    'ocupada',
    'reservada',
    'mantenimiento',
    'limpieza',
    'fuera-servicio',
    'bloqueada'
  ];
  
  if (!estadosPermitidos.includes(nuevoEstado)) {
    throw new Error(`Estado no válido: ${nuevoEstado}`);
  }
  
  this.estado = nuevoEstado;
  
  // Si se marca como fuera de servicio, establecer fechas
  if (nuevoEstado === 'fuera-servicio') {
    this.fueraServicioDesde = new Date();
    this.fueraServicioHasta = null; // Se debe establecer manualmente
    this.motivoFueraServicio = motivo;
  }
  
  // Si vuelve a disponible, limpiar fuera de servicio
  if (nuevoEstado === 'disponible' && this.estado === 'fuera-servicio') {
    this.fueraServicioDesde = null;
    this.fueraServicioHasta = null;
    this.motivoFueraServicio = '';
  }
  
  await this.save();
  return this;
};

// Método para programar limpieza
habitacionSchema.methods.programarLimpieza = function(fecha) {
  this.limpieza.proximaLimpieza = fecha;
  return this.save();
};

module.exports = mongoose.model('Habitacion', habitacionSchema);