import axiosInstance from './api/axiosConfig'
import { API_ENDPOINTS } from './api/endpoints'

export const huespedService = {
  // Obtener todos los huéspedes
  async getAll(params = {}) {
    const response = await axiosInstance.get(API_ENDPOINTS.HUESPEDES.BASE, { params })
    return response.data
  },
  
  // Obtener huésped por ID
  async getById(id) {
    const response = await axiosInstance.get(`${API_ENDPOINTS.HUESPEDES.BASE}/${id}`)
    return response.data
  },
  
  // Crear nuevo huésped
  async create(data) {
    const response = await axiosInstance.post(API_ENDPOINTS.HUESPEDES.BASE, data)
    return response.data
  },
  
  // Actualizar huésped
  async update(id, data) {
    const response = await axiosInstance.put(`${API_ENDPOINTS.HUESPEDES.BASE}/${id}`, data)
    return response.data
  },
  
  // Eliminar huésped
  async delete(id) {
    const response = await axiosInstance.delete(`${API_ENDPOINTS.HUESPEDES.BASE}/${id}`)
    return response.data
  },
  
  // Buscar huéspedes
  async buscar(criterios) {
    const response = await axiosInstance.get(API_ENDPOINTS.HUESPEDES.BUSCAR, { params: criterios })
    return response.data
  },
  
  // Obtener estadísticas
  async getEstadisticas() {
    const response = await axiosInstance.get(API_ENDPOINTS.HUESPEDES.ESTADISTICAS)
    return response.data
  },
  
  // Obtener huéspedes por nacionalidad
  async getPorNacionalidad(pais) {
    const response = await axiosInstance.get(API_ENDPOINTS.HUESPEDES.NACIONALIDAD(pais))
    return response.data
  },
  
  // Obtener huéspedes por categoría
  async getPorCategoria(categoria) {
    const response = await axiosInstance.get(API_ENDPOINTS.HUESPEDES.CATEGORIA(categoria))
    return response.data
  },
  
  // Obtener historial de huésped
  async getHistorial(id) {
    const response = await axiosInstance.get(API_ENDPOINTS.HUESPEDES.HISTORIAL(id))
    return response.data
  },
  
  // Agregar nota a huésped
  async agregarNota(id, contenido) {
    const response = await axiosInstance.post(API_ENDPOINTS.HUESPEDES.AGREGAR_NOTA(id), {
      contenido
    })
    return response.data
  },
  
  // Actualizar categoría de huésped
  async actualizarCategoria(id, categoria) {
    const response = await axiosInstance.put(API_ENDPOINTS.HUESPEDES.ACTUALIZAR_CATEGORIA(id), {
      categoria
    })
    return response.data
  },
  
  // Obtener tipos de documento
  getTiposDocumento() {
    return [
      { value: 'pasaporte', label: 'Pasaporte' },
      { value: 'cedula', label: 'Cédula' },
      { value: 'licencia', label: 'Licencia' },
      { value: 'dni', label: 'DNI' },
      { value: 'otro', label: 'Otro' }
    ]
  },
  
  // Obtener géneros
  getGeneros() {
    return [
      { value: 'masculino', label: 'Masculino' },
      { value: 'femenino', label: 'Femenino' },
      { value: 'otro', label: 'Otro' },
      { value: 'prefiero-no-decir', label: 'Prefiero no decir' }
    ]
  },
  
  // Obtener categorías de huésped
  getCategorias() {
    return [
      { value: 'bronce', label: 'Bronce', color: 'orange' },
      { value: 'plata', label: 'Plata', color: 'gray' },
      { value: 'oro', label: 'Oro', color: 'yellow' },
      { value: 'platino', label: 'Platino', color: 'blue' },
      { value: 'diamante', label: 'Diamante', color: 'purple' }
    ]
  },
  
  // Obtener preferencias de vista
  getVistasPreferidas() {
    return [
      { value: 'mar', label: 'Mar' },
      { value: 'montaña', label: 'Montaña' },
      { value: 'ciudad', label: 'Ciudad' },
      { value: 'jardin', label: 'Jardín' },
      { value: 'piscina', label: 'Piscina' }
    ]
  }
}