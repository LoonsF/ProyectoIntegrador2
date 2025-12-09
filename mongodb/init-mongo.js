// Script de inicialización de MongoDB
print('🚀 Inicializando base de datos del hotel...');

// Crear base de datos
db = db.getSiblingDB('hotel_db');

// Crear colecciones iniciales
print('📁 Creando colecciones...');

// Crear índices para mejor performance
print('🔍 Creando índices...');

// Colección de usuarios
db.createCollection('usuarios');
db.usuarios.createIndex({ email: 1 }, { unique: true });
db.usuarios.createIndex({ empleadoId: 1 }, { unique: true, sparse: true });
db.usuarios.createIndex({ rol: 1 });
db.usuarios.createIndex({ activo: 1 });

// Colección de huéspedes
db.createCollection('huespeds');
db.huespeds.createIndex({ email: 1 }, { unique: true });
db.huespeds.createIndex({ numeroDocumento: 1 }, { unique: true });
db.huespeds.createIndex({ nombres: 'text', apellidos: 'text' });
db.huespeds.createIndex({ 'estadisticas.categoria': 1 });
db.huespeds.createIndex({ activo: 1 });

// Colección de habitaciones
db.createCollection('habitaciones');
db.habitaciones.createIndex({ numero: 1 }, { unique: true });
db.habitaciones.createIndex({ tipo: 1 });
db.habitaciones.createIndex({ piso: 1 });
db.habitaciones.createIndex({ estado: 1 });
db.habitaciones.createIndex({ activa: 1 });

// Colección de reservas
db.createCollection('reservas');
db.reservas.createIndex({ codigoReserva: 1 }, { unique: true });
db.reservas.createIndex({ estado: 1 });
db.reservas.createIndex({ fechaEntrada: 1 });
db.reservas.createIndex({ fechaSalida: 1 });
db.reservas.createIndex({ huespedPrincipal: 1 });
db.reservas.createIndex({ 'habitaciones.habitacion': 1 });

// Colección de consumos
db.createCollection('consumos');
db.consumos.createIndex({ codigo: 1 }, { unique: true });
db.consumos.createIndex({ reserva: 1 });
db.consumos.createIndex({ habitacion: 1 });
db.consumos.createIndex({ huesped: 1 });
db.consumos.createIndex({ tipo: 1 });
db.consumos.createIndex({ fechaConsumo: 1 });

// Colección de pagos
db.createCollection('pagos');
db.pagos.createIndex({ referencia: 1 }, { unique: true });
db.pagos.createIndex({ reserva: 1 });
db.pagos.createIndex({ huesped: 1 });
db.pagos.createIndex({ estado: 1 });
db.pagos.createIndex({ fechaCompletado: 1 });

// Colección de configuración del hotel
db.createCollection('confighotels');
db.confighotels.createIndex({ version: 1 });

print('✅ Base de datos inicializada correctamente!');