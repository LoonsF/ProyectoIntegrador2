const jwt = require('jsonwebtoken');
const { Usuario } = require('../modelos');

class AuthMiddleware {
  // Verificar token JWT
  static verificarToken = async (req, res, next) => {
    try {
      // Obtener token del header
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          error: 'Acceso denegado. No se proporcionó token.'
        });
      }

      const token = authHeader.split(' ')[1];
      
      // Verificar token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Buscar usuario
      const usuario = await Usuario.findById(decoded.id).select('-password');
      
      if (!usuario) {
        return res.status(401).json({
          success: false,
          error: 'Usuario no encontrado.'
        });
      }

      // Verificar si el usuario está activo
      if (!usuario.activo || usuario.bloqueado) {
        return res.status(401).json({
          success: false,
          error: 'Usuario inactivo o bloqueado.'
        });
      }

      // Adjuntar usuario a la request
      req.usuario = usuario;
      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Token inválido.'
        });
      }
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expirado.'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Error al verificar token.'
      });
    }
  };

  // Verificar roles
  static verificarRol = (...roles) => {
    return (req, res, next) => {
      if (!req.usuario) {
        return res.status(401).json({
          success: false,
          error: 'Usuario no autenticado.'
        });
      }

      if (!roles.includes(req.usuario.rol)) {
        return res.status(403).json({
          success: false,
          error: `Acceso denegado. Se requieren los roles: ${roles.join(', ')}`
        });
      }

      next();
    };
  };

  // Verificar permisos específicos
  static verificarPermiso = (modulo, accion) => {
    return async (req, res, next) => {
      try {
        if (!req.usuario) {
          return res.status(401).json({
            success: false,
            error: 'Usuario no autenticado.'
          });
        }

        // Superadmin tiene todos los permisos
        if (req.usuario.rol === 'superadmin') {
          return next();
        }

        // Buscar permisos del usuario
        const usuarioConPermisos = await Usuario.findById(req.usuario._id);
        
        const tienePermiso = usuarioConPermisos.permisos.some(permiso => 
          permiso.modulo === modulo && permiso.acciones.includes(accion)
        );

        if (!tienePermiso) {
          return res.status(403).json({
            success: false,
            error: `Acceso denegado. Se requiere permiso para ${accion} en ${modulo}`
          });
        }

        next();
      } catch (error) {
        return res.status(500).json({
          success: false,
          error: 'Error al verificar permisos.'
        });
      }
    };
  };

  // Middleware para refresh token
  static verificarRefreshToken = async (req, res, next) => {
    try {
      const refreshToken = req.headers['x-refresh-token'];
      
      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          error: 'Refresh token no proporcionado.'
        });
      }

      const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
      
      const usuario = await Usuario.findById(decoded.id);
      
      if (!usuario) {
        return res.status(401).json({
          success: false,
          error: 'Usuario no encontrado.'
        });
      }

      // Verificar si el refresh token está en las sesiones activas
      const sesionActiva = usuario.sesionesActivas.find(
        sesion => sesion.token === refreshToken
      );

      if (!sesionActiva) {
        return res.status(401).json({
          success: false,
          error: 'Refresh token inválido o expirado.'
        });
      }

      req.usuario = usuario;
      req.refreshToken = refreshToken;
      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Refresh token inválido.'
        });
      }
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Refresh token expirado.'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Error al verificar refresh token.'
      });
    }
  };

  // Middleware para limitar acceso por IP
  static limitarPorIP = (ipsPermitidas = []) => {
    return (req, res, next) => {
      const clientIP = req.ip || req.connection.remoteAddress;
      
      if (ipsPermitidas.length > 0 && !ipsPermitidas.includes(clientIP)) {
        return res.status(403).json({
          success: false,
          error: 'Acceso denegado desde esta IP.'
        });
      }
      
      next();
    };
  };

  // Middleware para verificar si el password ha expirado
  static verificarPasswordExpirado = async (req, res, next) => {
    try {
      if (!req.usuario) {
        return next();
      }

      const usuario = await Usuario.findById(req.usuario._id);
      
      if (usuario.passwordExpirado()) {
        return res.status(403).json({
          success: false,
          error: 'Tu contraseña ha expirado. Por favor cambiala.',
          code: 'PASSWORD_EXPIRED'
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Error al verificar contraseña.'
      });
    }
  };

  // Middleware para auditoría de acceso
  static auditoriaAcceso = async (req, res, next) => {
    const startTime = Date.now();
    
    // Capturar la respuesta original
    const originalSend = res.send;
    
    res.send = function(data) {
      // Calcular tiempo de respuesta
      const responseTime = Date.now() - startTime;
      
      // Registrar acceso (en producción esto iría a una base de datos)
      console.log({
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        responseTime: `${responseTime}ms`,
        usuario: req.usuario ? req.usuario._id : 'anonimo',
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      // Llamar al send original
      originalSend.call(this, data);
    };
    
    next();
  };
}

module.exports = AuthMiddleware;