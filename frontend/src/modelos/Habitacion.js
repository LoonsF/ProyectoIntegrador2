export class Habitacion {
  constructor(data = {}) {
    this.id = data._id || data.id || null
    this.numero = data.numero || ''
    this.nombre = data.nombre || ''
    this.tipo = data.tipo || 'doble-estandar'
    this.categoria = data.categoria || 'estandar'
    this.piso = data.piso || 1
    this.capacidadMaxima = data.capacidadMaxima || 2
    this.camas = data.camas || []
    this.amenidades = data.amenidades || []
    this.tamano = data.tamano || data.tamaño || 25
    this.unidadMedida = data.unidadMedida || 'm2'
    this.estado = data.estado || 'disponible'
    this.disponibleParaReservar = data.disponibleParaReservar !== false
    this.tarifaBase = data.tarifaBase || 1000
    this.tarifaActual = data.tarifaActual || data.tarifaBase || 1000
    this.impuestosIncluidos = data.impuestosIncluidos || false
    this.activa = data.activa !== false
    this.notas = data.notas || []
    
    this.limpieza = data.limpieza || {
      ultimaLimpieza: null,
      proximaLimpieza: null,
      nivelLimpieza: 'bueno',
      notasLimpieza: ''
    }
  }
  
  get estadoColor() {
    const colores = {
      disponible: 'success',
      ocupada: 'danger',
      reservada: 'warning',
      mantenimiento: 'secondary',
      limpieza: 'info',
      'fuera-servicio': 'dark',
      bloqueada: 'dark'
    }
    return colores[this.estado] || 'secondary'
  }
  
  get estadoLabel() {
    const labels = {
      disponible: 'Disponible',
      ocupada: 'Ocupada',
      reservada: 'Reservada',
      mantenimiento: 'Mantenimiento',
      limpieza: 'Limpieza',
      'fuera-servicio': 'Fuera de Servicio',
      bloqueada: 'Bloqueada'
    }
    return labels[this.estado] || this.estado
  }
  
  get tipoLabel() {
    const tipos = {
      'individual-estandar': 'Individual Estándar',
      'individual-superior': 'Individual Superior',
      'doble-estandar': 'Doble Estándar',
      'doble-superior': 'Doble Superior',
      'suite-junior': 'Suite Junior',
      'suite-ejecutiva': 'Suite Ejecutiva',
      'suite-presidencial': 'Suite Presidencial',
      familiar: 'Familiar',
      accesible: 'Accesible'
    }
    return tipos[this.tipo] || this.tipo
  }
  
  get puedeReservar() {
    return this.disponibleParaReservar && 
           this.estado === 'disponible' && 
           this.activa
  }
  
  toJSON() {
    return {
      numero: this.numero,
      nombre: this.nombre,
      tipo: this.tipo,
      categoria: this.categoria,
      piso: this.piso,
      capacidadMaxima: this.capacidadMaxima,
      camas: this.camas,
      amenidades: this.amenidades,
      tamano: this.tamano,
      unidadMedida: this.unidadMedida,
      estado: this.estado,
      disponibleParaReservar: this.disponibleParaReservar,
      tarifaBase: this.tarifaBase,
      impuestosIncluidos: this.impuestosIncluidos,
      limpieza: this.limpieza
    }
  }
}