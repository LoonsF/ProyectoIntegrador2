import React, { useState } from 'react'
import ListaReservas from '../componentes/reservas/ListaReservas'
import FormularioReserva from '../componentes/reservas/FormularioReserva'
import { FaPlus, FaCalendarAlt, FaFilter } from 'react-icons/fa'

const Reservas = () => {
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [modoEdicion, setModoEdicion] = useState(false)
  const [reservaSeleccionada, setReservaSeleccionada] = useState(null)

  const manejarNuevaReserva = () => {
    setReservaSeleccionada(null)
    setModoEdicion(false)
    setMostrarFormulario(true)
  }

  const manejarEditarReserva = (reserva) => {
    setReservaSeleccionada(reserva)
    setModoEdicion(true)
    setMostrarFormulario(true)
  }

  const manejarCancelarFormulario = () => {
    setMostrarFormulario(false)
    setReservaSeleccionada(null)
  }

  const manejarExitoFormulario = () => {
    setMostrarFormulario(false)
    setReservaSeleccionada(null)
  }

  return (
    <div>
      {/* Encabezado */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Reservas</h1>
            <p className="text-gray-600 mt-1">
              Gestione todas las reservas del hotel
            </p>
          </div>
          <div className="flex space-x-3">
            <button className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
              <FaFilter className="inline mr-2" />
              Filtros Avanzados
            </button>
            <button
              onClick={manejarNuevaReserva}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <FaPlus className="inline mr-2" />
              Nueva Reserva
            </button>
          </div>
        </div>
      </div>

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FaCalendarAlt className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Hoy</p>
              <p className="text-xl font-bold">12</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <FaCalendarAlt className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Esta Semana</p>
              <p className="text-xl font-bold">48</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <FaCalendarAlt className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Check-ins Hoy</p>
              <p className="text-xl font-bold">8</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg">
              <FaCalendarAlt className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Check-outs Hoy</p>
              <p className="text-xl font-bold">6</p>
            </div>
          </div>
        </div>
      </div>

      {/* Formulario o Lista */}
      {mostrarFormulario ? (
        <FormularioReserva
          reservaExistente={modoEdicion ? reservaSeleccionada : null}
          onSuccess={manejarExitoFormulario}
          onCancel={manejarCancelarFormulario}
        />
      ) : (
        <ListaReservas
          onEdit={manejarEditarReserva}
        />
      )}
    </div>
  )
}

export default Reservas