const mongoose = require('mongoose');

const reservaSchema = new mongoose.Schema({
  // Información General
  codigoReserva: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  origen: {
    type: String,
    enum: ['web', 'telefono', 'agencia', 'walk-in', 'corporativo', 'ota'],
    required: true
  },
  canal: {
    type: String,
    enum: ['directo', 'booking', 'expedia', 'airbnb', 'agencia-viajes'],
    required: true
  },
  
  // Fechas
  fechaEntrada: {
    type: Date,
    required: true
  },
  fechaSalida: {
    type: Date,
    required: true
  },
  horaEstimadaLlegada: String,
  horaEstimadaSalida: String,
  fechaRealCheckIn: Date,
  fechaRealCheckOut: Date,
  noches: {
    type: Number,
    required: true,
    min: 1
  },
  
  // Huéspedes
  huespedPrincipal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Huesped',
    required: true
  },
  acompanantes: [{
    huesped: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Huesped'
    },
    relacion: String,
    edad: Number
  }],
  totalPersonas: {
    type: Number,
    required: true,
    min: 1
  },
  totalAdultos: {
    type: Number,
    required: true,
    min: 1
  },
  totalNinos: {
    type: Number,
    default: 0
  },
  edadesNinos: [Number],
  
  // Habitaciones
  habitaciones: [{
    habitacion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Habitacion',
      required: true
    },
    tarifaAplicada: Number,
    tarifaBase: Number,
    impuestos: Number,
    comision: Number,
    serviciosIncluidos: [String],
    notas: String
  }],
  
  // Estado
  estado: {
    type: String,
    enum: [
      'pendiente',
      'confirmada',
      'check-in',
      'en-estadia',
      'check-out',
      'cancelada',
      'no-show',
      'modificada'
    ],
    default: 'pendiente'
  },
  motivoCancelacion: String,
  fechaCancelacion: Date,
  
  // Tarifas y Pagos
  tarifaTotal: {
    type: Number,
    required: true,
    min: 0
  },
  impuestosTotal: {
    type: Number,
    default: 0
  },
  comisionesTotal: {
    type: Number,
    default: 0
  },
  descuentos: [{
    tipo: String,
    monto: Number,
    codigo: String,
    motivo: String
  }],
  totalDescuentos: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  saldoPendiente: {
    type: Number,
    default: 0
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
  
  // Pagos
  pagos: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pago'
  }],
  anticipoRequerido: {
    type: Number,
    default: 0
  },
  anticipoPagado: {
    type: Number,
    default: 0
  },
  metodoPagoPreferido: {
    type: String,
    enum: ['efectivo', 'tarjeta', 'transferencia', 'paypal', 'otro']
  },
  
  // Políticas
  politicaCancelacion: {
    tipo: String,
    fechaLimite: Date,
    penalizacion: Number
  },
  fechaLimiteModificacion: Date,
  fechaLimiteCancelacionGratuita: Date,
  
  // Servicios Adicionales
  serviciosAdicionales: [{
    servicio: String,
    fecha: Date,
    cantidad: Number,
    precioUnitario: Number,
    total: Number,
    facturado: {
      type: Boolean,
      default: false
    }
  }],
  
  // Check-in/out
  datosCheckIn: {
    fechaHora: Date,
    recibidoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario'
    },
    documentosVerificados: [String],
    firmaDigital: String,
    depositoGarantia: Number,
    metodoPagoDeposito: String
  },
  datosCheckOut: {
    fechaHora: Date,
    procesadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario'
    },
    horaSalidaReal: Date,
    multas: [{
      concepto: String,
      monto: Number
    }],
    totalMultas: {
      type: Number,
      default: 0
    },
    devolucionDeposito: Number,
    observaciones: String
  },
  
  // Consumos
  consumos: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Consumo'
  }],
  totalConsumos: {
    type: Number,
    default: 0
  },
  
  // Notas y Comentarios
  notas: [{
    contenido: String,
    fecha: {
      type: Date,
      default: Date.now
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario'
    },
    tipo: {
      type: String,
      enum: ['general', 'servicio', 'limpieza', 'mantenimiento', 'queja']
    }
  }],
  requerimientosEspeciales: String,
  preferencias: String,
  
  // Seguimiento
  recordatoriosEnviados: [{
    tipo: String,
    fecha: Date,
    metodo: String,
    estado: String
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
  fechaModificacion: Date,
  usuarioModificacion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Índices
reservaSchema.index({ codigoReserva: 1 });
reservaSchema.index({ estado: 1 });
reservaSchema.index({ fechaEntrada: 1 });
reservaSchema.index({ fechaSalida: 1 });
reservaSchema.index({ huespedPrincipal: 1 });
reservaSchema.index({ 'habitaciones.habitacion': 1 });
reservaSchema.index({ origen: 1 });
reservaSchema.index({ canal: 1 });

// Virtual para si está activa
reservaSchema.virtual('estaActiva').get(function() {
  const ahora = new Date();
  return ahora >= this.fechaEntrada && ahora <= this.fechaSalida && 
         ['check-in', 'en-estadia'].includes(this.estado);
});

// Virtual para si está próxima
reservaSchema.virtual('esProxima').get(function() {
  const ahora = new Date();
  const diasHastaEntrada = Math.floor((this.fechaEntrada - ahora) / (1000 * 60 * 60 * 24));
  return diasHastaEntrada <= 7 && diasHastaEntrada >= 0 && 
         ['confirmada', 'pendiente'].includes(this.estado);
});

// Middleware pre-save para generar código de reserva
reservaSchema.pre('save', async function(next) {
  if (!this.codigoReserva) {
    const year = new Date().getFullYear().toString().slice(-2);
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.codigoReserva = `HOTEL-${year}${month}-${random}`;
  }
  
  // Calcular noches
  if (this.fechaEntrada && this.fechaSalida) {
    const diffTime = Math.abs(this.fechaSalida - this.fechaEntrada);
    this.noches = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  
  // Calcular totales
  if (this.isModified('tarifaTotal') || this.isModified('impuestosTotal') || 
      this.isModified('descuentos') || this.isModified('totalConsumos')) {
    
    this.total = this.tarifaTotal + this.impuestosTotal + this.totalConsumos - this.totalDescuentos;
    this.saldoPendiente = Math.max(0, this.total - this.anticipoPagado);
  }
  
  next();
});

// Método para check-in
reservaSchema.methods.realizarCheckIn = async function(usuarioId, datos = {}) {
  if (this.estado !== 'confirmada' && this.estado !== 'pendiente') {
    throw new Error('Solo se puede hacer check-in de reservas confirmadas o pendientes');
  }
  
  this.estado = 'check-in';
  this.fechaRealCheckIn = new Date();
  this.datosCheckIn = {
    fechaHora: new Date(),
    recibidoPor: usuarioId,
    documentosVerificados: datos.documentosVerificados || [],
    depositoGarantia: datos.depositoGarantia || 0,
    metodoPagoDeposito: datos.metodoPagoDeposito || 'efectivo'
  };
  
  // Cambiar estado de habitaciones a ocupadas
  for (const hab of this.habitaciones) {
    const habitacion = await mongoose.model('Habitacion').findById(hab.habitacion);
    if (habitacion) {
      await habitacion.cambiarEstado('ocupada', 'Check-in realizado');
    }
  }
  
  await this.save();
  return this;
};

// Método para check-out
reservaSchema.methods.realizarCheckOut = async function(usuarioId, datos = {}) {
  if (this.estado !== 'en-estadia') {
    throw new Error('Solo se puede hacer check-out de reservas en estadía');
  }
  
  this.estado = 'check-out';
  this.fechaRealCheckOut = new Date();
  this.datosCheckOut = {
    fechaHora: new Date(),
    procesadoPor: usuarioId,
    horaSalidaReal: datos.horaSalidaReal || new Date(),
    multas: datos.multas || [],
    totalMultas: datos.multas ? datos.multas.reduce((sum, m) => sum + m.monto, 0) : 0,
    devolucionDeposito: datos.devolucionDeposito || 0,
    observaciones: datos.observaciones || ''
  };
  
  // Actualizar saldo pendiente
  this.saldoPendiente = Math.max(0, this.total + this.datosCheckOut.totalMultas - this.anticipoPagado);
  
  // Cambiar estado de habitaciones a limpieza
  for (const hab of this.habitaciones) {
    const habitacion = await mongoose.model('Habitacion').findById(hab.habitacion);
    if (habitacion) {
      await habitacion.cambiarEstado('limpieza', 'Check-out realizado');
    }
  }
  
  // Actualizar estadísticas del huésped
  const huesped = await mongoose.model('Huesped').findById(this.huespedPrincipal);
  if (huesped) {
    await huesped.actualizarEstadisticas(this);
  }
  
  await this.save();
  return this;
};

// Método para cancelar
reservaSchema.methods.cancelar = async function(motivo, usuarioId) {
  if (['cancelada', 'check-out', 'no-show'].includes(this.estado)) {
    throw new Error('No se puede cancelar una reserva en este estado');
  }
  
  this.estado = 'cancelada';
  this.motivoCancelacion = motivo;
  this.fechaCancelacion = new Date();
  this.usuarioModificacion = usuarioId;
  
  // Liberar habitaciones
  for (const hab of this.habitaciones) {
    const habitacion = await mongoose.model('Habitacion').findById(hab.habitacion);
    if (habitacion && habitacion.estado === 'reservada') {
      await habitacion.cambiarEstado('disponible', 'Reserva cancelada');
    }
  }
  
  // Aplicar penalización según política
  if (this.politicaCancelacion && this.politicaCancelacion.fechaLimite) {
    const ahora = new Date();
    if (ahora > this.politicaCancelacion.fechaLimite) {
      this.descuentos.push({
        tipo: 'penalizacion-cancelacion',
        monto: this.politicaCancelacion.penalizacion,
        motivo: `Penalización por cancelación tardía: ${motivo}`
      });
      this.totalDescuentos += this.politicaCancelacion.penalizacion;
    }
  }
  
  await this.save();
  return this;
};

// Método para agregar consumo
reservaSchema.methods.agregarConsumo = async function(consumoId) {
  this.consumos.push(consumoId);
  
  // Actualizar total de consumos
  const Consumo = mongoose.model('Consumo');
  const consumo = await Consumo.findById(consumoId);
  if (consumo) {
    this.totalConsumos += consumo.total;
    this.total += consumo.total;
    this.saldoPendiente += consumo.total;
  }
  
  await this.save();
  return this;
};

module.exports = mongoose.model('Reserva', reservaSchema);