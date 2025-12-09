export const CONSTANTES = {
  // Roles del sistema
  ROLES: {
    SUPERADMIN: 'superadmin',
    ADMINISTRADOR: 'administrador',
    GERENTE: 'gerente',
    RECEPCIONISTA: 'recepcionista',
    HOUSEKEEPING: 'housekeeping',
    MANTENIMIENTO: 'mantenimiento',
    RESTAURANTE: 'restaurante',
    SEGURIDAD: 'seguridad',
    CONTABILIDAD: 'contabilidad',
    MARKETING: 'marketing'
  },
  
  // Estados de reserva
  ESTADOS_RESERVA: {
    PENDIENTE: 'pendiente',
    CONFIRMADA: 'confirmada',
    CHECKIN: 'check-in',
    EN_ESTADIA: 'en-estadia',
    CHECKOUT: 'check-out',
    CANCELADA: 'cancelada',
    NO_SHOW: 'no-show',
    MODIFICADA: 'modificada'
  },
  
  // Estados de habitación
  ESTADOS_HABITACION: {
    DISPONIBLE: 'disponible',
    OCUPADA: 'ocupada',
    RESERVADA: 'reservada',
    MANTENIMIENTO: 'mantenimiento',
    LIMPIEZA: 'limpieza',
    FUERA_SERVICIO: 'fuera-servicio',
    BLOQUEADA: 'bloqueada'
  },
  
  // Tipos de habitación
  TIPOS_HABITACION: {
    INDIVIDUAL_ESTANDAR: 'individual-estandar',
    INDIVIDUAL_SUPERIOR: 'individual-superior',
    DOBLE_ESTANDAR: 'doble-estandar',
    DOBLE_SUPERIOR: 'doble-superior',
    SUITE_JUNIOR: 'suite-junior',
    SUITE_EJECUTIVA: 'suite-ejecutiva',
    SUITE_PRESIDENCIAL: 'suite-presidencial',
    FAMILIAR: 'familiar',
    ACCESIBLE: 'accesible'
  },
  
  // Categorías de huésped
  CATEGORIAS_HUESPED: {
    BRONCE: 'bronce',
    PLATA: 'plata',
    ORO: 'oro',
    PLATINO: 'platino',
    DIAMANTE: 'diamante'
  },
  
  // Métodos de pago
  METODOS_PAGO: {
    EFECTIVO: 'efectivo',
    TARJETA_CREDITO: 'tarjeta-credito',
    TARJETA_DEBITO: 'tarjeta-debito',
    TRANSFERENCIA: 'transferencia',
    PAYPAL: 'paypal',
    CHEQUE: 'cheque'
  },
  
  // Canales de reserva
  CANALES_RESERVA: {
    DIRECTO: 'directo',
    BOOKING: 'booking',
    EXPEDIA: 'expedia',
    AIRBNB: 'airbnb',
    AGENCIA_VIAJES: 'agencia-viajes'
  },
  
  // Orígenes de reserva
  ORIGENES_RESERVA: {
    WEB: 'web',
    TELEFONO: 'telefono',
    AGENCIA: 'agencia',
    WALKIN: 'walk-in',
    CORPORATIVO: 'corporativo',
    OTA: 'ota'
  },
  
  // Colores para estados
  COLORES_ESTADO: {
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6',
    primary: '#1e40af',
    secondary: '#6b7280',
    dark: '#1f2937'
  },
  
  // Configuración de paginación
  PAGINACION: {
    ITEMS_POR_PAGINA: 10,
    ITEMS_POR_PAGINA_OPCIONES: [10, 25, 50, 100]
  },
  
  // Configuración de tiempo
  TIEMPO: {
    SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutos
    REFRESH_TOKEN_INTERVAL: 5 * 60 * 1000, // 5 minutos
    TOAST_DURATION: 4000
  },
  
  // LocalStorage keys
  STORAGE_KEYS: {
    ACCESS_TOKEN: 'accessToken',
    REFRESH_TOKEN: 'refreshToken',
    USER: 'user',
    THEME: 'theme',
    LANGUAGE: 'language'
  },
  
  // Formatos de fecha
  FORMATOS_FECHA: {
    DISPLAY: 'DD/MM/YYYY',
    DISPLAY_HORA: 'DD/MM/YYYY HH:mm',
    API: 'YYYY-MM-DD',
    API_HORA: 'YYYY-MM-DDTHH:mm:ssZ'
  },
  
  // Monedas
  MONEDAS: {
    USD: { simbolo: '$', nombre: 'Dólar Americano' },
    MXN: { simbolo: '$', nombre: 'Peso Mexicano' },
    EUR: { simbolo: '€', nombre: 'Euro' }
  }
}