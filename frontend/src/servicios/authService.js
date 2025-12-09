import axiosInstance from './api/axiosConfig'
import { API_ENDPOINTS } from './api/endpoints'

export const authService = {
  async login(credentials) {
    const response = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGIN, credentials)
    
    if (response.data.accessToken) {
      localStorage.setItem('accessToken', response.data.accessToken)
      localStorage.setItem('refreshToken', response.data.refreshToken)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    
    return response.data
  },
  
  async logout() {
    try {
      await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT)
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    } finally {
      localStorage.clear()
    }
  },
  
  async getProfile() {
    const response = await axiosInstance.get(API_ENDPOINTS.AUTH.PROFILE)
    return response.data
  },
  
  async updateProfile(data) {
    const response = await axiosInstance.put(API_ENDPOINTS.AUTH.PROFILE, data)
    if (response.data.user) {
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },
  
  async changePassword(data) {
    const response = await axiosInstance.put(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, data)
    return response.data
  },
  
  async register(data) {
    const response = await axiosInstance.post(API_ENDPOINTS.AUTH.REGISTER, data)
    return response.data
  },
  
  getCurrentUser() {
    const userStr = localStorage.getItem('user')
    return userStr ? JSON.parse(userStr) : null
  },
  
  getAccessToken() {
    return localStorage.getItem('accessToken')
  },
  
  isAuthenticated() {
    return !!this.getAccessToken()
  },
  
  hasRole(roles) {
    const user = this.getCurrentUser()
    if (!user) return false
    
    return roles.includes(user.rol)
  },
  
  hasPermission(modulo, accion) {
    const user = this.getCurrentUser()
    if (!user || !user.permisos) return false
    
    const permiso = user.permisos.find(p => p.modulo === modulo)
    return permiso && permiso.acciones.includes(accion)
  }
}