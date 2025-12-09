import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../../contextos/AuthContext'
import Encabezado from './Encabezado'
import MenuLateral from './MenuLateral'

const PanelLayout = () => {
  const { user } = useAuth()
  const [menuColapsado, setMenuColapsado] = useState(false)

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MenuLateral 
        colapsado={menuColapsado} 
        onToggle={() => setMenuColapsado(!menuColapsado)} 
      />
      
      <div className={`transition-all duration-300 ${menuColapsado ? 'ml-16' : 'ml-64'}`}>
        <Encabezado />
        
        <main className="p-6">
          <Outlet />
        </main>
        
        <footer className="bg-white border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              © {new Date().getFullYear()} Sistema de Gestión Hotelera. v1.0.0
            </p>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Usuario: {user.nombreCompleto}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {user.rol}
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default PanelLayout