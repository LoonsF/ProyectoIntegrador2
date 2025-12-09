const Joi = require('joi');
const { Types } = require('mongoose');

class ValidacionMiddleware {
  // Validar ObjectId de MongoDB
  static validarObjectId = (paramName) => {
    return (req, res, next) => {
      const id = req.params[paramName] || req.body[paramName];
      
      if (!id) {
        return res.status(400).json({
          success: false,
          error: `${paramName} es requerido`
        });
      }
      
      if (!Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          error: `${paramName} no es un ID válido`
        });
      }
      
      next();
    };
  };

  // Esquemas de validación Joi
  static esquemas = {
    // Autenticación
    login: Joi.object({
      email: Joi.string().email().required().messages({
        'string.email': 'Por favor ingresa un email válido',
        'any.required': 'El email es requerido'
      }),
      password: Joi.string().min(6).required().messages({
        'string.min': 'La contraseña debe tener al menos 6 caracteres',
        'any.required': 'La contraseña es requerida'
      })
    }),

    registroUsuario: Joi.object({
      nombres: Joi.string().min(2).max(100).required(),
      apellidos: Joi.string().min(2).max(100).required(),
      email: Joi.string().email().required(),
      telefono: Joi.string().pattern(/^[+]?[0-9\s\-\(\)]{10,}$/).required(),
      password: Joi.string().min(8).required(),
      rol: Joi.string().valid(
        'administrador', 'gerente', 'recepcionista', 'housekeeping', 
        'mantenimiento', 'restaurante', 'seguridad', 'contabilidad', 'marketing'
      ).required(),
      departamento: Joi.string().required()
    }),

    // Huéspedes
    huesped: Joi.object({
      nombres: Joi.string().min(2).max(100).required(),
      apellidos: Joi.string().min(2).max(100).required(),
      email: Joi.string().email().required(),
      telefono: Joi.string().pattern(/^[+]?[0-9\s\-\(\)]{10,}$/).required(),
      fechaNacimiento: Joi.date().max('now').required(),
      genero: Joi.string().valid('masculino', 'femenino', 'otro', 'prefiero-no-decir').required(),
      tipoDocumento: Joi.string().valid('pasaporte', 'cedula', 'licencia', 'dni', 'otro').required(),
      numeroDocumento: Joi.string().required(),
      paisOrigen: Joi.string().length(2).required(),
      direccion: Joi.object({
        calle: Joi.string(),
        ciudad: Joi.string(),
        estado: Joi.string(),
        codigoPostal: Joi.string(),
        pais: Joi.string()
      }).optional()
    }),

    // Habitaciones
    habitacion: Joi.object({
      numero: Joi.string().required(),
      nombre: Joi.string().optional(),
      tipo: Joi.string().valid(
        'individual-estandar',
        'individual-superior',
        'doble-estandar',
        'doble-superior',
        'suite-junior',
        'suite-ejecutiva',
        'suite-presidencial',
        'familiar',
        'accesible'
      ).required(),
      categoria: Joi.string().valid('estandar', 'superior', 'lujo', 'premium').required(),
      piso: Joi.number().integer().min(1).max(50).required(),
      capacidadMaxima: Joi.number().integer().min(1).max(10).required(),
      tarifaBase: Joi.number().positive().required(),
      estado: Joi.string().valid(
        'disponible',
        'ocupada',
        'reservada',
        'mantenimiento',
        'limpieza',
        'fuera-servicio',
        'bloqueada'
      ).default('disponible')
    }),

    // Reservas
    reserva: Joi.object({
      fechaEntrada: Joi.date().greater('now').required(),
      fechaSalida: Joi.date().greater(Joi.ref('fechaEntrada')).required(),
      huespedPrincipal: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
      habitaciones: Joi.array().items(
        Joi.object({
          habitacion: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
          serviciosIncluidos: Joi.array().items(Joi.string()).optional()
        })
      ).min(1).required(),
      totalPersonas: Joi.number().integer().min(1).required(),
      totalAdultos: Joi.number().integer().min(1).required(),
      totalNinos: Joi.number().integer().min(0).default(0),
      origen: Joi.string().valid('web', 'telefono', 'agencia', 'walk-in', 'corporativo', 'ota').required(),
      canal: Joi.string().valid('directo', 'booking', 'expedia', 'airbnb', 'agencia-viajes').required()
    }),

    // Pagos
    pago: Joi.object({
      reserva: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
      tipo: Joi.string().valid(
        'anticipo',
        'pago-parcial',
        'pago-total',
        'deposito-garantia',
        'consumo',
        'multa',
        'reembolso'
      ).required(),
      metodo: Joi.string().valid(
        'efectivo',
        'tarjeta-credito',
        'tarjeta-debito',
        'transferencia',
        'paypal',
        'cheque',
        'puntos',
        'cortesia',
        'otros'
      ).required(),
      monto: Joi.number().positive().required(),
      moneda: Joi.string().length(3).default('USD')
    }),

    // Consumos
    consumo: Joi.object({
      reserva: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
      habitacion: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
      tipo: Joi.string().valid(
        'restaurante',
        'room-service',
        'minibar',
        'lavanderia',
        'spa',
        'gimnasio',
        'estacionamiento',
        'telefono',
        'internet',
        'otros'
      ).required(),
      descripcion: Joi.string().required(),
      items: Joi.array().items(
        Joi.object({
          nombre: Joi.string().required(),
          cantidad: Joi.number().integer().min(1).required(),
          precioUnitario: Joi.number().positive().required()
        })
      ).min(1).required()
    }),

    // Fechas
    rangoFechas: Joi.object({
      fechaInicio: Joi.date().required(),
      fechaFin: Joi.date().greater(Joi.ref('fechaInicio')).required()
    }),

    // Paginación
    paginacion: Joi.object({
      pagina: Joi.number().integer().min(1).default(1),
      limite: Joi.number().integer().min(1).max(100).default(10),
      ordenarPor: Joi.string(),
      orden: Joi.string().valid('asc', 'desc').default('desc')
    })
  };

  // Middleware genérico de validación
  static validar = (schema, property = 'body') => {
    return (req, res, next) => {
      const { error, value } = schema.validate(req[property], {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        const errores = error.details.map(detail => ({
          campo: detail.path.join('.'),
          mensaje: detail.message
        }));

        return res.status(400).json({
          success: false,
          error: 'Error de validación',
          detalles: errores
        });
      }

      // Reemplazar los datos validados
      req[property] = value;
      next();
    };
  };

  // Validar parámetros de consulta
  static validarQuery = (schema) => {
    return ValidacionMiddleware.validar(schema, 'query');
  };

  // Validar parámetros de ruta
  static validarParams = (schema) => {
    return ValidacionMiddleware.validar(schema, 'params');
  };

  // Sanitizar datos para prevenir XSS
  static sanitizar = () => {
    return (req, res, next) => {
      const sanitize = (obj) => {
        if (typeof obj !== 'object' || obj === null) {
          return obj;
        }

        for (const key in obj) {
          if (typeof obj[key] === 'string') {
            // Eliminar etiquetas HTML peligrosas
            obj[key] = obj[key]
              .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
              .replace(/<[^>]*>/g, '')
              .trim();
          } else if (typeof obj[key] === 'object') {
            sanitize(obj[key]);
          }
        }
      };

      ['body', 'query', 'params'].forEach(prop => {
        if (req[prop]) {
          sanitize(req[prop]);
        }
      });

      next();
    };
  };

  // Validar archivos subidos
  static validarArchivo = (opciones = {}) => {
    const {
      maxSize = 5 * 1024 * 1024, // 5MB por defecto
      tiposPermitidos = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
      campo = 'archivo'
    } = opciones;

    return (req, res, next) => {
      if (!req.file && !req.files) {
        return next();
      }

      const archivos = req.file ? [req.file] : req.files[campo] || [];

      for (const archivo of archivos) {
        // Validar tamaño
        if (archivo.size > maxSize) {
          return res.status(400).json({
            success: false,
            error: `El archivo ${archivo.originalname} excede el tamaño máximo de ${maxSize / (1024 * 1024)}MB`
          });
        }

        // Validar tipo MIME
        if (!tiposPermitidos.includes(archivo.mimetype)) {
          return res.status(400).json({
            success: false,
            error: `Tipo de archivo no permitido: ${archivo.mimetype}. Tipos permitidos: ${tiposPermitidos.join(', ')}`
          });
        }

        // Validar extensión del archivo
        const extensionesPermitidas = tiposPermitidos.map(tipo => {
          const match = tipo.match(/image\/(\w+)/);
          return match ? match[1] : tipo.split('/')[1];
        });

        const extension = archivo.originalname.split('.').pop().toLowerCase();
        
        if (!extensionesPermitidas.some(ext => extension.includes(ext))) {
          return res.status(400).json({
            success: false,
            error: `Extensión de archivo no permitida: ${extension}. Extensiones permitidas: ${extensionesPermitidas.join(', ')}`
          });
        }
      }

      next();
    };
  };
}

module.exports = ValidacionMiddleware;