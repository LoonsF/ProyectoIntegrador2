import * as yup from 'yup'

export const validadores = {
  // Validación de email
  email: yup
    .string()
    .email('Ingrese un email válido')
    .required('El email es obligatorio')
    .max(100, 'El email no puede exceder 100 caracteres'),
  
  // Validación de contraseña
  password: yup
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(50, 'La contraseña no puede exceder 50 caracteres')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'La contraseña debe contener al menos una mayúscula, una minúscula y un número'
    )
    .required('La contraseña es obligatoria'),
  
  // Validación de nombres
  nombres: yup
    .string()
    .required('El nombre es obligatorio')
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'El nombre no puede exceder 100 caracteres')
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'Solo se permiten letras y espacios'),
  
  // Validación de teléfono
  telefono: yup
    .string()
    .required('El teléfono es obligatorio')
    .matches(/^[+]?[0-9\s\-\(\)]{10,}$/, 'Ingrese un número de teléfono válido')
    .max(20, 'El teléfono no puede exceder 20 caracteres'),
  
  // Validación de documento
  documento: yup
    .string()
    .required('El número de documento es obligatorio')
    .max(50, 'El documento no puede exceder 50 caracteres'),
  
  // Validación de fecha
  fecha: yup
    .date()
    .required('La fecha es obligatoria')
    .max(new Date(), 'La fecha no puede ser futura'),
  
  // Validación de fecha futura
  fechaFutura: yup
    .date()
    .required('La fecha es obligatoria')
    .min(new Date(), 'La fecha debe ser futura'),
  
  // Validación de número
  numero: yup
    .number()
    .typeError('Debe ser un número')
    .required('Este campo es obligatorio')
    .positive('Debe ser un número positivo')
    .integer('Debe ser un número entero'),
  
  // Validación de número decimal
  decimal: yup
    .number()
    .typeError('Debe ser un número')
    .required('Este campo es obligatorio')
    .positive('Debe ser un número positivo'),
  
  // Validación de fecha entrada/salida
  fechasReserva: yup.object({
    fechaEntrada: yup
      .date()
      .required('La fecha de entrada es obligatoria')
      .min(new Date(), 'La fecha de entrada no puede ser pasada'),
    
    fechaSalida: yup
      .date()
      .required('La fecha de salida es obligatoria')
      .min(yup.ref('fechaEntrada'), 'La fecha de salida debe ser posterior a la de entrada')
  }),
  
  // Validación de tarjeta de crédito
  tarjetaCredito: yup
    .string()
    .required('El número de tarjeta es obligatorio')
    .matches(/^\d{16}$/, 'Ingrese 16 dígitos')
    .test('luhn', 'Número de tarjeta inválido', value => {
      if (!value) return false
      
      // Algoritmo de Luhn
      let sum = 0
      let isEven = false
      
      for (let i = value.length - 1; i >= 0; i--) {
        let digit = parseInt(value.charAt(i), 10)
        
        if (isEven) {
          digit *= 2
          if (digit > 9) {
            digit -= 9
          }
        }
        
        sum += digit
        isEven = !isEven
      }
      
      return (sum % 10) === 0
    }),
  
  // Validación de código postal
  codigoPostal: yup
    .string()
    .matches(/^\d{5}$/, 'Ingrese un código postal válido (5 dígitos)'),
  
  // Validación de URL
  url: yup
    .string()
    .url('Ingrese una URL válida'),
  
  // Validación de porcentaje
  porcentaje: yup
    .number()
    .typeError('Debe ser un número')
    .min(0, 'No puede ser menor a 0')
    .max(100, 'No puede ser mayor a 100')
}

// Esquemas predefinidos
export const esquemas = {
  login: yup.object({
    email: validadores.email,
    password: validadores.password
  }),
  
  huesped: yup.object({
    nombres: validadores.nombres,
    apellidos: validadores.nombres,
    email: validadores.email,
    telefono: validadores.telefono,
    fechaNacimiento: validadores.fecha,
    tipoDocumento: yup.string().required('El tipo de documento es obligatorio'),
    numeroDocumento: validadores.documento,
    paisOrigen: yup.string().required('El país de origen es obligatorio'),
    paisExpedicion: yup.string().required('El país de expedición es obligatorio')
  }),
  
  reserva: yup.object({
    fechaEntrada: validadores.fechaFutura,
    fechaSalida: yup
      .date()
      .required('La fecha de salida es obligatoria')
      .min(yup.ref('fechaEntrada'), 'La fecha de salida debe ser posterior a la de entrada'),
    huespedPrincipal: yup.string().required('El huésped principal es obligatorio'),
    habitaciones: yup
      .array()
      .min(1, 'Debe seleccionar al menos una habitación')
      .required('Las habitaciones son obligatorias')
  }),
  
  habitacion: yup.object({
    numero: yup
      .string()
      .required('El número de habitación es obligatorio')
      .max(10, 'El número no puede exceder 10 caracteres'),
    tipo: yup.string().required('El tipo de habitación es obligatorio'),
    categoria: yup.string().required('La categoría es obligatoria'),
    piso: yup
      .number()
      .required('El piso es obligatorio')
      .min(1, 'El piso mínimo es 1')
      .max(50, 'El piso máximo es 50'),
    capacidadMaxima: yup
      .number()
      .required('La capacidad es obligatoria')
      .min(1, 'La capacidad mínima es 1')
      .max(10, 'La capacidad máxima es 10'),
    tarifaBase: yup
      .number()
      .required('La tarifa base es obligatoria')
      .min(0, 'La tarifa no puede ser negativa')
  })
}