export const formateadores = {
  // Formatear moneda
  moneda: (valor, moneda = 'USD', locale = 'es-MX') => {
    if (valor === null || valor === undefined) return ''
    
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: moneda,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(valor)
  },
  
  // Formatear fecha
  fecha: (fecha, formato = 'es-MX') => {
    if (!fecha) return ''
    
    const date = new Date(fecha)
    return date.toLocaleDateString(formato, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  },
  
  // Formatear fecha y hora
  fechaHora: (fecha, locale = 'es-MX') => {
    if (!fecha) return ''
    
    const date = new Date(fecha)
    return date.toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  },
  
  // Formatear para mostrar tiempo relativo
  tiempoRelativo: (fecha) => {
    if (!fecha) return ''
    
    const ahora = new Date()
    const fechaObj = new Date(fecha)
    const diferenciaMs = ahora - fechaObj
    const diferenciaMin = Math.floor(diferenciaMs / 60000)
    const diferenciaHoras = Math.floor(diferenciaMs / 3600000)
    const diferenciaDias = Math.floor(diferenciaMs / 86400000)
    
    if (diferenciaMin < 1) return 'Hace unos momentos'
    if (diferenciaMin < 60) return `Hace ${diferenciaMin} min`
    if (diferenciaHoras < 24) return `Hace ${diferenciaHoras} h`
    if (diferenciaDias < 7) return `Hace ${diferenciaDias} días`
    
    return this.fecha(fecha)
  },
  
  // Formatear número con separadores
  numero: (numero, decimales = 0) => {
    if (numero === null || numero === undefined) return ''
    
    return new Intl.NumberFormat('es-MX', {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales
    }).format(numero)
  },
  
  // Formatear porcentaje
  porcentaje: (valor, decimales = 2) => {
    if (valor === null || valor === undefined) return ''
    
    return `${this.numero(valor * 100, decimales)}%`
  },
  
  // Formatear duración (noches)
  duracion: (noches) => {
    if (noches === 1) return '1 noche'
    return `${noches} noches`
  },
  
  // Formatear nombre completo
  nombreCompleto: (persona) => {
    if (!persona) return ''
    return `${persona.nombres || ''} ${persona.apellidos || ''}`.trim()
  },
  
  // Acortar texto largo
  acortarTexto: (texto, longitud = 50) => {
    if (!texto || texto.length <= longitud) return texto
    return texto.substring(0, longitud) + '...'
  },
  
  // Formatear documento
  documento: (tipo, numero) => {
    const tipos = {
      pasaporte: 'Pasaporte',
      cedula: 'Cédula',
      licencia: 'Licencia',
      dni: 'DNI',
      otro: 'Documento'
    }
    
    return `${tipos[tipo] || tipo}: ${numero}`
  },
  
  // Formatear estado
  estadoReserva: (estado) => {
    const estados = {
      pendiente: 'Pendiente',
      confirmada: 'Confirmada',
      'check-in': 'Check-in',
      'en-estadia': 'En Estadía',
      'check-out': 'Check-out',
      cancelada: 'Cancelada',
      'no-show': 'No Show',
      modificada: 'Modificada'
    }
    
    return estados[estado] || estado
  },
  
  estadoHabitacion: (estado) => {
    const estados = {
      disponible: 'Disponible',
      ocupada: 'Ocupada',
      reservada: 'Reservada',
      mantenimiento: 'Mantenimiento',
      limpieza: 'Limpieza',
      'fuera-servicio': 'Fuera de Servicio'
    }
    
    return estados[estado] || estado
  }
}