import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../../contextos/AuthContext'
import {
  FaHome,
  FaCalendarAlt,
  FaBed,
  FaUsers,
  FaChartBar,
  FaCogs,
  FaChevronLeft,
  FaChevronRight,
  FaHotel
} from 'react-icons/fa'

const MenuLateral = ({ colapsado, onToggle }) => {
  const { user, hasRole } = useAuth()
  const location = useLocation()

  const menuItems = [
    {
      path: '/',
      icon: <FaHome className="h-5 w-5" />,
      label: 'Dashboard',
      roles: ['superadmin', 'administrador', 'gerente', 'recepcionista']
    },
    {
      path: '/reservas',
      icon: <FaCalendarAlt className="h-5 w-5" />,
      label: 'Reservas',
      roles: ['superadmin', 'administrador', 'gerente', 'recepcionista']
    },
    {
      path: '/habitaciones',
      icon: <FaBed className="h-5 w-5" />,
      label: 'Habitaciones',
      roles: ['superadmin', 'administrador', 'gerente', 'recepcionista', 'housekeeping']
    },
    {
      path: '/huespedes',
      icon: <FaUsers className="h-5 w-5" />,
      label: 'Huéspedes',
      roles: ['superadmin', 'administrador', 'gerente', 'recepcionista']
    },
    {
      path: '/reportes',
      icon: <FaChartBar className="h-5 w-5" />,
      label: 'Reportes',
      roles: ['superadmin', 'administrador', 'gerente']
    },
    {
      path: '/configuracion',
      icon: <FaCogs className="h-5 w-5" />,
      label: 'Configuración',
      roles: ['superadmin', 'administrador']
    }
  ]

  const itemsFiltrados = menuItems.filter(item => 
    hasRole(item.roles)
  )

  return (
    <div className={`fixed inset-y-0 left-0 z-30 bg-gray-900 text-white transition-all duration-300 ${
      colapsado ? 'w-16' : 'w-64'
    }`}>
      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-800">
        {!colapsado ? (
          <div className="flex items-center space-x-3">
            <FaHotel className="h-8 w-8 text-blue-400" />
            <div>
              <h1 className="text-lg font-semibold">Hotel Management</h1>
              <p className="text-xs text-gray-400">Sistema de Gestión</p>
            </div>
          </div>
        ) : (
          <FaHotel className="h-8 w-8 text-blue-400 mx-auto" />
        )}
        
        <button
          onClick={onToggle}
          className="p-1 rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {colapsado ? (
            <FaChevronRight className="h-5 w-5" />
          ) : (
            <FaChevronLeft className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Menú */}
      <nav className="mt-6">
        <ul className="space-y-1 px-2">
          {itemsFiltrados.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) => `
                  flex items-center px-3 py-2.5 rounded-lg transition-colors
                  ${isActive 
                    ? 'bg-blue-600 text-white' 
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }
                  ${colapsado ? 'justify-center' : ''}
                `}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {!colapsado && (
                  <span className="ml-3 font-medium">{item.label}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Información del usuario */}
      {!colapsado && user && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center">
                <span className="text-white font-semibold">
                  {user.nombres?.charAt(0) || 'U'}
                </span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.nombreCompleto}</p>
              <p className="text-xs text-gray-400 truncate">{user.rol}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MenuLateral