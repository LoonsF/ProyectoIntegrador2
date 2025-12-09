const mongoose = require('mongoose');

const pagoSchema = new mongoose.Schema({
  // Identificación
  referencia: {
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
  huesped: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Huesped',
    required: true
  },
  
  // Información del Pago
  tipo: {
    type: String,
    enum: [
      'anticipo',
      'pago-parcial',
      'pago-total',
      'deposito-garantia',
      'consumo',
      'multa',
      'reembolso'
    ],
    required: true
  },
  metodo: {
    type: String,
    enum: [
      'efectivo',
      'tarjeta-credito',
      'tarjeta-debito',
      'transferencia',
      'paypal',
      'cheque',
      'puntos',
      'cortesia',
      'otros'
    ],
    required: true
  },
  
  // Detalles de Tarjeta (si aplica)
  tarjeta: {
    ultimosCuatro: String,
    tipo: {
      type: String,
      enum: ['visa', 'mastercard', 'amex', 'discover', 'otro']
    },
    nombreTitular: String,
    fechaExpiracion: String,
    token: String // Tokenizado para seguridad
  },
  
  // Montos
  monto: {
    type: Number,
    required: true,
    min: 0
  },
  moneda: {
    type: String,
    default: 'USD',
    uppercase: true
  },
  tipoCambio: {
    type: Number,
    default: 1
  },
  montoOriginal: {
    type: Number,
    required: true
  },
  
  // Impuestos y Comisiones
  impuestos: {
    type: Number,
    default: 0
  },
  comision: {
    type: Number,
    default: 0
  },
  comisionPorcentaje: {
    type: Number,
    min: 0,
    max: 100
  },
  
  // Estado
  estado: {
    type: String,
    enum: [
      'pendiente',
      'procesando',
      'completado',
      'fallido',
      'revertido',
      'reembolsado'
    ],
    default: 'pendiente'
  },
  codigoAutorizacion: String,
  referenciaExterna: String,
  fechaProcesamiento: Date,
  fechaCompletado: Date,
  
  // Información de Reembolso
  reembolso: {
    monto: Number,
    fecha: Date,
    motivo: String,
    metodo: String,
    referenciaReembolso: String
  },
  
  // Notas y Observaciones
  notas: String,
  motivoFallido: String,
  
  // Auditoría
  registradoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true
  },
  caja: {
    type: String,
    required: true
  },
  turno: {
    type: String,
    required: true
  },
  
  // Seguridad
  firmaDigital: String,
  comprobanteUrl: String,
  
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
pagoSchema.index({ referencia: 1 });
pagoSchema.index({ reserva: 1 });
pagoSchema.index({ huesped: 1 });
pagoSchema.index({ estado: 1 });
pagoSchema.index({ metodo: 1 });
pagoSchema.index({ fechaCompletado: 1 });
pagoSchema.index({ 'tarjeta.ultimosCuatro': 1 });

// Middleware pre-save para generar referencia
pagoSchema.pre('save', async function(next) {
  if (!this.referencia) {
    const fecha = new Date();
    const year = fecha.getFullYear().toString().slice(-2);
    const month = (fecha.getMonth() + 1).toString().padStart(2, '0');
    const day = fecha.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    this.referencia = `PAY-${year}${month}${day}-${random}`;
  }
  
  // Si es pago con tarjeta, asegurar que los últimos 4 dígitos estén enmascarados
  if (this.metodo.includes('tarjeta') && this.tarjeta && this.tarjeta.ultimosCuatro) {
    this.tarjeta.ultimosCuatro = this.tarjeta.ultimosCuatro.replace(/\d(?=\d{4})/g, '*');
  }
  
  next();
});

// Método para procesar pago
pagoSchema.methods.procesar = async function(codigoAutorizacion, referenciaExterna) {
  if (this.estado !== 'pendiente') {
    throw new Error('Solo se pueden procesar pagos pendientes');
  }
  
  this.estado = 'procesando';
  this.codigoAutorizacion = codigoAutorizacion;
  this.referenciaExterna = referenciaExterna;
  this.fechaProcesamiento = new Date();
  
  await this.save();
  return this;
};

// Método para completar pago
pagoSchema.methods.completar = async function() {
  if (!['pendiente', 'procesando'].includes(this.estado)) {
    throw new Error('No se puede completar el pago en este estado');
  }
  
  this.estado = 'completado';
  this.fechaCompletado = new Date();
  
  await this.save();
  return this;
};

// Método para fallar pago
pagoSchema.methods.fallar = async function(motivo) {
  this.estado = 'fallido';
  this.motivoFallido = motivo;
  
  await this.save();
  return this;
};

// Método para reembolsar
pagoSchema.methods.reembolsar = async function(monto, motivo, metodo, referenciaReembolso) {
  if (this.estado !== 'completado') {
    throw new Error('Solo se pueden reembolsar pagos completados');
  }
  
  if (monto > this.monto) {
    throw new Error('El monto a reembolsar no puede ser mayor al monto original');
  }
  
  this.estado = 'reembolsado';
  this.reembolso = {
    monto,
    fecha: new Date(),
    motivo,
    metodo,
    referenciaReembolso
  };
  
  await this.save();
  return this;
};

// Virtual para obtener la fecha formateada
pagoSchema.virtual('fechaFormateada').get(function() {
  return this.fechaCreacion.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
});

// Virtual para verificar si es reembolsable
pagoSchema.virtual('esReembolsable').get(function() {
  const fechaPago = this.fechaCompletado || this.fechaCreacion;
  const diasTranscurridos = Math.floor((new Date() - fechaPago) / (1000 * 60 * 60 * 24));
  
  return this.estado === 'completado' && diasTranscurridos <= 30;
});

module.exports = mongoose.model('Pago', pagoSchema);