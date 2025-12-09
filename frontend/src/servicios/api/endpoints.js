export const API_ENDPOINTS = {
  // Autenticación
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REGISTER: '/auth/registro',
    PROFILE: '/auth/perfil',
    CHANGE_PASSWORD: '/auth/cambiar-password',
    REFRESH_TOKEN: '/auth/refresh-token'
  },
  
  // Habitaciones
  HABITACIONES: {
    BASE: '/habitaciones',
    DISPONIBILIDAD: '/habitaciones/disponibilidad',
    ESTADISTICAS: '/habitaciones/estadisticas',
    TIPOS: '/habitaciones/tipos',
    MAPA: '/habitaciones/mapa',
    CAMBIAR_ESTADO: (id) => `/habitaciones/${id}/estado`,
    AGREGAR_NOTA: (id) => `/habitaciones/${id}/notas`
  },
  
  // Reservas
  RESERVAS: {
    BASE: '/reservas',
    DISPONIBILIDAD: '/reservas/disponibilidad',
    ACTIVAS: '/reservas/activas',
    PROXIMAS: '/reservas/proximas',
    BUSCAR: '/reservas/buscar',
    ESTADISTICAS: '/reservas/estadisticas',
    OCUPACION: '/reservas/ocupacion',
    DASHBOARD: '/reservas/dashboard-recepcion',
    CHECKIN: (id) => `/reservas/${id}/check-in`,
    CHECKOUT: (id) => `/reservas/${id}/check-out`,
    FACTURA: (id) => `/reservas/${id}/factura`,
    CONSUMOS: (id) => `/reservas/${id}/consumos`
  },
  
  // Huéspedes
  HUESPEDES: {
    BASE: '/huespedes',
    BUSCAR: '/huespedes/buscar',
    ESTADISTICAS: '/huespedes/estadisticas',
    HISTORIAL: (id) => `/huespedes/${id}/historial`,
    NACIONALIDAD: (pais) => `/huespedes/nacionalidad/${pais}`,
    CATEGORIA: (categoria) => `/huespedes/categoria/${categoria}`,
    AGREGAR_NOTA: (id) => `/huespedes/${id}/notas`,
    ACTUALIZAR_CATEGORIA: (id) => `/huespedes/${id}/categoria`
  },
  
  // Reportes
  REPORTES: {
    OCUPACION: '/reportes/ocupacion',
    FINANCIERO: '/reportes/financiero',
    HUESPEDES: '/reportes/huespedes',
    HABITACIONES: '/reportes/habitaciones',
    VENTAS_CANAL: '/reportes/ventas-canal',
    CANCELACIONES: '/reportes/cancelaciones',
    CONSUMOS: '/reportes/consumos'
  },
  
  // Usuarios
  USUARIOS: {
    BASE: '/auth/usuarios',
    SINGLE: (id) => `/auth/usuarios/${id}`
  }
}