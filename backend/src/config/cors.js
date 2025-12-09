const cors = require('cors');

// Lista de dominios permitidos
const allowedOrigins = [
  'http://localhost:3000', // Desarrollo frontend
  'http://localhost:5173', // Vite dev server
  'https://hotel-frontend.com', // Producción frontend
  'https://admin.hotel.com' // Admin panel
];

// Opciones de CORS
const corsOptions = {
  origin: function (origin, callback) {
    // Permitir solicitudes sin origen (como mobile apps o curl)
    if (!origin && process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }
    
    // Verificar si el origen está en la lista de permitidos
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      // Registrar intento de acceso no autorizado
      console.warn(`Intento de acceso CORS desde origen no permitido: ${origin}`);
      callback(new Error('No permitido por CORS'));
    }
  },
  credentials: true, // Permitir cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-Access-Token',
    'X-Refresh-Token'
  ],
  exposedHeaders: [
    'X-Access-Token',
    'X-Refresh-Token',
    'Content-Range',
    'X-Total-Count'
  ],
  maxAge: 86400, // 24 horas en segundos
  preflightContinue: false,
  optionsSuccessStatus: 204
};

// Middleware de CORS para desarrollo
const corsDevOptions = {
  origin: true, // Permitir todos los orígenes en desarrollo
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: '*',
  exposedHeaders: [
    'X-Access-Token',
    'X-Refresh-Token',
    'Content-Range',
    'X-Total-Count'
  ]
};

// Función para obtener configuración de CORS según entorno
function getCorsConfig() {
  if (process.env.NODE_ENV === 'development') {
    return cors(corsDevOptions);
  }
  return cors(corsOptions);
}

// Middleware para manejar errores de CORS
function corsErrorHandler(err, req, res, next) {
  if (err) {
    return res.status(403).json({
      success: false,
      error: 'Acceso no permitido desde este origen'
    });
  }
  next();
}

module.exports = {
  cors: getCorsConfig(),
  corsErrorHandler,
  corsOptions,
  corsDevOptions
};