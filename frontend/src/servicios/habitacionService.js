import axiosInstance from './api/axiosConfig'
import { API_ENDPOINTS } from './api/endpoints'

export const habitacionService = {
  // Obtener todas las habitaciones
  async getAll(params = {}) {
    const response = await axiosInstance.get(API_ENDPOINTS.HABITACIONES.BASE, { params })
    return response.data
  },
  
  // Obtener habitación por ID
  async getById(id) {
    const response = await axiosInstance.get(`${API_ENDPOINTS.HABITACIONES.BASE}/${id}`)
    return response.data
  },
  
  // Crear nueva habitación
  async create(data) {
    const response = await axiosInstance.post(API_ENDPOINTS.HABITACIONES.BASE, data)
    return response.data
  },
  
  // Actualizar habitación
  async update(id, data) {
    const response = await axiosInstance.put(`${API_ENDPOINTS.HABITACIONES.BASE}/${id}`, data)
    return response.data
  },
  
  // Eliminar habitación
  async delete(id) {
    const response = await axiosInstance.delete(`${API_ENDPOINTS.HABITACIONES.BASE}/${id}`)
    return response.data
  },
  
  // Verificar disponibilidad
  async verificarDisponibilidad(params) {
    const response = await axiosInstance.get(API_ENDPOINTS.HABITACIONES.DISPONIBILIDAD, { params })
    return response.data
  },
  
  // Obtener estadísticas
  async getEstadisticas() {
    const response = await axiosInstance.get(API_ENDPOINTS.HABITACIONES.ESTADISTICAS)
    return response.data
  },
  
  // Obtener tipos de habitación
  async getTipos() {
    const response = await axiosInstance.get(API_ENDPOINTS.HABITACIONES.TIPOS)
    return response.data
  },
  
  // Obtener mapa de habitaciones
  async getMapa() {
    const response = await axiosInstance.get(API_ENDPOINTS.HABITACIONES.MAPA)
    return response.data
  },
  
  // Cambiar estado de habitación
  async cambiarEstado(id, estado, motivo = '') {
    const response = await axiosInstance.put(API_ENDPOINTS.HABITACIONES.CAMBIAR_ESTADO(id), {
      estado,
      motivo
    })
    return response.data
  },
  
  // Agregar nota a habitación
  async agregarNota(id, contenido) {
    const response = await axiosInstance.post(API_ENDPOINTS.HABITACIONES.AGREGAR_NOTA(id), {
      contenido
    })
    return response.data
  },
  
  // Programar mantenimiento
  async programarMantenimiento(id, data) {
    const response = await axiosInstance.post(API_ENDPOINTS.HABITACIONES.MANTENIMIENTO(id), data)
    return response.data
  },
  
  // Obtener estados disponibles
  getEstados() {
    return [
      { value: 'disponible', label: 'Disponible', color: 'success' },
      { value: 'ocupada', label: 'Ocupada', color: 'danger' },
      { value: 'reservada', label: 'Reservada', color: 'warning' },
      { value: 'mantenimiento', label: 'Mantenimiento', color: 'secondary' },
      { value: 'limpieza', label: 'Limpieza', color: 'info' },
      { value: 'fuera-servicio', label: 'Fuera de Servicio', color: 'dark' }
    ]
  },
  
  // Obtener tipos de habitación
  getTiposHabitacion() {
    return [
      { value: 'individual-estandar', label: 'Individual Estándar' },
      { value: 'individual-superior', label: 'Individual Superior' },
      { value: 'doble-estandar', label: 'Doble Estándar' },
      { value: 'doble-superior', label: 'Doble Superior' },
      { value: 'suite-junior', label: 'Suite Junior' },
      { value: 'suite-ejecutiva', label: 'Suite Ejecutiva' },
      { value: 'suite-presidencial', label: 'Suite Presidencial' },
      { value: 'familiar', label: 'Familiar' },
      { value: 'accesible', label: 'Accesible' }
    ]
  },
  
  // Obtener categorías
  getCategorias() {
    return [
      { value: 'estandar', label: 'Estándar' },
      { value: 'superior', label: 'Superior' },
      { value: 'lujo', label: 'Lujo' },
      { value: 'premium', label: 'Premium' }
    ]
  }
}