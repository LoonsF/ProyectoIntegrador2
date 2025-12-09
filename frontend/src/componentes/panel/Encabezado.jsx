import React, { useState } from 'react'
import { useAuth } from '../../../contextos/AuthContext'
import { useNavigate } from 'react-router-dom'
import { 
  FaBell, 
  FaUserCircle, 
  FaCog, 
  FaSignOutAlt,
  FaSearch,
  FaMoon,
  FaSun
} from 'react-icons/fa'

const Encabezado = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false)
  const [mostrarPerfil, setMostrarPerfil] = useState(false)
  const [temaOscuro, setTemaOscuro] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const notificaciones = [
    { id: 1, titulo: 'Nueva reserva', mensaje: 'Reserva #HOTEL-2312-001 creada', hora: '10 min', leida: false },
    { id: 2, titulo: 'Check-out pendiente', mensaje: 'Habitación 301 requiere check-out', hora: '30 min', leida: false },
    { id: 3, titulo: 'Mantenimiento', mensaje: 'Habitación 205 en mantenimiento', hora: '1 h', leida: true }
  ]

  const notificacionesNoLeidas = notificaciones.filter(n => !n.leida).length

  const manejarLogout = async () => {
    await logout()
    navigate('/login')
  }

  const manejarBusqueda = (e) => {
    e.preventDefault()
    if (busqueda.trim()) {
      navigate(`/buscar?q=${encodeURIComponent(busqueda)}`)
    }
  }

  const cambiarTema = () => {
    setTemaOscuro(!temaOscuro)
    document.body.classList.toggle('dark')
  }

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Buscador */}
          <div className="flex-1 max-w-2xl">
            <form onSubmit={manejarBusqueda}>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaSearch className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar reservas, huéspedes, habitaciones..."
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </form>
          </div>

          {/* Acciones */}
          <div className="flex items-center space-x-4">
            {/* Cambiar tema */}
            <button
              onClick={cambiarTema}
              className="p-2 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              title={temaOscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            >
              {temaOscuro ? (
                <FaSun className="h-5 w-5" />
              ) : (
                <FaMoon className="h-5 w-5" />
              )}
            </button>

            {/* Notificaciones */}
            <div className="relative">
              <button
                onClick={() => setMostrarNotificaciones(!mostrarNotificaciones)}
                className="p-2 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 relative"
              >
                <FaBell className="h-5 w-5" />
                {notificacionesNoLeidas > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {notificacionesNoLeidas}
                  </span>
                )}
              </button>

              {mostrarNotificaciones && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMostrarNotificaciones(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-20">
                    <div className="p-4 border-b border-gray-200">
                      <h3 className="text-lg font-medium text-gray-900">Notificaciones</h3>
                      <p className="text-sm text-gray-500">{notificacionesNoLeidas} no leídas</p>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notificaciones.map((notificacion) => (
                        <div
                          key={notificacion.id}
                          className={`px-4 py-3 hover:bg-gray-50 cursor-pointer ${
                            !notificacion.leida ? 'bg-blue-50' : ''
                          }`}
                        >
                          <div className="flex items-start">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">
                                {notificacion.titulo}
                              </p>
                              <p className="text-sm text-gray-500 mt-1">
                                {notificacion.mensaje}
                              </p>
                            </div>
                            <span className="text-xs text-gray-400">{notificacion.hora}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
                      <a
                        href="#"
                        className="text-sm font-medium text-blue-600 hover:text-blue-500"
                      >
                        Ver todas las notificaciones
                      </a>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Perfil */}
            <div className="relative">
              <button
                onClick={() => setMostrarPerfil(!mostrarPerfil)}
                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <FaUserCircle className="h-8 w-8 text-gray-400" />
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-900">{user?.nombreCompleto}</p>
                  <p className="text-xs text-gray-500">{user?.rol}</p>
                </div>
              </button>

              {mostrarPerfil && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMostrarPerfil(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-20">
                    <a
                      href="/perfil"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <FaUserCircle className="mr-3 h-5 w-5 text-gray-400" />
                      Mi Perfil
                    </a>
                    <a
                      href="/configuracion"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <FaCog className="mr-3 h-5 w-5 text-gray-400" />
                      Configuración
                    </a>
                    <div className="border-t border-gray-100 my-1"></div>
                    <button
                      onClick={manejarLogout}
                      className="flex items-center w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      <FaSignOutAlt className="mr-3 h-5 w-5" />
                      Cerrar Sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Encabezado