const mongoose = require('mongoose');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/database-error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/database-combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

class Database {
  constructor() {
    this.mongoose = mongoose;
    this.isConnected = false;
    this.connection = null;
  }

  async connect() {
    try {
      const mongoURI = process.env.NODE_ENV === 'production' 
        ? process.env.MONGODB_URI
        : process.env.MONGODB_URI_DEV;

      if (!mongoURI) {
        throw new Error('MONGODB_URI no está definida en las variables de entorno');
      }

      // Configuración de Mongoose
      this.mongoose.set('strictQuery', true);
      
      // Opciones de conexión
      const options = {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4
      };

      // Conectar a MongoDB
      this.connection = await this.mongoose.connect(mongoURI, options);
      this.isConnected = true;

      logger.info('✅ Conexión a MongoDB establecida correctamente');
      logger.info(`📊 Base de datos: ${this.connection.connection.db.databaseName}`);
      logger.info(`👥 Host: ${this.connection.connection.host}:${this.connection.connection.port}`);

      // Manejar eventos de conexión
      this.mongoose.connection.on('connected', () => {
        logger.info('Mongoose conectado a MongoDB');
      });

      this.mongoose.connection.on('error', (err) => {
        logger.error(`Error de conexión a MongoDB: ${err.message}`);
      });

      this.mongoose.connection.on('disconnected', () => {
        logger.warn('Mongoose desconectado de MongoDB');
        this.isConnected = false;
      });

      // Manejar cierre de aplicación
      process.on('SIGINT', async () => {
        await this.disconnect();
        process.exit(0);
      });

    } catch (error) {
      logger.error(`❌ Error al conectar a MongoDB: ${error.message}`);
      logger.error('Stack trace:', error.stack);
      throw error;
    }
  }

  async disconnect() {
    try {
      if (this.isConnected && this.mongoose.connection.readyState === 1) {
        await this.mongoose.connection.close();
        this.isConnected = false;
        logger.info('✅ Conexión a MongoDB cerrada correctamente');
      }
    } catch (error) {
      logger.error(`❌ Error al cerrar conexión a MongoDB: ${error.message}`);
      throw error;
    }
  }

  async healthCheck() {
    try {
      if (!this.isConnected) {
        return { status: 'disconnected', message: 'No hay conexión a MongoDB' };
      }

      // Verificar estado de la conexión
      const adminDb = this.mongoose.connection.db.admin();
      const pingResult = await adminDb.ping();
      
      if (pingResult.ok === 1) {
        return { 
          status: 'healthy', 
          message: 'Conexión a MongoDB activa',
          details: {
            database: this.mongoose.connection.db.databaseName,
            host: this.mongoose.connection.host,
            port: this.mongoose.connection.port,
            readyState: this.mongoose.connection.readyState
          }
        };
      } else {
        return { status: 'unhealthy', message: 'Ping a MongoDB falló' };
      }
    } catch (error) {
      return { 
        status: 'error', 
        message: `Error en health check: ${error.message}` 
      };
    }
  }

  getConnection() {
    if (!this.isConnected) {
      throw new Error('No hay conexión a MongoDB establecida');
    }
    return this.mongoose.connection;
  }

  async clearDatabase() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('clearDatabase solo puede ser usado en entorno de pruebas');
    }

    try {
      const collections = this.mongoose.connection.collections;
      
      for (const key in collections) {
        await collections[key].deleteMany({});
      }
      
      logger.info('✅ Base de datos limpiada correctamente');
    } catch (error) {
      logger.error(`❌ Error al limpiar base de datos: ${error.message}`);
      throw error;
    }
  }

  async createIndexes() {
    try {
      // Obtener todos los modelos
      const models = this.mongoose.modelNames();
      
      for (const modelName of models) {
        const model = this.mongoose.model(modelName);
        
        // Crear índices si el modelo tiene el método createIndexes
        if (model.createIndexes) {
          await model.createIndexes();
          logger.info(`Índices creados para el modelo: ${modelName}`);
        }
      }
      
      logger.info('✅ Todos los índices creados correctamente');
    } catch (error) {
      logger.error(`❌ Error al crear índices: ${error.message}`);
      throw error;
    }
  }

  async getStats() {
    try {
      const db = this.mongoose.connection.db;
      const stats = await db.stats();
      
      return {
        database: stats.db,
        collections: stats.collections,
        objects: stats.objects,
        avgObjSize: stats.avgObjSize,
        dataSize: stats.dataSize,
        storageSize: stats.storageSize,
        indexes: stats.indexes,
        indexSize: stats.indexSize,
        fileSize: stats.fileSize
      };
    } catch (error) {
      logger.error(`❌ Error al obtener estadísticas: ${error.message}`);
      throw error;
    }
  }
}

// Crear instancia única (Singleton)
const database = new Database();

module.exports = database;