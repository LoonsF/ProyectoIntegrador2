const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const { cors, corsErrorHandler } = require('./config/cors');
const ErrorMiddleware = require('./middleware/error.middleware');
const path = require('path');

// Importar rutas
const authRoutes = require('./rutas/auth.routes');
const habitacionRoutes = require('./rutas/habitacion.routes');
const reservaRoutes = require('./rutas/reserva.routes');
const huespedRoutes = require('./rutas/huesped.routes');
const reporteRoutes = require('./rutas/reporte.routes');

class App {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 5000;
    
    this.inicializarMiddlewares();
    this.inicializarRutas();
    this.inicializarManejoErrores();
  }

  inicializarMiddlewares() {
    // Seguridad
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
    }));

    // CORS
    this.app.use(cors);
    this.app.use(corsErrorHandler);

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Logging
    if (process.env.NODE_ENV === 'development') {
      this.app.use(morgan('dev'));
    } else {
      this.app.use(morgan('combined'));
    }

    // Compresión
    this.app.use(compression());

    // Rate limiting
    this.app.use(ErrorMiddleware.limiteTasa(100, 15 * 60 * 1000)); // 100 requests por 15 minutos

    // Timeout
    this.app.use(ErrorMiddleware.timeout(30000)); // 30 segundos

    // Validar contenido
    this.app.use(ErrorMiddleware.validarContenido());

    // Sanitización
    const ValidacionMiddleware = require('./middleware/validacion.middleware');
    this.app.use(ValidacionMiddleware.sanitizar());

    // Auditoría de acceso
    const AuthMiddleware = require('./middleware/auth.middleware');
    this.app.use(AuthMiddleware.auditoriaAcceso);
  }

  inicializarRutas() {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        environment: process.env.NODE_ENV
      });
    });

    // API Routes
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/habitaciones', habitacionRoutes);
    this.app.use('/api/reservas', reservaRoutes);
    this.app.use('/api/huespedes', huespedRoutes);
    this.app.use('/api/reportes', reporteRoutes);

    // Ruta raíz
    this.app.get('/', (req, res) => {
      res.json({
        message: 'API del Sistema de Gestión Hotelera',
        version: '1.0.0',
        documentation: '/api-docs',
        status: 'operational'
      });
    });

    // Ruta no encontrada
    this.app.use(ErrorMiddleware.rutaNoEncontrada);
  }

  inicializarManejoErrores() {
    this.app.use(ErrorMiddleware.manejadorErrores);
  }

  iniciar() {
    this.app.listen(this.port, () => {
      console.log(`✅ Servidor corriendo en el puerto ${this.port}`);
      console.log(`📁 Ambiente: ${process.env.NODE_ENV}`);
      console.log(`🚀 API disponible en: http://localhost:${this.port}`);
    });
  }

  obtenerApp() {
    return this.app;
  }
}

module.exports = App;