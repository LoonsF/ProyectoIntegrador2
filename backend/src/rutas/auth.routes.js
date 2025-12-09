const express = require('express');
const router = express.Router();
const AuthController = require('../controladores/authController');
const AuthMiddleware = require('../middleware/auth.middleware');

// Rutas públicas
router.post('/registro', 
  AuthMiddleware.verificarRol('superadmin', 'administrador'),
  AuthController.registrar
);

router.post('/login', AuthController.login);
router.post('/logout', AuthMiddleware.verificarToken, AuthController.logout);
router.post('/refresh-token', AuthMiddleware.verificarRefreshToken, AuthController.refreshToken);
router.post('/solicitar-reset-password', AuthController.solicitarResetPassword);
router.post('/reset-password', AuthController.resetPassword);

// Rutas protegidas
router.get('/perfil', 
  AuthMiddleware.verificarToken,
  AuthController.obtenerPerfil
);

router.put('/perfil',
  AuthMiddleware.verificarToken,
  AuthController.actualizarPerfil
);

router.put('/cambiar-password',
  AuthMiddleware.verificarToken,
  AuthController.cambiarPassword
);

// Rutas de administración (solo admin)
router.get('/usuarios',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador'),
  AuthController.obtenerUsuarios
);

router.get('/usuarios/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador'),
  AuthController.obtenerUsuario
);

router.put('/usuarios/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador'),
  AuthController.actualizarUsuario
);

router.delete('/usuarios/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador'),
  AuthController.eliminarUsuario
);

module.exports = router;