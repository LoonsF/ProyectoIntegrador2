const winston = require('winston');

// Configurar logger para errores
const logger = winston.createLogger({
  level: 'error',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

class ErrorMiddleware {
  // Manejador de errores general
  static manejadorErrores = (err, req, res, next) => {
    // Loggear el error
    logger.error({
      message: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
      ip: req.ip,
      usuario: req.usuario ? req.usuario._id : 'anonimo',
      body: req.body,
      query: req.query,
      params: req.params
    });

    // Error de validación Joi
    if (err.name === 'ValidationError' || err.name === 'ValidatorError') {
      return res.status(400).json({
        success: false,
        error: 'Error de validación',
        detalles: err.message
      });
    }

    // Error de duplicado en MongoDB
    if (err.code === 11000) {
      const campo = Object.keys(err.keyPattern)[0];
      return res.status(409).json({
        success: false,
        error: `El valor para ${campo} ya existe`,
        detalles: `El ${campo} '${err.keyValue[campo]}' ya está registrado`
      });
    }

    // Error de JWT
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Token inválido'
      });
    }

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expirado'
      });
    }

    // Error de CastError (ObjectId inválido)
    if (err.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'ID inválido',
        detalles: `El ID '${err.value}' no es válido`
      });
    }

    // Error personalizado con código de estado
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        error: err.message,
        ...(err.detalles && { detalles: err.detalles })
      });
    }

    // Error de límite de tasa
    if (err.type === 'entity.too.large') {
      return res.status(413).json({
        success: false,
        error: 'Payload demasiado grande'
      });
    }

    // Error de sintaxis JSON
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({
        success: false,
        error: 'JSON inválido'
      });
    }

    // Error por defecto (500)
    const mensajeError = process.env.NODE_ENV === 'production' 
      ? 'Error interno del servidor'
      : err.message;

    const respuesta = {
      success: false,
      error: mensajeError
    };

    // Incluir stack trace solo en desarrollo
    if (process.env.NODE_ENV !== 'production') {
      respuesta.stack = err.stack;
      respuesta.detalles = err.detalles || err.message;
    }

    res.status(err.statusCode || 500).json(respuesta);
  };

  // Middleware para rutas no encontradas
  static rutaNoEncontrada = (req, res, next) => {
    const error = new Error(`Ruta no encontrada - ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
  };

  // Middleware para manejar errores asíncronos
  static manejarAsync = (fn) => {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  };

  // Clase de error personalizado
  static AppError = class AppError extends Error {
    constructor(message, statusCode, detalles = null) {
      super(message);
      this.statusCode = statusCode;
      this.detalles = detalles;
      this.isOperational = true;

      Error.captureStackTrace(this, this.constructor);
    }
  };

  // Errores comunes
  static errores = {
    noAutorizado: (mensaje = 'No autorizado') => 
      new ErrorMiddleware.AppError(mensaje, 401),

    prohibido: (mensaje = 'Acceso prohibido') => 
      new ErrorMiddleware.AppError(mensaje, 403),

    noEncontrado: (mensaje = 'Recurso no encontrado') => 
      new ErrorMiddleware.AppError(mensaje, 404),

    conflicto: (mensaje = 'Conflicto en la solicitud') => 
      new ErrorMiddleware.AppError(mensaje, 409),

    validacion: (mensaje = 'Error de validación', detalles = null) => 
      new ErrorMiddleware.AppError(mensaje, 400, detalles),

    servidor: (mensaje = 'Error interno del servidor') => 
      new ErrorMiddleware.AppError(mensaje, 500)
  };

  // Middleware para límite de tasa (rate limiting)
  static limiteTasa = (limite, ventanaTiempo) => {
    const intentos = new Map();

    return (req, res, next) => {
      const clave = req.ip || req.connection.remoteAddress;
      const ahora = Date.now();
      
      if (!intentos.has(clave)) {
        intentos.set(clave, []);
      }
      
      // Limpiar intentos antiguos
      const ventana = intentos.get(clave).filter(timestamp => 
        ahora - timestamp < ventanaTiempo
      );
      
      intentos.set(clave, ventana);
      
      // Verificar si se excedió el límite
      if (ventana.length >= limite) {
        const error = ErrorMiddleware.errores.prohibido(
          `Demasiadas solicitudes. Límite: ${limite} por ${ventanaTiempo / 1000} segundos`
        );
        return next(error);
      }
      
      // Registrar el intento
      ventana.push(ahora);
      next();
    };
  };

  // Middleware para timeout
  static timeout = (tiempoMs) => {
    return (req, res, next) => {
      const timeout = setTimeout(() => {
        const error = new Error('Timeout de la solicitud');
        error.statusCode = 408;
        next(error);
      }, tiempoMs);

      // Limpiar timeout cuando la solicitud se complete
      res.on('finish', () => clearTimeout(timeout));
      res.on('close', () => clearTimeout(timeout));
      
      next();
    };
  };

  // Middleware para validar contenido
  static validarContenido = (tiposPermitidos = ['application/json']) => {
    return (req, res, next) => {
      const contentType = req.headers['content-type'];
      
      if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
        if (!contentType || !tiposPermitidos.some(tipo => contentType.includes(tipo))) {
          const error = ErrorMiddleware.errores.validacion(
            `Content-Type no soportado. Tipos permitidos: ${tiposPermitidos.join(', ')}`
          );
          return next(error);
        }
      }
      
      next();
    };
  };
}

module.exports = ErrorMiddleware;