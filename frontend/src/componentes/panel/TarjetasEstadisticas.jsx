import React from 'react'
import { Link } from 'react-router-dom'
import { FaCalendarAlt, FaBed, FaUsers, FaDollarSign, FaArrowUp, FaArrowDown } from 'react-icons/fa'

const TarjetasEstadisticas = ({ estadisticas, loading }) => {
  const tarjetas = [
    {
      titulo: 'Ocupación Actual',
      valor: estadisticas?.ocupacion?.porcentajeActual || 0,
      unidad: '%',
      icono: <FaBed className="h-8 w-8" />,
      color: 'bg-blue-500',
      tendencia: estadisticas?.ocupacion?.tendencia || 0,
      link: '/habitaciones',
      linkTexto: 'Ver habitaciones'
    },
    {
      titulo: 'Reservas Hoy',
      valor: estadisticas?.reservas?.hoy || 0,
      icono: <FaCalendarAlt className="h-8 w-8" />,
      color: 'bg-green-500',
      tendencia: 12,
      link: '/reservas',
      linkTexto: 'Ver reservas'
    },
    {
      titulo: 'Huéspedes Activos',
      valor: estadisticas?.ocupacion?.huespedesActivos || 0,
      icono: <FaUsers className="h-8 w-8" />,
      color: 'bg-purple-500',
      tendencia: 5,
      link: '/huespedes',
      linkTexto: 'Ver huéspedes'
    },
    {
      titulo: 'Ingresos Hoy',
      valor: estadisticas?.finanzas?.ingresosHoy || 0,
      unidad: 'USD',
      icono: <FaDollarSign className="h-8 w-8" />,
      color: 'bg-yellow-500',
      tendencia: estadisticas?.finanzas?.tendenciaIngresos || 0,
      link: '/reportes',
      linkTexto: 'Ver reportes'
    }
  ]

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-lg shadow p-6">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {tarjetas.map((tarjeta, index) => (
        <div key={index} className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-gray-600">{tarjeta.titulo}</p>
                <div className="flex items-baseline mt-2">
                  <p className="text-2xl font-semibold text-gray-900">
                    {typeof tarjeta.valor === 'number' 
                      ? tarjeta.valor.toLocaleString('es-MX')
                      : tarjeta.valor
                    }
                  </p>
                  {tarjeta.unidad && (
                    <span className="ml-1 text-sm text-gray-500">{tarjeta.unidad}</span>
                  )}
                </div>
              </div>
              <div className={`${tarjeta.color} p-3 rounded-full text-white`}>
                {tarjeta.icono}
              </div>
            </div>
            
            <div className="flex items-center justify-between mt-6">
              <div className="flex items-center">
                {tarjeta.tendencia >= 0 ? (
                  <FaArrowUp className="h-4 w-4 text-green-500 mr-1" />
                ) : (
                  <FaArrowDown className="h-4 w-4 text-red-500 mr-1" />
                )}
                <span className={`text-sm font-medium ${
                  tarjeta.tendencia >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {Math.abs(tarjeta.tendencia)}%
                </span>
                <span className="text-sm text-gray-500 ml-2">vs. ayer</span>
              </div>
              
              <Link
                to={tarjeta.link}
                className="text-sm font-medium text-blue-600 hover:text-blue-500"
              >
                {tarjeta.linkTexto}
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default TarjetasEstadisticas