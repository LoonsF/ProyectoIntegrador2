import axiosInstance from './api/axiosConfig'
import { API_ENDPOINTS } from './api/endpoints'

export const reservaService = {
  // Obtener todas las reservas
  async getAll(params = {}) {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.BASE, { params })
    return response.data
  },
  
  // Obtener reserva por ID
  async getById(id) {
    const response = await axiosInstance.get(`${API_ENDPOINTS.RESERVAS.BASE}/${id}`)
    return response.data
  },
  
  // Crear nueva reserva
  async create(data) {
    const response = await axiosInstance.post(API_ENDPOINTS.RESERVAS.BASE, data)
    return response.data
  },
  
  // Actualizar reserva
  async update(id, data) {
    const response = await axiosInstance.put(`${API_ENDPOINTS.RESERVAS.BASE}/${id}`, data)
    return response.data
  },
  
  // Cancelar reserva
  async cancel(id, motivo) {
    const response = await axiosInstance.delete(`${API_ENDPOINTS.RESERVAS.BASE}/${id}`, {
      data: { motivo }
    })
    return response.data
  },
  
  // Realizar check-in
  async checkIn(id, datos) {
    const response = await axiosInstance.post(API_ENDPOINTS.RESERVAS.CHECKIN(id), datos)
    return response.data
  },
  
  // Realizar check-out
  async checkOut(id, datos) {
    const response = await axiosInstance.post(API_ENDPOINTS.RESERVAS.CHECKOUT(id), datos)
    return response.data
  },
  
  // Obtener disponibilidad
  async getDisponibilidad(params) {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.DISPONIBILIDAD, { params })
    return response.data
  },
  
  // Obtener reservas activas
  async getActivas() {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.ACTIVAS)
    return response.data
  },
  
  // Obtener reservas próximas
  async getProximas() {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.PROXIMAS)
    return response.data
  },
  
  // Buscar reservas
  async buscar(criterios) {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.BUSCAR, { params: criterios })
    return response.data
  },
  
  // Obtener estadísticas
  async getEstadisticas(params) {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.ESTADISTICAS, { params })
    return response.data
  },
  
  // Obtener ocupación diaria
  async getOcupacion(params) {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.OCUPACION, { params })
    return response.data
  },
  
  // Obtener dashboard recepción
  async getDashboardRecepcion() {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.DASHBOARD)
    return response.data
  },
  
  // Agregar consumo a reserva
  async agregarConsumo(reservaId, consumoData) {
    const response = await axiosInstance.post(API_ENDPOINTS.RESERVAS.CONSUMOS(reservaId), consumoData)
    return response.data
  },
  
  // Obtener factura
  async getFactura(id) {
    const response = await axiosInstance.get(API_ENDPOINTS.RESERVAS.FACTURA(id))
    return response.data
  }
}