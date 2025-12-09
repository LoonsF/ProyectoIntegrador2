const express = require('express');
const router = express.Router();
const HabitacionController = require('../controladores/habitacionController');
const AuthMiddleware = require('../middleware/auth.middleware');

router.get('/disponibilidad',
  HabitacionController.verificarDisponibilidad
);

router.get('/',
  AuthMiddleware.verificarToken,
  HabitacionController.obtenerHabitaciones
);

router.get('/estadisticas',
  AuthMiddleware.verificarToken,
  HabitacionController.obtenerEstadisticas
);

router.get('/tipos',
  AuthMiddleware.verificarToken,
  HabitacionController.obtenerTiposHabitacion
);

router.get('/mapa',
  AuthMiddleware.verificarToken,
  HabitacionController.obtenerMapaHabitaciones
);

router.get('/:id',
  AuthMiddleware.verificarToken,
  HabitacionController.obtenerHabitacion
);

router.post('/',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HabitacionController.crearHabitacion
);

router.put('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista'),
  HabitacionController.actualizarHabitacion
);

router.delete('/:id',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador'),
  HabitacionController.eliminarHabitacion
);

router.put('/:id/estado',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista', 'housekeeping'),
  HabitacionController.cambiarEstado
);

router.post('/:id/notas',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente', 'recepcionista', 'housekeeping'),
  HabitacionController.agregarNota
);

router.post('/:id/mantenimiento',
  AuthMiddleware.verificarToken,
  AuthMiddleware.verificarRol('superadmin', 'administrador', 'gerente'),
  HabitacionController.programarMantenimiento
);

module.exports = router;