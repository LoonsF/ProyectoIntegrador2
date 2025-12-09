require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Usuario, Huesped, Habitacion, ConfigHotel } = require('../modelos');

async function limpiarBaseDeDatos() {
  console.log('🧹 Limpiando base de datos...');
  await Usuario.deleteMany({});
  await Huesped.deleteMany({});
  await Habitacion.deleteMany({});
  await ConfigHotel.deleteMany({});
}

async function crearUsuariosIniciales() {
  console.log('👥 Creando usuarios iniciales...');
  
  const usuarios = [
    {
      nombres: 'Super',
      apellidos: 'Administrador',
      email: 'superadmin@hotel.com',
      telefono: '+1234567890',
      password: 'Admin123!',
      rol: 'superadmin',
      departamento: 'Administración',
      activo: true
    },
    {
      nombres: 'Ana',
      apellidos: 'García',
      email: 'admin@hotel.com',
      telefono: '+1234567891',
      password: 'Admin123!',
      rol: 'administrador',
      departamento: 'Administración',
      activo: true
    },
    {
      nombres: 'Carlos',
      apellidos: 'López',
      email: 'gerente@hotel.com',
      telefono: '+1234567892',
      password: 'Gerente123!',
      rol: 'gerente',
      departamento: 'Gerencia',
      activo: true
    },
    {
      nombres: 'María',
      apellidos: 'Rodríguez',
      email: 'recepcion@hotel.com',
      telefono: '+1234567893',
      password: 'Recepcion123!',
      rol: 'recepcionista',
      departamento: 'Recepción',
      activo: true
    },
    {
      nombres: 'Laura',
      apellidos: 'Martínez',
      email: 'housekeeping@hotel.com',
      telefono: '+1234567894',
      password: 'Limpieza123!',
      rol: 'housekeeping',
      departamento: 'Housekeeping',
      activo: true
    }
  ];

  for (const usuarioData of usuarios) {
    const usuario = new Usuario(usuarioData);
    await usuario.save();
    console.log(`✅ Usuario creado: ${usuario.email}`);
  }
}

async function crearHuespedesEjemplo() {
  console.log('👤 Creando huéspedes de ejemplo...');
  
  const huespedes = [
    {
      nombres: 'Juan',
      apellidos: 'Pérez',
      email: 'juan.perez@email.com',
      telefono: '+525512345678',
      fechaNacimiento: new Date('1985-05-15'),
      genero: 'masculino',
      tipoDocumento: 'pasaporte',
      numeroDocumento: 'P12345678',
      paisOrigen: 'MX',
      paisExpedicion: 'MX',
      direccion: {
        calle: 'Av. Reforma 123',
        ciudad: 'Ciudad de México',
        estado: 'CDMX',
        codigoPostal: '06600',
        pais: 'México'
      },
      estadisticas: {
        totalEstancias: 3,
        nochesTotales: 12,
        gastoTotal: 4500,
        ultimaVisita: new Date('2024-01-15'),
        categoria: 'plata'
      }
    },
    {
      nombres: 'María',
      apellidos: 'González',
      email: 'maria.gonzalez@email.com',
      telefono: '+525512345679',
      fechaNacimiento: new Date('1990-08-22'),
      genero: 'femenino',
      tipoDocumento: 'cedula',
      numeroDocumento: 'C87654321',
      paisOrigen: 'US',
      paisExpedicion: 'US',
      direccion: {
        calle: '123 Main St',
        ciudad: 'New York',
        estado: 'NY',
        codigoPostal: '10001',
        pais: 'USA'
      },
      estadisticas: {
        totalEstancias: 5,
        nochesTotales: 25,
        gastoTotal: 12000,
        ultimaVisita: new Date('2024-02-20'),
        categoria: 'oro'
      }
    },
    {
      nombres: 'Carlos',
      apellidos: 'López',
      email: 'carlos.lopez@email.com',
      telefono: '+525512345680',
      fechaNacimiento: new Date('1978-11-30'),
      genero: 'masculino',
      tipoDocumento: 'licencia',
      numeroDocumento: 'L98765432',
      paisOrigen: 'ES',
      paisExpedicion: 'ES',
      direccion: {
        calle: 'Calle Gran Vía 456',
        ciudad: 'Madrid',
        estado: 'Madrid',
        codigoPostal: '28013',
        pais: 'España'
      },
      estadisticas: {
        totalEstancias: 10,
        nochesTotales: 45,
        gastoTotal: 25000,
        ultimaVisita: new Date('2024-03-10'),
        categoria: 'platino'
      }
    }
  ];

  for (const huespedData of huespedes) {
    const huesped = new Huesped(huespedData);
    await huesped.save();
    console.log(`✅ Huésped creado: ${huesped.nombreCompleto}`);
  }
}

async function crearHabitacionesEjemplo() {
  console.log('🏨 Creando habitaciones de ejemplo...');
  
  const tiposHabitacion = [
    {
      numero: '101',
      nombre: 'Suite Presidencial',
      tipo: 'suite-presidencial',
      categoria: 'premium',
      piso: 1,
      capacidadMaxima: 4,
      camas: [{ tipo: 'king', cantidad: 1 }, { tipo: 'individual', cantidad: 2 }],
      amenidades: ['tv-pantalla-plana', 'minibar', 'jacuzzi', 'balcon', 'vista-al-mar', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi', 'escritorio', 'sala-estar'],
      tamaño: 85,
      unidadMedida: 'm2',
      tarifaBase: 450,
      estado: 'disponible'
    },
    {
      numero: '102',
      nombre: 'Suite Ejecutiva',
      tipo: 'suite-ejecutiva',
      categoria: 'lujo',
      piso: 1,
      capacidadMaxima: 3,
      camas: [{ tipo: 'king', cantidad: 1 }, { tipo: 'individual', cantidad: 1 }],
      amenidades: ['tv-pantalla-plana', 'minibar', 'balcon', 'vista-al-mar', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi', 'escritorio'],
      tamaño: 65,
      unidadMedida: 'm2',
      tarifaBase: 350,
      estado: 'disponible'
    },
    {
      numero: '201',
      nombre: 'Doble Superior',
      tipo: 'doble-superior',
      categoria: 'superior',
      piso: 2,
      capacidadMaxima: 2,
      camas: [{ tipo: 'queen', cantidad: 1 }],
      amenidades: ['tv-pantalla-plana', 'minibar', 'balcon', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi'],
      tamaño: 40,
      unidadMedida: 'm2',
      tarifaBase: 250,
      estado: 'disponible'
    },
    {
      numero: '202',
      nombre: 'Doble Estandar',
      tipo: 'doble-estandar',
      categoria: 'estandar',
      piso: 2,
      capacidadMaxima: 2,
      camas: [{ tipo: 'doble', cantidad: 1 }],
      amenidades: ['tv-pantalla-plana', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi'],
      tamaño: 30,
      unidadMedida: 'm2',
      tarifaBase: 180,
      estado: 'disponible'
    },
    {
      numero: '301',
      nombre: 'Individual Superior',
      tipo: 'individual-superior',
      categoria: 'superior',
      piso: 3,
      capacidadMaxima: 1,
      camas: [{ tipo: 'individual', cantidad: 1 }],
      amenidades: ['tv-pantalla-plana', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi', 'escritorio'],
      tamaño: 25,
      unidadMedida: 'm2',
      tarifaBase: 150,
      estado: 'disponible'
    },
    {
      numero: '302',
      nombre: 'Habitación Familiar',
      tipo: 'familiar',
      categoria: 'estandar',
      piso: 3,
      capacidadMaxima: 4,
      camas: [{ tipo: 'queen', cantidad: 1 }, { tipo: 'individual', cantidad: 2 }],
      amenidades: ['tv-pantalla-plana', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi'],
      tamaño: 45,
      unidadMedida: 'm2',
      tarifaBase: 280,
      estado: 'disponible'
    },
    {
      numero: '401',
      nombre: 'Habitación Accesible',
      tipo: 'accesible',
      categoria: 'estandar',
      piso: 4,
      capacidadMaxima: 2,
      camas: [{ tipo: 'queen', cantidad: 1 }],
      amenidades: ['tv-pantalla-plana', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi'],
      tamaño: 35,
      unidadMedida: 'm2',
      tarifaBase: 200,
      estado: 'disponible'
    },
    {
      numero: '402',
      nombre: 'Suite Junior',
      tipo: 'suite-junior',
      categoria: 'lujo',
      piso: 4,
      capacidadMaxima: 2,
      camas: [{ tipo: 'king', cantidad: 1 }],
      amenidades: ['tv-pantalla-plana', 'minibar', 'jacuzzi', 'balcon', 'cafetera', 'plancha', 'secador', 'aire-acondicionado', 'wifi', 'escritorio'],
      tamaño: 55,
      unidadMedida: 'm2',
      tarifaBase: 320,
      estado: 'ocupada'
    }
  ];

  for (const habitacionData of tiposHabitacion) {
    const habitacion = new Habitacion(habitacionData);
    await habitacion.save();
    console.log(`✅ Habitación creada: ${habitacion.numero} - ${habitacion.nombre}`);
  }
}

async function crearConfiguracionHotel() {
  console.log('🏢 Creando configuración del hotel...');
  
  const configHotel = new ConfigHotel({
    nombre: 'Grand Luxury Hotel',
    slogan: 'Tu hogar lejos de casa',
    categoria: '5-estrellas',
    email: 'info@grandluxury.com',
    telefono: '+1 234 567 890',
    direccion: {
      calle: '123 Luxury Street',
      numero: '456',
      ciudad: 'New York',
      estado: 'NY',
      codigoPostal: '10001',
      pais: 'USA',
      coordenadas: { lat: 40.7128, lng: -74.0060 }
    },
    horarios: {
      checkIn: { horaInicio: '15:00', horaFin: '00:00' },
      checkOut: { horaInicio: '00:00', horaFin: '11:00' },
      recepcion: { abierto24Horas: true }
    },
    politicas: {
      ninos: {
        permitidos: true,
        edadMaximaGratis: 12,
        cunaGratis: true,
        camasExtra: { costoPorNoche: 50, edadMinima: 3 }
      },
      mascotas: {
        permitidas: false
      },
      fumar: {
        permitido: false,
        multa: 250
      },
      depositoGarantia: {
        requerido: true,
        monto: 100,
        devolucionHoras: 24
      },
      edadMinimaCheckIn: 18
    },
    impuestos: [
      {
        nombre: 'IVA',
        porcentaje: 16,
        aplicaA: ['hospedaje', 'alimentos', 'bebidas', 'servicios'],
        obligatorio: true,
        incluidoEnPrecio: false
      },
      {
        nombre: 'Tourist Tax',
        porcentaje: 5,
        aplicaA: ['hospedaje'],
        obligatorio: true,
        incluidoEnPrecio: false
      }
    ],
    comisiones: {
      otaPorcentaje: 15,
      agenciaPorcentaje: 10
    },
    habitaciones: {
      totalHabitaciones: 8,
      tipos: [
        {
          nombre: 'Suite Presidencial',
          codigo: 'SUITE-PRES',
          capacidadMaxima: 4,
          tarifaBase: 450,
          descripcion: 'Nuestra suite más exclusiva con jacuzzi y vista al mar'
        },
        {
          nombre: 'Suite Ejecutiva',
          codigo: 'SUITE-EXEC',
          capacidadMaxima: 3,
          tarifaBase: 350,
          descripcion: 'Suite ideal para viajeros de negocios'
        }
      ]
    },
    pagos: {
      metodosAceptados: ['efectivo', 'tarjeta-credito', 'tarjeta-debito', 'transferencia'],
      tarjetasAceptadas: ['visa', 'mastercard', 'amex'],
      monedaPrincipal: 'USD',
      propinaIncluida: false,
      propinaPorcentaje: 10
    },
    sistema: {
      zonaHoraria: 'America/New_York',
      idiomaPrincipal: 'es',
      idiomasSoportados: [
        { codigo: 'es', nombre: 'Español' },
        { codigo: 'en', nombre: 'English' },
        { codigo: 'fr', nombre: 'Français' }
      ],
      formatoFecha: 'DD/MM/YYYY',
      formatoHora: '24h',
      diasAnticipacionReserva: 365,
      estanciaMaxima: 30
    }
  });

  await configHotel.save();
  console.log('✅ Configuración del hotel creada');
}

async function main() {
  try {
    // Conectar a MongoDB
    const mongoose = require('mongoose');
    await mongoose.connect(process.env.MONGODB_URI_DEV, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('✅ Conectado a MongoDB');

    // Limpiar base de datos
    await limpiarBaseDeDatos();

    // Crear datos iniciales
    await crearUsuariosIniciales();
    await crearHuespedesEjemplo();
    await crearHabitacionesEjemplo();
    await crearConfiguracionHotel();

    console.log('\n🎉 Semilla de datos completada exitosamente!');
    console.log('\n📋 Resumen:');
    console.log('   👥 Usuarios creados: 5');
    console.log('   👤 Huéspedes creados: 3');
    console.log('   🏨 Habitaciones creadas: 8');
    console.log('   🏢 Configuración del hotel: 1');
    console.log('\n🔑 Credenciales de acceso:');
    console.log('   Super Administrador: superadmin@hotel.com / Admin123!');
    console.log('   Administrador: admin@hotel.com / Admin123!');
    console.log('   Gerente: gerente@hotel.com / Gerente123!');
    console.log('   Recepción: recepcion@hotel.com / Recepcion123!');
    console.log('\n🚀 El sistema está listo para usar!');

    process.exit(0);

  } catch (error) {
    console.error('❌ Error durante la semilla de datos:', error);
    process.exit(1);
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}

module.exports = { main };