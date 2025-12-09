const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Usuario } = require('../modelos');
const { AppError, errores } = require('../middleware/error.middleware');
const ValidacionMiddleware = require('../middleware/validacion.middleware');

class AuthController {
  // Registrar usuario
  static registrar = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.registroUsuario),
    
    async (req, res, next) => {
      try {
        const { nombres, apellidos, email, telefono, password, rol, departamento } = req.body;

        // Verificar si el usuario ya existe
        const usuarioExistente = await Usuario.findOne({ email });
        if (usuarioExistente) {
          throw errores.conflicto('El email ya está registrado');
        }

        // Crear usuario
        const usuario = await Usuario.create({
          nombres,
          apellidos,
          email,
          telefono,
          password,
          rol,
          departamento,
          creadoPor: req.usuario?._id
        });

        // Generar token
        const token = this.generarToken(usuario._id);
        const refreshToken = this.generarRefreshToken(usuario._id);

        // Registrar sesión
        await usuario.registrarSesion(
          refreshToken,
          req.headers['user-agent'] || 'desconocido',
          req.ip,
          req.headers['user-agent']
        );

        res.status(201).json({
          success: true,
          data: {
            usuario: {
              _id: usuario._id,
              nombres: usuario.nombres,
              apellidos: usuario.apellidos,
              email: usuario.email,
              rol: usuario.rol,
              departamento: usuario.departamento,
              activo: usuario.activo
            },
            token,
            refreshToken
          },
          message: 'Usuario registrado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Login
  static login = [
    ValidacionMiddleware.validar(ValidacionMiddleware.esquemas.login),
    
    async (req, res, next) => {
      try {
        const { email, password } = req.body;

        // Buscar usuario
        const usuario = await Usuario.findOne({ email }).select('+password');
        
        if (!usuario) {
          throw errores.noAutorizado('Credenciales inválidas');
        }

        // Verificar si está activo
        if (!usuario.activo || usuario.bloqueado) {
          throw errores.prohibido('Usuario inactivo o bloqueado');
        }

        // Verificar contraseña
        const passwordValido = await usuario.compararPassword(password);
        
        if (!passwordValido) {
          // Incrementar intentos fallidos
          await usuario.incrementarIntentosLogin();
          throw errores.noAutorizado('Credenciales inválidas');
        }

        // Resetear intentos de login
        await usuario.resetearIntentosLogin();

        // Generar tokens
        const token = this.generarToken(usuario._id);
        const refreshToken = this.generarRefreshToken(usuario._id);

        // Registrar sesión
        await usuario.registrarSesion(
          refreshToken,
          req.headers['user-agent'] || 'desconocido',
          req.ip,
          req.headers['user-agent']
        );

        res.json({
          success: true,
          data: {
            usuario: {
              _id: usuario._id,
              nombres: usuario.nombres,
              apellidos: usuario.apellidos,
              email: usuario.email,
              rol: usuario.rol,
              departamento: usuario.departamento,
              activo: usuario.activo,
              ultimoLogin: usuario.ultimoLogin
            },
            token,
            refreshToken
          },
          message: 'Login exitoso'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Logout
  static logout = async (req, res, next) => {
    try {
      const refreshToken = req.headers['x-refresh-token'];
      
      if (refreshToken && req.usuario) {
        await req.usuario.cerrarSesion(refreshToken);
      }

      res.json({
        success: true,
        message: 'Logout exitoso'
      });

    } catch (error) {
      next(error);
    }
  };

  // Refresh token
  static refreshToken = async (req, res, next) => {
    try {
      const { refreshToken } = req;
      const { usuario } = req;

      // Generar nuevos tokens
      const newToken = this.generarToken(usuario._id);
      const newRefreshToken = this.generarRefreshToken(usuario._id);

      // Actualizar sesión
      await usuario.cerrarSesion(refreshToken);
      await usuario.registrarSesion(
        newRefreshToken,
        req.headers['user-agent'] || 'desconocido',
        req.ip,
        req.headers['user-agent']
      );

      res.json({
        success: true,
        data: {
          token: newToken,
          refreshToken: newRefreshToken
        },
        message: 'Tokens actualizados'
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener perfil
  static obtenerPerfil = async (req, res, next) => {
    try {
      const usuario = await Usuario.findById(req.usuario._id)
        .select('-password -historialPasswords -sesionesActivas');

      res.json({
        success: true,
        data: { usuario }
      });

    } catch (error) {
      next(error);
    }
  };

  // Actualizar perfil
  static actualizarPerfil = [
    ValidacionMiddleware.sanitizar(),
    
    async (req, res, next) => {
      try {
        const { nombres, apellidos, telefono, idiomaPreferido, tema, notificaciones } = req.body;

        const usuario = await Usuario.findById(req.usuario._id);
        
        if (nombres) usuario.nombres = nombres;
        if (apellidos) usuario.apellidos = apellidos;
        if (telefono) usuario.telefono = telefono;
        if (idiomaPreferido) usuario.idiomaPreferido = idiomaPreferido;
        if (tema) usuario.tema = tema;
        if (notificaciones) usuario.notificaciones = notificaciones;

        usuario.modificadoPor = req.usuario._id;
        await usuario.save();

        res.json({
          success: true,
          data: {
            usuario: {
              _id: usuario._id,
              nombres: usuario.nombres,
              apellidos: usuario.apellidos,
              email: usuario.email,
              telefono: usuario.telefono,
              rol: usuario.rol,
              departamento: usuario.departamento
            }
          },
          message: 'Perfil actualizado exitosamente'
        });

      } catch (error) {
        next(error);
      }
    }
  ];

  // Cambiar contraseña
  static cambiarPassword = async (req, res, next) => {
    try {
      const { passwordActual, nuevaPassword } = req.body;

      const usuario = await Usuario.findById(req.usuario._id).select('+password');

      // Verificar contraseña actual
      const passwordValido = await usuario.compararPassword(passwordActual);
      
      if (!passwordValido) {
        throw errores.noAutorizado('Contraseña actual incorrecta');
      }

      // Verificar que no sea una contraseña usada anteriormente
      const passwordUsado = await usuario.passwordUsadoAntes(nuevaPassword);
      
      if (passwordUsado) {
        throw errores.validacion('No puedes usar una contraseña anterior');
      }

      // Actualizar contraseña
      usuario.password = nuevaPassword;
      await usuario.save();

      res.json({
        success: true,
        message: 'Contraseña cambiada exitosamente'
      });

    } catch (error) {
      next(error);
    }
  };

  // Solicitar reset de contraseña
  static solicitarResetPassword = async (req, res, next) => {
    try {
      const { email } = req.body;

      const usuario = await Usuario.findOne({ email });
      
      if (!usuario) {
        // Por seguridad, no revelamos si el email existe
        return res.json({
          success: true,
          message: 'Si el email existe, se enviarán instrucciones para resetear la contraseña'
        });
      }

      // Generar token de reset
      const resetToken = jwt.sign(
        { id: usuario._id },
        process.env.JWT_SECRET + usuario.password,
        { expiresIn: '1h' }
      );

      // Guardar token
      usuario.passwordResetToken = resetToken;
      usuario.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hora
      await usuario.save();

      // En producción, aquí se enviaría un email
      console.log(`Token de reset para ${email}: ${resetToken}`);

      res.json({
        success: true,
        message: 'Instrucciones enviadas al email'
      });

    } catch (error) {
      next(error);
    }
  };

  // Resetear contraseña
  static resetPassword = async (req, res, next) => {
    try {
      const { token, nuevaPassword } = req.body;

      // Verificar token
      const decoded = jwt.verify(token, process.env.JWT_SECRET + 'temp');
      
      const usuario = await Usuario.findOne({
        _id: decoded.id,
        passwordResetToken: token,
        passwordResetExpires: { $gt: new Date() }
      });

      if (!usuario) {
        throw errores.noAutorizado('Token inválido o expirado');
      }

      // Verificar que no sea una contraseña usada anteriormente
      const passwordUsado = await usuario.passwordUsadoAntes(nuevaPassword);
      
      if (passwordUsado) {
        throw errores.validacion('No puedes usar una contraseña anterior');
      }

      // Actualizar contraseña
      usuario.password = nuevaPassword;
      usuario.passwordResetToken = undefined;
      usuario.passwordResetExpires = undefined;
      await usuario.save();

      res.json({
        success: true,
        message: 'Contraseña restablecida exitosamente'
      });

    } catch (error) {
      next(error);
    }
  };

  // Métodos auxiliares
  static generarToken = (userId) => {
    return jwt.sign(
      { id: userId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '1h' }
    );
  };

  static generarRefreshToken = (userId) => {
    return jwt.sign(
      { id: userId },
      process.env.JWT_SECRET + 'refresh',
      { expiresIn: '7d' }
    );
  };

  // Obtener todos los usuarios (solo admin)
  static obtenerUsuarios = async (req, res, next) => {
    try {
      const { pagina = 1, limite = 10, rol, departamento, activo } = req.query;

      const filtro = {};
      if (rol) filtro.rol = rol;
      if (departamento) filtro.departamento = departamento;
      if (activo !== undefined) filtro.activo = activo === 'true';

      const usuarios = await Usuario.find(filtro)
        .select('-password -historialPasswords -sesionesActivas')
        .sort({ fechaCreacion: -1 })
        .skip((pagina - 1) * limite)
        .limit(parseInt(limite));

      const total = await Usuario.countDocuments(filtro);

      res.json({
        success: true,
        data: { usuarios },
        paginacion: {
          total,
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          paginasTotales: Math.ceil(total / limite)
        }
      });

    } catch (error) {
      next(error);
    }
  };

  // Obtener usuario por ID
  static obtenerUsuario = async (req, res, next) => {
    try {
      const usuario = await Usuario.findById(req.params.id)
        .select('-password -historialPasswords -sesionesActivas');

      if (!usuario) {
        throw errores.noEncontrado('Usuario no encontrado');
      }

      res.json({
        success: true,
        data: { usuario }
      });

    } catch (error) {
      next(error);
    }
  };

  // Actualizar usuario
  static actualizarUsuario = async (req, res, next) => {
    try {
      const { nombres, apellidos, telefono, rol, departamento, activo, permisos } = req.body;

      const usuario = await Usuario.findById(req.params.id);
      
      if (!usuario) {
        throw errores.noEncontrado('Usuario no encontrado');
      }

      // Solo superadmin puede cambiar roles de otros admins
      if (rol && req.usuario.rol !== 'superadmin' && usuario.rol === 'administrador') {
        throw errores.prohibido('No tienes permisos para modificar administradores');
      }

      if (nombres) usuario.nombres = nombres;
      if (apellidos) usuario.apellidos = apellidos;
      if (telefono) usuario.telefono = telefono;
      if (rol) usuario.rol = rol;
      if (departamento) usuario.departamento = departamento;
      if (activo !== undefined) usuario.activo = activo;
      if (permisos) usuario.permisos = permisos;

      usuario.modificadoPor = req.usuario._id;
      await usuario.save();

      res.json({
        success: true,
        data: {
          usuario: {
            _id: usuario._id,
            nombres: usuario.nombres,
            apellidos: usuario.apellidos,
            email: usuario.email,
            rol: usuario.rol,
            departamento: usuario.departamento,
            activo: usuario.activo
          }
        },
        message: 'Usuario actualizado exitosamente'
      });

    } catch (error) {
      next(error);
    }
  };

  // Eliminar usuario (soft delete)
  static eliminarUsuario = async (req, res, next) => {
    try {
      const usuario = await Usuario.findById(req.params.id);
      
      if (!usuario) {
        throw errores.noEncontrado('Usuario no encontrado');
      }

      // No permitir eliminar superadmin
      if (usuario.rol === 'superadmin') {
        throw errores.prohibido('No se puede eliminar el superadmin');
      }

      // Soft delete
      usuario.activo = false;
      usuario.bloqueado = true;
      usuario.motivoBloqueo = 'Usuario eliminado';
      usuario.fechaBloqueo = new Date();
      usuario.modificadoPor = req.usuario._id;

      await usuario.save();

      res.json({
        success: true,
        message: 'Usuario eliminado exitosamente'
      });

    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuthController;    