import React, { createContext, useState, useContext, useEffect } from 'react'
import { authService } from '../servicios/authService'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const initAuth = async () => {
      const token = authService.getAccessToken()
      if (token && authService.isAuthenticated()) {
        try {
          const userData = authService.getCurrentUser()
          if (userData) {
            setUser(userData)
            setIsAuthenticated(true)
          }
        } catch (error) {
          console.error('Error al cargar usuario:', error)
          localStorage.clear()
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  const login = async (credentials) => {
    try {
      setLoading(true)
      const result = await authService.login(credentials)
      setUser(result.user)
      setIsAuthenticated(true)
      toast.success('¡Inicio de sesión exitoso!')
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al iniciar sesión')
      throw error
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    try {
      await authService.logout()
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    } finally {
      setUser(null)
      setIsAuthenticated(false)
      toast.success('Sesión cerrada exitosamente')
    }
  }

  const updateProfile = async (data) => {
    try {
      const result = await authService.updateProfile(data)
      setUser(result.user)
      toast.success('Perfil actualizado correctamente')
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al actualizar perfil')
      throw error
    }
  }

  const changePassword = async (data) => {
    try {
      await authService.changePassword(data)
      toast.success('Contraseña actualizada correctamente')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al cambiar contraseña')
      throw error
    }
  }

  const hasRole = (roles) => {
    if (!user) return false
    return authService.hasRole(roles)
  }

  const hasPermission = (modulo, accion) => {
    if (!user) return false
    return authService.hasPermission(modulo, accion)
  }

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    logout,
    updateProfile,
    changePassword,
    hasRole,
    hasPermission
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}