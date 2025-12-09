import React, { useState, useEffect } from 'react'
import { useHotel } from '../../../contextos/HotelContext'
import { habitacionService } from '../../../servicios/habitacionService'
import { FaBed, FaDoorClosed, FaBath, FaTv, FaWifi, FaSnowflake, FaShower } from 'react-icons/fa'
import { formateadores } from '../../../utils/formateadores'

const MapaHabitaciones = ({ pisoSeleccionado = 1 }) => {
  const { habitaciones, cargarHabitaciones } = useHotel()
  const [habitacionesPiso, setHabitacionesPiso] = useState([])
  const [habitacionSeleccionada, setHabitacionSeleccionada] = useState(null)
  const [pisos, setPisos] = useState([])

  // Estados con colores
  const coloresEstado = {
    disponible: 'bg-green-500',
    ocupada: 'bg-red-500',
    reservada: 'bg-yellow-500',
    mantenimiento: 'bg-blue-500',
    limpieza: 'bg-purple-500',
    'fuera-servicio': 'bg-gray-500',
    bloqueada: 'bg-black'
  }

  // Íconos para amenities
  const iconosAmenidades = {
    'tv-pantalla-plana': <FaTv className="h-4 w-4" />,
    'wifi': <FaWifi className="h-4 w-4" />,
    'aire-acondicionado': <FaSnowflake className="h-4 w-4" />,
    'jacuzzi': <FaBath className="h-4 w-4" />,
    'minibar': <FaDoorClosed className="h-4 w-4" />
  }

  useEffect(() => {
    cargarHabitaciones()
  }, [])

  useEffect(() => {
    if (habitaciones.length > 0) {
      // Obtener pisos únicos
      const pisosUnicos = [...new Set(habitaciones.map(h => h.piso))].sort((a, b) => a - b)
      setPisos(pisosUnicos)
      
      // Filtrar habitaciones por piso
      const filtradas = habitaciones.filter(h => h.piso === pisoSeleccionado)
      setHabitacionesPiso(filtradas)
    }
  }, [habitaciones, pisoSeleccionado])

  const cambiarPiso = (piso) => {
    setPisoSeleccionado(piso)
    setHabitacionSeleccionada(null)
  }

  const manejarClickHabitacion = (habitacion) => {
    setHabitacionSeleccionada(habitacion)
  }

  // Distribución de habitaciones en el mapa
  const organizarHabitaciones = () => {
    // Ordenar por número de habitación
    const ordenadas = [...habitacionesPiso].sort((a, b) => {
      return parseInt(a.numero) - parseInt(b.numero)
    })

    // Agrupar en filas de 10 habitaciones máximo
    const filas = []
    for (let i = 0; i < ordenadas.length; i += 10) {
      filas.push(ordenadas.slice(i, i + 10))
    }

    return filas
  }

  const renderizarHabitacion = (habitacion) => {
    return (
      <div
        key={habitacion.id}
        onClick={() => manejarClickHabitacion(habitacion)}
        className={`relative cursor-pointer transition-transform hover:scale-105 ${
          habitacionSeleccionada?.id === habitacion.id ? 'ring-2 ring-blue-500' : ''
        }`}
      >
        <div className={`w-20 h-16 rounded-lg shadow-md flex flex-col items-center justify-center p-2 ${
          habitacion.estado === 'disponible' ? 'bg-green-50 border-green-200' :
          habitacion.estado === 'ocupada' ? 'bg-red-50 border-red-200' :
          habitacion.estado === 'reservada' ? 'bg-yellow-50 border-yellow-200' :
          'bg-gray-50 border-gray-200'
        } border`}>
          {/* Indicador de estado */}
          <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${coloresEstado[habitacion.estado] || 'bg-gray-400'}`}></div>
          
          {/* Número de habitación */}
          <div className="font-bold text-lg">{habitacion.numero}</div>
          
          {/* Tipo */}
          <div className="text-xs text-gray-600 truncate w-full text-center">
            {habitacion.tipoLabel.split(' ')[0]}
          </div>
          
          {/* Amenidades básicas */}
          <div className="flex mt-1 space-x-1">
            {habitacion.amenidades?.slice(0, 2).map((amenidad, idx) => (
              <span key={idx} className="text-gray-400">
                {iconosAmenidades[amenidad] || <FaBed className="h-3 w-3" />}
              </span>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Selector de pisos */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Mapa de Habitaciones</h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Piso:</span>
            <div className="flex space-x-1">
              {pisos.map(piso => (
                <button
                  key={piso}
                  onClick={() => cambiarPiso(piso)}
                  className={`px-3 py-1 text-sm rounded-md ${
                    piso === pisoSeleccionado
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {piso}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Leyenda */}
        <div className="mb-6">
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
              <span>Disponible</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
              <span>Ocupada</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-yellow-500 mr-2"></div>
              <span>Reservada</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
              <span>Mantenimiento</span>
            </div>
          </div>
        </div>

        {/* Mapa */}
        <div className="relative bg-gray-50 rounded-lg p-6 border border-gray-200">
          {/* Representación del pasillo */}
          <div className="absolute left-1/2 transform -translate-x-1/2 w-2 bg-gray-300 h-full"></div>
          
          {/* Habitaciones organizadas en filas */}
          {organizarHabitaciones().map((fila, filaIndex) => (
            <div key={filaIndex} className="flex justify-between mb-8">
              {/* Lado izquierdo (habitaciones pares) */}
              <div className="flex space-x-4">
                {fila.filter((_, idx) => idx % 2 === 0).map(renderizarHabitacion)}
              </div>
              
              {/* Lado derecho (habitaciones impares) */}
              <div className="flex space-x-4">
                {fila.filter((_, idx) => idx % 2 === 1).map(renderizarHabitacion)}
              </div>
            </div>
          ))}

          {/* Ascensores y escaleras */}
          <div className="flex justify-between mt-8 pt-4 border-t border-gray-200">
            <div className="w-16 h-20 bg-gray-200 rounded flex items-center justify-center">
              <span className="text-sm font-medium">Ascensor</span>
            </div>
            <div className="w-16 h-20 bg-gray-200 rounded flex items-center justify-center">
              <span className="text-sm font-medium">Escalera</span>
            </div>
          </div>
        </div>

        {/* Detalles de habitación seleccionada */}
        {habitacionSeleccionada && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-blue-900">
                Habitación {habitacionSeleccionada.numero}
              </h4>
              <span className={`px-2 py-1 text-xs rounded-full ${
                habitacionSeleccionada.estado === 'disponible' ? 'bg-green-100 text-green-800' :
                habitacionSeleccionada.estado === 'ocupada' ? 'bg-red-100 text-red-800' :
                'bg-yellow-100 text-yellow-800'
              }`}>
                {formateadores.estadoHabitacion(habitacionSeleccionada.estado)}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Tipo:</p>
                <p className="font-medium">{habitacionSeleccionada.tipoLabel}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Capacidad:</p>
                <p className="font-medium">{habitacionSeleccionada.capacidadMaxima} personas</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Tarifa:</p>
                <p className="font-medium">
                  {formateadores.moneda(habitacionSeleccionada.tarifaActual || habitacionSeleccionada.tarifaBase)}/noche
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Tamaño:</p>
                <p className="font-medium">{habitacionSeleccionada.tamano} m²</p>
              </div>
            </div>

            {/* Amenidades */}
            {habitacionSeleccionada.amenidades && habitacionSeleccionada.amenidades.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-gray-600 mb-2">Amenidades:</p>
                <div className="flex flex-wrap gap-2">
                  {habitacionSeleccionada.amenidades.map((amenidad, idx) => (
                    <span key={idx} className="inline-flex items-center px-2 py-1 rounded bg-white border border-gray-200 text-xs">
                      {amenidad.replace(/-/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Acciones */}
            <div className="mt-4 pt-4 border-t border-blue-200 flex justify-end space-x-3">
              <button className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50">
                Ver Detalles
              </button>
              <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                Reservar
              </button>
            </div>
          </div>
        )}

        {/* Estadísticas del piso */}
        <div className="mt-6 grid grid-cols-4 gap-4">
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-900">
              {habitacionesPiso.length}
            </div>
            <div className="text-sm text-gray-600">Habitaciones</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-green-600">
              {habitacionesPiso.filter(h => h.estado === 'disponible').length}
            </div>
            <div className="text-sm text-gray-600">Disponibles</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-red-600">
              {habitacionesPiso.filter(h => h.estado === 'ocupada').length}
            </div>
            <div className="text-sm text-gray-600">Ocupadas</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-blue-600">
              {habitacionesPiso.filter(h => h.estado === 'mantenimiento').length}
            </div>
            <div className="text-sm text-gray-600">Mantenimiento</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MapaHabitaciones