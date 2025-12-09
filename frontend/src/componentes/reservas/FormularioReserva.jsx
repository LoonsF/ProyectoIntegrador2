import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css"
import { esquemas, validadores } from '../../../utils/validadores'
import { useHotel } from '../../../contextos/HotelContext'
import { huespedService } from '../../../servicios/huespedService'
import { habitacionService } from '../../../servicios/habitacionService'
import { FaUser, FaBed, FaCalendarAlt, FaDollarSign, FaSave, FaTimes } from 'react-icons/fa'
import toast from 'react-hot-toast'

const FormularioReserva = ({ reservaExistente, onSuccess, onCancel }) => {
  const { crearReserva, habitaciones } = useHotel()
  const [huespedes, setHuespedes] = useState([])
  const [habitacionesDisponibles, setHabitacionesDisponibles] = useState([])
  const [habitacionesSeleccionadas, setHabitacionesSeleccionadas] = useState([])
  const [cargandoDisponibilidad, setCargandoDisponibilidad] = useState(false)
  const [busquedaHuesped, setBusquedaHuesped] = useState('')
  const [mostrarHuespedes, setMostrarHuespedes] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: yupResolver(esquemas.reserva),
    defaultValues: reservaExistente || {
      fechaEntrada: new Date(),
      fechaSalida: new Date(Date.now() + 86400000), // Mañana
      totalAdultos: 1,
      totalNinos: 0,
      origen: 'web',
      canal: 'directo'
    }
  })

  const fechaEntrada = watch('fechaEntrada')
  const fechaSalida = watch('fechaSalida')

  // Cargar huéspedes
  useEffect(() => {
    const cargarHuespedes = async () => {
      try {
        const data = await huespedService.buscar({ 
          termino: busquedaHuesped,
          limite: 10 
        })
        setHuespedes(data.huespedes || data)
      } catch (error) {
        console.error('Error cargando huéspedes:', error)
      }
    }

    if (busquedaHuesped.length >= 2 || busquedaHuesped === '') {
      cargarHuespedes()
    }
  }, [busquedaHuesped])

  // Buscar habitaciones disponibles cuando cambian las fechas
  useEffect(() => {
    const buscarDisponibilidad = async () => {
      if (!fechaEntrada || !fechaSalida) return

      setCargandoDisponibilidad(true)
      try {
        const data = await habitacionService.verificarDisponibilidad({
          fechaEntrada: fechaEntrada.toISOString(),
          fechaSalida: fechaSalida.toISOString()
        })
        setHabitacionesDisponibles(data.disponibles || [])
      } catch (error) {
        toast.error('Error al verificar disponibilidad')
      } finally {
        setCargandoDisponibilidad(false)
      }
    }

    if (fechaEntrada && fechaSalida && fechaSalida > fechaEntrada) {
      buscarDisponibilidad()
    }
  }, [fechaEntrada, fechaSalida])

  // Calcular noches
  useEffect(() => {
    if (fechaEntrada && fechaSalida && fechaSalida > fechaEntrada) {
      const diffTime = Math.abs(fechaSalida - fechaEntrada)
      const noches = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      setValue('noches', noches)
    }
  }, [fechaEntrada, fechaSalida, setValue])

  // Calcular total
  useEffect(() => {
    const tarifaTotal = habitacionesSeleccionadas.reduce((sum, hab) => {
      return sum + (hab.tarifaAplicada || hab.tarifaBase || 0) * (watch('noches') || 1)
    }, 0)
    setValue('tarifaTotal', tarifaTotal)
    setValue('habitaciones', habitacionesSeleccionadas.map(h => ({
      habitacion: h.id,
      tarifaAplicada: h.tarifaAplicada || h.tarifaBase
    })))
  }, [habitacionesSeleccionadas, watch('noches'), setValue])

  const seleccionarHabitacion = (habitacion) => {
    const yaSeleccionada = habitacionesSeleccionadas.find(h => h.id === habitacion.id)
    if (yaSeleccionada) {
      setHabitacionesSeleccionadas(prev => prev.filter(h => h.id !== habitacion.id))
    } else {
      setHabitacionesSeleccionadas(prev => [...prev, {
        ...habitacion,
        tarifaAplicada: habitacion.tarifaActual || habitacion.tarifaBase
      }])
    }
  }

  const seleccionarHuesped = (huesped) => {
    setValue('huespedPrincipal', huesped.id)
    setValue('huespedPrincipalInfo', huesped)
    setBusquedaHuesped(`${huesped.nombres} ${huesped.apellidos}`)
    setMostrarHuespedes(false)
  }

  const onSubmit = async (data) => {
    try {
      const reservaData = {
        ...data,
        fechaEntrada: data.fechaEntrada.toISOString(),
        fechaSalida: data.fechaSalida.toISOString(),
        totalPersonas: data.totalAdultos + data.totalNinos
      }

      await crearReserva(reservaData)
      toast.success(reservaExistente ? 'Reserva actualizada' : 'Reserva creada')
      onSuccess?.()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar reserva')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {reservaExistente ? 'Editar Reserva' : 'Nueva Reserva'}
          </h3>
          <p className="text-sm text-gray-500">
            Complete los datos de la reserva
          </p>
        </div>

        {/* Fechas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <FaCalendarAlt className="inline mr-2" />
              Fecha de Entrada
            </label>
            <Controller
              name="fechaEntrada"
              control={control}
              render={({ field }) => (
                <DatePicker
                  selected={field.value}
                  onChange={field.onChange}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  dateFormat="dd/MM/yyyy"
                  minDate={new Date()}
                  placeholderText="Seleccione fecha"
                />
              )}
            />
            {errors.fechaEntrada && (
              <p className="mt-1 text-sm text-red-600">{errors.fechaEntrada.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <FaCalendarAlt className="inline mr-2" />
              Fecha de Salida
            </label>
            <Controller
              name="fechaSalida"
              control={control}
              render={({ field }) => (
                <DatePicker
                  selected={field.value}
                  onChange={field.onChange}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  dateFormat="dd/MM/yyyy"
                  minDate={fechaEntrada || new Date()}
                  placeholderText="Seleccione fecha"
                />
              )}
            />
            {errors.fechaSalida && (
              <p className="mt-1 text-sm text-red-600">{errors.fechaSalida.message}</p>
            )}
          </div>
        </div>

        {/* Noches */}
        <div className="mb-6">
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <span className="text-sm font-medium text-blue-900">Duración de la estancia</span>
            <span className="text-lg font-semibold text-blue-900">
              {watch('noches') || 0} {watch('noches') === 1 ? 'noche' : 'noches'}
            </span>
          </div>
        </div>

        {/* Huésped Principal */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <FaUser className="inline mr-2" />
            Huésped Principal
          </label>
          <div className="relative">
            <input
              type="text"
              value={busquedaHuesped}
              onChange={(e) => {
                setBusquedaHuesped(e.target.value)
                setMostrarHuespedes(true)
              }}
              onFocus={() => setMostrarHuespedes(true)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Buscar huésped..."
            />
            <input
              type="hidden"
              {...register('huespedPrincipal')}
            />
            
            {mostrarHuespedes && huespedes.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white rounded-md shadow-lg">
                <div className="max-h-60 overflow-y-auto">
                  {huespedes.map(huesped => (
                    <div
                      key={huesped.id}
                      onClick={() => seleccionarHuesped(huesped)}
                      className="px-4 py-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium">{huesped.nombreCompleto}</div>
                      <div className="text-sm text-gray-500">
                        {huesped.email} • {huesped.telefono}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          {errors.huespedPrincipal && (
            <p className="mt-1 text-sm text-red-600">{errors.huespedPrincipal.message}</p>
          )}
        </div>

        {/* Personas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Adultos
            </label>
            <input
              type="number"
              {...register('totalAdultos')}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              min="1"
              max="10"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Niños (0-12 años)
            </label>
            <input
              type="number"
              {...register('totalNinos')}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              min="0"
              max="10"
            />
          </div>
        </div>

        {/* Habitaciones Disponibles */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <label className="block text-sm font-medium text-gray-700">
              <FaBed className="inline mr-2" />
              Habitaciones Disponibles
            </label>
            {cargandoDisponibilidad && (
              <span className="text-sm text-gray-500">Buscando disponibilidad...</span>
            )}
          </div>

          {habitacionesDisponibles.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-500">No hay habitaciones disponibles para las fechas seleccionadas</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {habitacionesDisponibles.map(habitacion => (
                <div
                  key={habitacion.id}
                  onClick={() => seleccionarHabitacion(habitacion)}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                    habitacionesSeleccionadas.find(h => h.id === habitacion.id)
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-lg">{habitacion.numero}</span>
                    <span className="text-sm px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                      {habitacion.tipoLabel}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {habitacion.capacidadMaxima} personas • {habitacion.tamano}m²
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-gray-900">
                      <FaDollarSign className="inline mr-1" />
                      {(habitacion.tarifaActual || habitacion.tarifaBase).toLocaleString()}
                    </span>
                    <span className="text-sm text-gray-500">por noche</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {errors.habitaciones && (
            <p className="mt-1 text-sm text-red-600">{errors.habitaciones.message}</p>
          )}
        </div>

        {/* Habitaciones Seleccionadas */}
        {habitacionesSeleccionadas.length > 0 && (
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">Habitaciones Seleccionadas</h4>
            <div className="space-y-3">
              {habitacionesSeleccionadas.map(habitacion => (
                <div key={habitacion.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-medium">Habitación {habitacion.numero}</span>
                    <span className="text-sm text-gray-500 ml-3">
                      {habitacion.tipoLabel} • {(habitacion.tarifaAplicada || habitacion.tarifaBase).toLocaleString()} x {watch('noches') || 1} noches
                    </span>
                  </div>
                  <div className="font-semibold">
                    {((habitacion.tarifaAplicada || habitacion.tarifaBase) * (watch('noches') || 1)).toLocaleString()} USD
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Total */}
        {habitacionesSeleccionadas.length > 0 && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-blue-900">Subtotal:</span>
              <span className="font-semibold text-blue-900">
                {watch('tarifaTotal')?.toLocaleString() || 0} USD
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Impuestos (16%):</span>
              <span className="text-gray-600">
                {((watch('tarifaTotal') || 0) * 0.16).toLocaleString()} USD
              </span>
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-blue-200">
              <span className="text-lg font-bold text-blue-900">Total Estimado:</span>
              <span className="text-2xl font-bold text-blue-900">
                {((watch('tarifaTotal') || 0) * 1.16).toLocaleString()} USD
              </span>
            </div>
          </div>
        )}

        {/* Botones */}
        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FaTimes className="inline mr-2" />
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting || habitacionesSeleccionadas.length === 0}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <div className="loading-spinner inline-block mr-2"></div>
                Guardando...
              </>
            ) : (
              <>
                <FaSave className="inline mr-2" />
                {reservaExistente ? 'Actualizar Reserva' : 'Crear Reserva'}
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  )
}

export default FormularioReserva