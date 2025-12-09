const express = require('express');
const router = express.Router();
const HuespedController = require('../controladores/huespedController');
const AuthMiddleware = require('../middleware/auth.middleware');

// Rutas protegidas
router.get('/',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.obtenerHuespedes
);

router.get('/buscar',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.buscarHuespedes
);

router.get('/estadisticas',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HuespedController.obtenerEstadisticas
);

router.get('/nacionalidad/:pais',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HuespedController.obtenerPorNacionalidad
);

router.get('/categoria/:categoria',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HuespedController.obtenerPorCategoria
);

router.get('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.obtenerHuesped
);

router.get('/:id/historial',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.obtenerHistorial
);

router.post('/',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.crearHuesped
);

router.put('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.actualizarHuesped
);

router.delete('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HuespedController.eliminarHuesped
);

router.post('/:id/notas',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HuespedController.agregarNota
);

router.put('/:id/categoria',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HuespedController.actualizarCategoria
);

module.exports = router;