const mongoose = require('mongoose');

const consumoSchema = new mongoose.Schema({
  // Identificación
  codigo: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  
  // Relaciones
  reserva: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reserva',
    required: true
  },
  habitacion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Habitacion',
    required: true
  },
  huesped: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Huesped',
    required: true
  },
  
  // Detalles del Consumo
  tipo: {
    type: String,
    enum: [
      'restaurante',
      'room-service',
      'minibar',
      'lavanderia',
      'spa',
      'gimnasio',
      'estacionamiento',
      'telefono',
      'internet',
      'otros'
    ],
    required: true
  },
  categoria: {
    type: String,
    enum: ['alimentos', 'bebidas', 'servicios', 'otros'],
    required: true
  },
  descripcion: {
    type: String,
    required: true,
    trim: true
  },
  
  // Items
  items: [{
    nombre: {
      type: String,
      required: true
    },
    cantidad: {
      type: Number,
      required: true,
      min: 1
    },
    precioUnitario: {
      type: Number,
      required: true,
      min: 0
    },
    total: {
      type: Number,
      required: true,
      min: 0
    },
    impuestos: {
      type: Number,
      default: 0
    },
    notas: String
  }],
  
  // Totales
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  impuestos: {
    type: Number,
    default: 0
  },
  propina: {
    type: Number,
    default: 0
  },
  descuento: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Estado y Facturación
  estado: {
    type: String,
    enum: ['pendiente', 'facturado', 'pagado', 'cancelado'],
    default: 'pendiente'
  },
  facturado: {
    type: Boolean,
    default: false
  },
  fechaFacturacion: Date,
  pago: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pago'
  },
  
  // Información del Servicio
  fechaConsumo: {
    type: Date,
    required: true,
    default: Date.now
  },
  horaConsumo: String,
  empleadoRegistro: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  departamento: {
    type: String,
    enum: ['restaurante', 'bar', 'lavanderia', 'spa', 'recepcion', 'otros']
  },
  
  // Notas
  notas: String,
  motivoCancelacion: String,
  
  // Metadata
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  activo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices
consumoSchema.index({ codigo: 1 });
consumoSchema.index({ reserva: 1 });
consumoSchema.index({ habitacion: 1 });
consumoSchema.index({ huesped: 1 });
consumoSchema.index({ tipo: 1 });
consumoSchema.index({ fechaConsumo: 1 });
consumoSchema.index({ estado: 1 });
consumoSchema.index({ facturado: 1 });

// Middleware pre-save para calcular totales
consumoSchema.pre('save', function(next) {
  if (this.isModified('items')) {
    this.subtotal = this.items.reduce((sum, item) => sum + item.total, 0);
    this.total = this.subtotal + this.impuestos + this.propina - this.descuento;
  }
  
  // Generar código si no existe
  if (!this.codigo) {
    const fecha = new Date();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.codigo = `CONS-${fecha.getFullYear()}${(fecha.getMonth() + 1).toString().padStart(2, '0')}-${random}`;
  }
  
  next();
});

// Método para facturar
consumoSchema.methods.facturar = async function() {
  if (this.facturado) {
    throw new Error('El consumo ya está facturado');
  }
  
  this.facturado = true;
  this.estado = 'facturado';
  this.fechaFacturacion = new Date();
  
  await this.save();
  return this;
};

// Método para marcar como pagado
consumoSchema.methods.marcarComoPagado = async function(pagoId) {
  this.estado = 'pagado';
  this.pago = pagoId;
  
  await this.save();
  return this;
};

// Método para cancelar
consumoSchema.methods.cancelar = async function(motivo) {
  if (this.facturado) {
    throw new Error('No se puede cancelar un consumo ya facturado');
  }
  
  this.estado = 'cancelado';
  this.motivoCancelacion = motivo;
  this.activo = false;
  
  await this.save();
  return this;
};

// Virtual para obtener la fecha formateada
consumoSchema.virtual('fechaFormateada').get(function() {
  return this.fechaConsumo.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
});

module.exports = mongoose.model('Consumo', consumoSchema);