require('dotenv').config();
const App = require('./app');
const database = require('./config/database');

// Manejar excepciones no capturadas
process.on('uncaughtException', (error) => {
  console.error('❌ Excepción no capturada:', error);
  process.exit(1);
});

// Manejar promesas rechazadas no manejadas
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promesa rechazada no manejada:', reason);
  console.error('Promesa:', promise);
});

// Función principal asíncrona
async function iniciarServidor() {
  try {
    console.log('🚀 Iniciando Sistema de Gestión Hotelera...');
    
    // Conectar a la base de datos
    console.log('📊 Conectando a MongoDB...');
    await database.connect();
    
    // Crear índices
    console.log('🔍 Creando índices...');
    await database.createIndexes();
    
    // Iniciar aplicación Express
    const app = new App();
    app.iniciar();
    
    // Manejar cierre limpio
    process.on('SIGTERM', async () => {
      console.log('👋 Recibida señal SIGTERM, cerrando limpiamente...');
      await database.disconnect();
      process.exit(0);
    });
    
    process.on('SIGINT', async () => {
      console.log('👋 Recibida señal SIGINT, cerrando limpiamente...');
      await database.disconnect();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

// Ejecutar servidor
if (require.main === module) {
  iniciarServidor();
}

module.exports = iniciarServidor;