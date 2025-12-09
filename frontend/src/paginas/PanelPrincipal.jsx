import React from 'react'
import { useAuth } from '../contextos/AuthContext'
import { useHotel } from '../contextos/HotelContext'
import TarjetasEstadisticas from '../componentes/panel/TarjetasEstadisticas'
import ListaReservas from '../componentes/reservas/ListaReservas'
import MapaHabitaciones from '../componentes/habitaciones/MapaHabitaciones'
import { 
  FaChartLine, 
  FaBell, 
  FaCalendarCheck,
  FaExclamationTriangle
} from 'react-icons/fa'

const PanelPrincipal = () => {
  const { user } = useAuth()
  const { estadisticas, reservas, habitaciones, cargarReservas, cargarHabitaciones } = useHotel()

  const reservasRecientes = reservas.slice(0, 5)
  const habitacionesEstado = habitaciones.filter(h => 
    ['ocupada', 'reservada', 'mantenimiento'].includes(h.estado)
  ).slice(0, 5)

  const alertas = [
    { tipo: 'warning', mensaje: '3 habitaciones requieren mantenimiento', icono: <FaExclamationTriangle /> },
    { tipo: 'info', mensaje: '5 check-outs programados para hoy', icono: <FaCalendarCheck /> },
    { tipo: 'success', mensaje: 'Ocupación del 85% hoy', icono: <FaChartLine /> }
  ]

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              ¡Bienvenido, {user?.nombres}!
            </h1>
            <p className="text-gray-600 mt-1">
              {new Date().toLocaleDateString('es-MX', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Rol</p>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
              {user?.rol}
            </span>
          </div>
        </div>
      </div>

      {/* Tarjetas de estadísticas */}
      <TarjetasEstadisticas 
        estadisticas={estadisticas}
        loading={!estadisticas.ocupacion}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Reservas Recientes */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-gray-900">Reservas Recientes</h2>
                <a href="/reservas" className="text-sm text-blue-600 hover:text-blue-500">
                  Ver todas
                </a>
              </div>
            </div>
            <div className="p-6">
              {reservasRecientes.length > 0 ? (
                <div className="space-y-4">
                  {reservasRecientes.map(reserva => (
                    <div key={reserva.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div>
                        <div className="font-medium">{reserva.codigoReserva}</div>
                        <div className="text-sm text-gray-500">
                          {reserva.huespedPrincipalInfo?.nombreCompleto} • {reserva.noches} noches
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          reserva.estado === 'confirmada' ? 'bg-green-100 text-green-800' :
                          reserva.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {reserva.estado}
                        </span>
                        <div className="text-sm font-medium mt-1">
                          ${reserva.total?.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-8">No hay reservas recientes</p>
              )}
            </div>
          </div>
        </div>

        {/* Alertas y Notificaciones */}
        <div>
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center">
                <FaBell className="h-5 w-5 text-gray-400 mr-2" />
                <h2 className="text-lg font-medium text-gray-900">Alertas</h2>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {alertas.map((alerta, index) => (
                  <div key={index} className={`flex items-start p-3 rounded-lg ${
                    alerta.tipo === 'warning' ? 'bg-yellow-50 border-l-4 border-yellow-400' :
                    alerta.tipo === 'info' ? 'bg-blue-50 border-l-4 border-blue-400' :
                    'bg-green-50 border-l-4 border-green-400'
                  }`}>
                    <div className={`flex-shrink-0 ${
                      alerta.tipo === 'warning' ? 'text-yellow-400' :
                      alerta.tipo === 'info' ? 'text-blue-400' :
                      'text-green-400'
                    }`}>
                      {alerta.icono}
                    </div>
                    <div className="ml-3">
                      <p className="text-sm">{alerta.mensaje}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Estado de Habitaciones */}
          <div className="mt-6 bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Estado de Habitaciones</h2>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {habitacionesEstado.map(habitacion => (
                  <div key={habitacion.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 ${
                        habitacion.estado === 'ocupada' ? 'bg-red-500' :
                        habitacion.estado === 'reservada' ? 'bg-yellow-500' :
                        'bg-blue-500'
                      }`}></div>
                      <span className="font-medium">Hab. {habitacion.numero}</span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {habitacion.estado === 'ocupada' ? 'Ocupada' :
                       habitacion.estado === 'reservada' ? 'Reservada' :
                       'Mantenimiento'}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <a href="/habitaciones" className="text-sm text-blue-600 hover:text-blue-500">
                  Ver mapa completo →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mapa de Habitaciones (vista rápida) */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Mapa de Habitaciones - Piso 1</h2>
        </div>
        <div className="p-6">
          <MapaHabitaciones pisoSeleccionado={1} />
        </div>
      </div>
    </div>
  )
}

export default PanelPrincipal