export class Usuario {
  constructor(data = {}) {
    this.id = data._id || data.id || null
    this.nombres = data.nombres || ''
    this.apellidos = data.apellidos || ''
    this.nombreCompleto = data.nombreCompleto || `${this.nombres} ${this.apellidos}`
    this.email = data.email || ''
    this.telefono = data.telefono || ''
    this.rol = data.rol || 'recepcionista'
    this.departamento = data.departamento || ''
    this.activo = data.activo !== false
    this.bloqueado = data.bloqueado || false
    this.empleadoId = data.empleadoId || ''
    this.fechaContratacion = data.fechaContratacion ? new Date(data.fechaContratacion) : null
    this.puesto = data.puesto || ''
    
    this.permisos = data.permisos || []
    this.idiomaPreferido = data.idiomaPreferido || 'es'
    this.zonaHoraria = data.zonaHoraria || 'America/Mexico_City'
    this.tema = data.tema || 'claro'
    
    this.notificaciones = data.notificaciones || {
      email: true,
      push: true,
      reservas: true,
      alertas: true
    }
    
    this.ultimoLogin = data.ultimoLogin ? new Date(data.ultimoLogin) : null
  }
  
  get rolLabel() {
    const roles = {
      superadmin: 'Super Administrador',
      administrador: 'Administrador',
      gerente: 'Gerente',
      recepcionista: 'Recepcionista',
      housekeeping: 'Housekeeping',
      mantenimiento: 'Mantenimiento',
      restaurante: 'Restaurante',
      seguridad: 'Seguridad',
      contabilidad: 'Contabilidad',
      marketing: 'Marketing'
    }
    return roles[this.rol] || this.rol
  }
  
  get rolColor() {
    const colores = {
      superadmin: 'danger',
      administrador: 'warning',
      gerente: 'primary',
      recepcionista: 'success',
      housekeeping: 'info',
      mantenimiento: 'secondary',
      restaurante: 'warning',
      seguridad: 'dark',
      contabilidad: 'success',
      marketing: 'primary'
    }
    return colores[this.rol] || 'secondary'
  }
  
  get estaActivo() {
    return this.activo && !this.bloqueado
  }
  
  hasRole(roles) {
    return Array.isArray(roles) ? roles.includes(this.rol) : roles === this.rol
  }
  
  hasPermission(modulo, accion) {
    if (!this.permisos || !Array.isArray(this.permisos)) return false
    
    const permiso = this.permisos.find(p => p.modulo === modulo)
    return permiso && permiso.acciones.includes(accion)
  }
  
  toJSON() {
    return {
      nombres: this.nombres,
      apellidos: this.apellidos,
      email: this.email,
      telefono: this.telefono,
      rol: this.rol,
      departamento: this.departamento,
      empleadoId: this.empleadoId,
      fechaContratacion: this.fechaContratacion,
      puesto: this.puesto,
      idiomaPreferido: this.idiomaPreferido,
      zonaHoraria: this.zonaHoraria,
      tema: this.tema,
      notificaciones: this.notificaciones,
      activo: this.activo
    }
  }
}