import React, { createContext, useState, useContext, useEffect } from 'react'
import { habitacionService } from '../servicios/habitacionService'
import { reservaService } from '../servicios/reservaService'
import { huespedService } from '../servicios/huespedService'
import { reporteService } from '../servicios/reporteService'
import toast from 'react-hot-toast'

const HotelContext = createContext()

export const useHotel = () => {
  const context = useContext(HotelContext)
  if (!context) {
    throw new Error('useHotel debe ser usado dentro de HotelProvider')
  }
  return context
}

export const HotelProvider = ({ children }) => {
  const [habitaciones, setHabitaciones] = useState([])
  const [habitacionesCargando, setHabitacionesCargando] = useState(false)
  
  const [reservas, setReservas] = useState([])
  const [reservasCargando, setReservasCargando] = useState(false)
  
  const [huespedes, setHuespedes] = useState([])
  const [huespedesCargando, setHuespedesCargando] = useState(false)
  
  const [estadisticas, setEstadisticas] = useState({
    ocupacion: null,
    finanzas: null,
    reservas: null
  })

  // Cargar habitaciones
  const cargarHabitaciones = async (params = {}) => {
    try {
      setHabitacionesCargando(true)
      const data = await habitacionService.getAll(params)
      setHabitaciones(data.habitaciones || data)
    } catch (error) {
      toast.error('Error al cargar habitaciones')
      console.error('Error:', error)
    } finally {
      setHabitacionesCargando(false)
    }
  }

  // Cargar reservas
  const cargarReservas = async (params = {}) => {
    try {
      setReservasCargando(true)
      const data = await reservaService.getAll(params)
      setReservas(data.reservas || data)
    } catch (error) {
      toast.error('Error al cargar reservas')
      console.error('Error:', error)
    } finally {
      setReservasCargando(false)
    }
  }

  // Cargar huéspedes
  const cargarHuespedes = async (params = {}) => {
    try {
      setHuespedesCargando(true)
      const data = await huespedService.getAll(params)
      setHuespedes(data.huespedes || data)
    } catch (error) {
      toast.error('Error al cargar huéspedes')
      console.error('Error:', error)
    } finally {
      setHuespedesCargando(false)
    }
  }

  // Obtener estadísticas
  const cargarEstadisticas = async () => {
    try {
      const [ocupacion, finanzas, reservasData] = await Promise.all([
        reporteService.generarReporteOcupacion(),
        reporteService.generarReporteFinanciero(),
        reservaService.getEstadisticas()
      ])
      
      setEstadisticas({
        ocupacion,
        finanzas,
        reservas: reservasData
      })
    } catch (error) {
      console.error('Error al cargar estadísticas:', error)
    }
  }

  // Crear reserva
  const crearReserva = async (data) => {
    try {
      const result = await reservaService.create(data)
      toast.success('Reserva creada exitosamente')
      await cargarReservas()
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al crear reserva')
      throw error
    }
  }

  // Check-in
  const hacerCheckIn = async (reservaId, datos) => {
    try {
      const result = await reservaService.checkIn(reservaId, datos)
      toast.success('Check-in realizado exitosamente')
      await Promise.all([
        cargarReservas(),
        cargarHabitaciones()
      ])
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al realizar check-in')
      throw error
    }
  }

  // Check-out
  const hacerCheckOut = async (reservaId, datos) => {
    try {
      const result = await reservaService.checkOut(reservaId, datos)
      toast.success('Check-out realizado exitosamente')
      await Promise.all([
        cargarReservas(),
        cargarHabitaciones()
      ])
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al realizar check-out')
      throw error
    }
  }

  // Cambiar estado de habitación
  const cambiarEstadoHabitacion = async (habitacionId, estado, motivo = '') => {
    try {
      const result = await habitacionService.cambiarEstado(habitacionId, estado, motivo)
      toast.success('Estado de habitación actualizado')
      await cargarHabitaciones()
      return result
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al cambiar estado')
      throw error
    }
  }

  // Buscar habitaciones disponibles
  const buscarHabitacionesDisponibles = async (fechaEntrada, fechaSalida, tipo = null) => {
    try {
      const params = { fechaEntrada, fechaSalida }
      if (tipo) params.tipo = tipo
      
      const data = await habitacionService.verificarDisponibilidad(params)
      return data
    } catch (error) {
      toast.error('Error al buscar disponibilidad')
      throw error
    }
  }

  // Cargar datos iniciales
  useEffect(() => {
    const cargarDatosIniciales = async () => {
      await Promise.all([
        cargarHabitaciones(),
        cargarReservas({ limite: 10 }),
        cargarHuespedes({ limite: 10 }),
        cargarEstadisticas()
      ])
    }

    cargarDatosIniciales()
  }, [])

  const value = {
    // Estado
    habitaciones,
    habitacionesCargando,
    reservas,
    reservasCargando,
    huespedes,
    huespedesCargando,
    estadisticas,
    
    // Acciones
    cargarHabitaciones,
    cargarReservas,
    cargarHuespedes,
    cargarEstadisticas,
    crearReserva,
    hacerCheckIn,
    hacerCheckOut,
    cambiarEstadoHabitacion,
    buscarHabitacionesDisponibles
  }

  return (
    <HotelContext.Provider value={value}>
      {children}
    </HotelContext.Provider>
  )
}