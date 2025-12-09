const express = require('express');
const router = express.Router();
const ReporteController = require('../controladores/reporteController');
const AuthMiddleware = require('../middleware/auth.middleware');

// Rutas protegidas
router.get('/ocupacion',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  ReporteController.generarReporteOcupacion
);

router.get('/financiero',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'contabilidad'),
  ReporteController.generarReporteFinanciero
);

router.get('/huespedes',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'marketing'),
  ReporteController.generarReporteHuespedes
);

router.get('/habitaciones',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  ReporteController.generarReporteHabitaciones
);

router.get('/ventas-canal',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'marketing'),
  ReporteController.obtenerReporteVentasCanal
);

router.get('/cancelaciones',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  ReporteController.obtenerReporteCancelaciones
);

router.get('/consumos',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'restaurante'),
  ReporteController.obtenerReporteConsumos
);

module.exports = router;