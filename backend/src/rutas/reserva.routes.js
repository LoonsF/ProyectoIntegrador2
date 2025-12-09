const express = require('express');
const router = express.Router();
const ReservaController = require('../controladores/reservaController');
const AuthMiddleware = require('../middleware/auth.middleware');

// Rutas públicas (solo algunas)
router.get('/disponibilidad',
  ReservaController.obtenerDisponibilidad
);

// Rutas protegidas
router.get('/',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.obtenerReservas
);

router.get('/buscar',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.buscarReservas
);

router.get('/estadisticas',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  ReservaController.obtenerEstadisticas
);

router.get('/ocupacion',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  ReservaController.obtenerOcupacionDiaria
);

router.get('/activas',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.obtenerReservasActivas
);

router.get('/proximas',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.obtenerReservasProximas
);

router.get('/dashboard-recepcion',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.obtenerDashboardRecepcion
);

router.get('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.obtenerReserva
);

router.get('/:id/factura',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.obtenerFactura
);

router.get('/:id/historial',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  ReservaController.obtenerHistorialCambios
);

router.post('/',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.crearReserva
);

router.put('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.actualizarReserva
);

router.delete('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.cancelarReserva
);

router.post('/:id/check-in',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.realizarCheckIn
);

router.post('/:id/check-out',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  ReservaController.realizarCheckOut
);

router.post('/:id/consumos',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista', 'restaurante'),
  ReservaController.agregarConsumo
);

module.exports = router;