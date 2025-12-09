export class Reserva {
  constructor(data = {}) {
    this.id = data._id || data.id || null
    this.codigoReserva = data.codigoReserva || ''
    this.origen = data.origen || 'web'
    this.canal = data.canal || 'directo'
    this.fechaEntrada = data.fechaEntrada ? new Date(data.fechaEntrada) : null
    this.fechaSalida = data.fechaSalida ? new Date(data.fechaSalida) : null
    this.noches = data.noches || 1
    this.huespedPrincipal = data.huespedPrincipal || null
    this.huespedPrincipalInfo = data.huespedPrincipalInfo || null
    this.totalPersonas = data.totalPersonas || 1
    this.totalAdultos = data.totalAdultos || 1
    this.totalNinos = data.totalNinos || 0
    this.habitaciones = data.habitaciones || []
    this.estado = data.estado || 'pendiente'
    this.tarifaTotal = data.tarifaTotal || 0
    this.impuestosTotal = data.impuestosTotal || 0
    this.descuentos = data.descuentos || []
    this.totalDescuentos = data.totalDescuentos || 0
    this.total = data.total || 0
    this.saldoPendiente = data.saldoPendiente || 0
    this.anticipoPagado = data.anticipoPagado || 0
    this.moneda = data.moneda || 'USD'
    this.consumos = data.consumos || []
    this.totalConsumos = data.totalConsumos || 0
    this.notas = data.notas || []
    
    this.datosCheckIn = data.datosCheckIn || null
    this.datosCheckOut = data.datosCheckOut || null
    this.fechaRealCheckIn = data.fechaRealCheckIn ? new Date(data.fechaRealCheckIn) : null
    this.fechaRealCheckOut = data.fechaRealCheckOut ? new Date(data.fechaRealCheckOut) : null
  }
  
  get estadoColor() {
    const colores = {
      pendiente: 'warning',
      confirmada: 'success',
      'check-in': 'info',
      'en-estadia': 'primary',
      'check-out': 'secondary',
      cancelada: 'danger',
      'no-show': 'dark',
      modificada: 'warning'
    }
    return colores[this.estado] || 'secondary'
  }
  
  get estadoLabel() {
    const labels = {
      pendiente: 'Pendiente',
      confirmada: 'Confirmada',
      'check-in': 'Check-in',
      'en-estadia': 'En Estadía',
      'check-out': 'Check-out',
      cancelada: 'Cancelada',
      'no-show': 'No Show',
      modificada: 'Modificada'
    }
    return labels[this.estado] || this.estado
  }
  
  get origenLabel() {
    const origenes = {
      web: 'Web',
      telefono: 'Teléfono',
      agencia: 'Agencia',
      'walk-in': 'Walk-in',
      corporativo: 'Corporativo',
      ota: 'OTA'
    }
    return origenes[this.origen] || this.origen
  }
  
  get esActiva() {
    const ahora = new Date()
    return this.fechaEntrada <= ahora && 
           this.fechaSalida >= ahora && 
           ['check-in', 'en-estadia'].includes(this.estado)
  }
  
  get esProxima() {
    const ahora = new Date()
    const diasHastaEntrada = Math.floor((this.fechaEntrada - ahora) / (1000 * 60 * 60 * 24))
    return diasHastaEntrada <= 7 && 
           diasHastaEntrada >= 0 && 
           ['confirmada', 'pendiente'].includes(this.estado)
  }
  
  get puedeCheckIn() {
    const ahora = new Date()
    return (this.estado === 'confirmada' || this.estado === 'pendiente') &&
           ahora >= this.fechaEntrada &&
           !this.fechaRealCheckIn
  }
  
  get puedeCheckOut() {
    return this.estado === 'en-estadia' && 
           !this.fechaRealCheckOut
  }
  
  get totalConImpuestos() {
    return this.tarifaTotal + this.impuestosTotal
  }
  
  toJSON() {
    return {
      codigoReserva: this.codigoReserva,
      origen: this.origen,
      canal: this.canal,
      fechaEntrada: this.fechaEntrada,
      fechaSalida: this.fechaSalida,
      noches: this.noches,
      huespedPrincipal: this.huespedPrincipal,
      totalPersonas: this.totalPersonas,
      totalAdultos: this.totalAdultos,
      totalNinos: this.totalNinos,
      habitaciones: this.habitaciones.map(h => ({
        habitacion: h.habitacion,
        tarifaAplicada: h.tarifaAplicada
      })),
      estado: this.estado,
      tarifaTotal: this.tarifaTotal,
      impuestosTotal: this.impuestosTotal,
      descuentos: this.descuentos,
      moneda: this.moneda,
      anticipoPagado: this.anticipoPagado,
      notas: this.notas
    }
  }
}