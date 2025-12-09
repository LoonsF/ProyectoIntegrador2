export class Huesped {
  constructor(data = {}) {
    this.id = data._id || data.id || null
    this.nombres = data.nombres || ''
    this.apellidos = data.apellidos || ''
    this.nombreCompleto = data.nombreCompleto || `${this.nombres} ${this.apellidos}`
    this.email = data.email || ''
    this.telefono = data.telefono || ''
    this.fechaNacimiento = data.fechaNacimiento ? new Date(data.fechaNacimiento) : null
    this.genero = data.genero || 'prefiero-no-decir'
    this.tipoDocumento = data.tipoDocumento || 'cedula'
    this.numeroDocumento = data.numeroDocumento || ''
    this.paisOrigen = data.paisOrigen || 'MX'
    this.paisExpedicion = data.paisExpedicion || 'MX'
    
    this.direccion = data.direccion || {
      calle: '',
      ciudad: '',
      estado: '',
      codigoPostal: '',
      pais: ''
    }
    
    this.preferencias = data.preferencias || {
      habitacion: {
        pisoPreferido: null,
        vistaPreferida: '',
        tipoCama: ''
      },
      servicios: [],
      alergias: [],
      requerimientosEspeciales: '',
      idiomas: []
    }
    
    this.estadisticas = data.estadisticas || {
      totalEstancias: 0,
      nochesTotales: 0,
      gastoTotal: 0,
      ultimaVisita: null,
      categoria: 'bronce'
    }
    
    this.contactoEmergencia = data.contactoEmergencia || {
      nombre: '',
      relacion: '',
      telefono: '',
      email: ''
    }
    
    this.notas = data.notas || []
    this.activo = data.activo !== false
    this.fechaRegistro = data.fechaRegistro ? new Date(data.fechaRegistro) : new Date()
  }
  
  get edad() {
    if (!this.fechaNacimiento) return null
    const hoy = new Date()
    const nacimiento = new Date(this.fechaNacimiento)
    let edad = hoy.getFullYear() - nacimiento.getFullYear()
    const mes = hoy.getMonth() - nacimiento.getMonth()
    
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--
    }
    
    return edad
  }
  
  get esFrecuente() {
    return this.estadisticas.totalEstancias >= 3
  }
  
  get categoriaColor() {
    const colores = {
      bronce: '#cd7f32',
      plata: '#c0c0c0',
      oro: '#ffd700',
      platino: '#e5e4e2',
      diamante: '#b9f2ff'
    }
    return colores[this.estadisticas.categoria] || '#6b7280'
  }
  
  toJSON() {
    return {
      nombres: this.nombres,
      apellidos: this.apellidos,
      email: this.email,
      telefono: this.telefono,
      fechaNacimiento: this.fechaNacimiento,
      genero: this.genero,
      tipoDocumento: this.tipoDocumento,
      numeroDocumento: this.numeroDocumento,
      paisOrigen: this.paisOrigen,
      paisExpedicion: this.paisExpedicion,
      direccion: this.direccion,
      preferencias: this.preferencias,
      contactoEmergencia: this.contactoEmergencia
    }
  }
}