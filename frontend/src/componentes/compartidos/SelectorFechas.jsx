import React, { useState } from 'react'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css"
import { FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa'

const SelectorFechas = ({
  inicio,
  fin,
  onChange,
  minDate = null,
  maxDate = null,
  mesesAtras = 3,
  mesesAdelante = 12,
  mostrarRangosRapidos = true,
  className = ''
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false)

  const rangosRapidos = [
    { label: 'Hoy', getDates: () => {
      const hoy = new Date()
      return { inicio: hoy, fin: hoy }
    }},
    { label: 'Esta semana', getDates: () => {
      const hoy = new Date()
      const inicioSemana = new Date(hoy.setDate(hoy.getDate() - hoy.getDay()))
      const finSemana = new Date(hoy.setDate(hoy.getDate() + 6))
      return { inicio: inicioSemana, fin: finSemana }
    }},
    { label: 'Este mes', getDates: () => {
      const hoy = new Date()
      const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
      const finMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
      return { inicio: inicioMes, fin: finMes }
    }},
    { label: 'Últimos 7 días', getDates: () => {
      const hoy = new Date()
      const hace7Dias = new Date(hoy.setDate(hoy.getDate() - 6))
      return { inicio: hace7Dias, fin: new Date() }
    }},
    { label: 'Últimos 30 días', getDates: () => {
      const hoy = new Date()
      const hace30Dias = new Date(hoy.setDate(hoy.getDate() - 29))
      return { inicio: hace30Dias, fin: new Date() }
    }},
    { label: 'Próximos 7 días', getDates: () => {
      const hoy = new Date()
      const en7Dias = new Date(hoy.setDate(hoy.getDate() + 7))
      return { inicio: new Date(), fin: en7Dias }
    }}
  ]

  const manejarCambioFechas = (fechas) => {
    const [inicio, fin] = fechas
    onChange(inicio, fin)
  }

  const aplicarRangoRapido = (rango) => {
    const { inicio: nuevaInicio, fin: nuevaFin } = rango.getDates()
    onChange(nuevaInicio, nuevaFin)
  }

  const avanzarMes = () => {
    const nuevaInicio = new Date(inicio)
    nuevaInicio.setMonth(nuevaInicio.getMonth() + 1)
    const nuevaFin = new Date(fin)
    nuevaFin.setMonth(nuevaFin.getMonth() + 1)
    onChange(nuevaInicio, nuevaFin)
  }

  const retrocederMes = () => {
    const nuevaInicio = new Date(inicio)
    nuevaInicio.setMonth(nuevaInicio.getMonth() - 1)
    const nuevaFin = new Date(fin)
    nuevaFin.setMonth(nuevaFin.getMonth() - 1)
    onChange(nuevaInicio, nuevaFin)
  }

  const formatearFecha = (fecha) => {
    if (!fecha) return ''
    return fecha.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center space-x-2">
        {/* Botón para retroceder mes */}
        <button
          onClick={retrocederMes}
          className="p-2 border border-gray-300 rounded-md hover:bg-gray-50"
          title="Mes anterior"
        >
          <FaChevronLeft className="h-4 w-4 text-gray-600" />
        </button>

        {/* Selector principal */}
        <div className="flex-1">
          <div
            onClick={() => setShowDatePicker(!showDatePicker)}
            className="flex items-center justify-between p-3 border border-gray-300 rounded-md cursor-pointer hover:border-blue-500"
          >
            <div className="flex items-center space-x-2">
              <FaCalendarAlt className="h-5 w-5 text-gray-400" />
              <div className="text-sm">
                <span className="font-medium text-gray-900">
                  {formatearFecha(inicio)}
                </span>
                <span className="mx-2 text-gray-400">→</span>
                <span className="font-medium text-gray-900">
                  {formatearFecha(fin)}
                </span>
              </div>
            </div>
            <span className="text-sm text-gray-500">
              {Math.ceil((fin - inicio) / (1000 * 60 * 60 * 24))} días
            </span>
          </div>
        </div>

        {/* Botón para avanzar mes */}
        <button
          onClick={avanzarMes}
          className="p-2 border border-gray-300 rounded-md hover:bg-gray-50"
          title="Mes siguiente"
        >
          <FaChevronRight className="h-4 w-4 text-gray-600" />
        </button>
      </div>

      {/* DatePicker y rangos rápidos */}
      {showDatePicker && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowDatePicker(false)}
          />
          <div className="absolute z-20 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 p-4">
            <div className="flex space-x-4">
              {/* Rangos rápidos */}
              {mostrarRangosRapidos && (
                <div className="w-48">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Rangos rápidos</h4>
                  <div className="space-y-2">
                    {rangosRapidos.map((rango, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          aplicarRangoRapido(rango)
                          setShowDatePicker(false)
                        }}
                        className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded"
                      >
                        {rango.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* DatePicker */}
              <div>
                <DatePicker
                  selected={inicio}
                  onChange={manejarCambioFechas}
                  startDate={inicio}
                  endDate={fin}
                  selectsRange
                  inline
                  monthsShown={2}
                  minDate={minDate || new Date(new Date().setMonth(new Date().getMonth() - mesesAtras))}
                  maxDate={maxDate || new Date(new Date().setMonth(new Date().getMonth() + mesesAdelante))}
                  locale="es"
                  dateFormat="dd/MM/yyyy"
                />
              </div>
            </div>

            {/* Fechas seleccionadas */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-gray-600">Seleccionado:</span>
                  <span className="ml-2 font-medium">
                    {formatearFecha(inicio)} - {formatearFecha(fin)}
                  </span>
                </div>
                <button
                  onClick={() => setShowDatePicker(false)}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Información del rango */}
      <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
        <span>
          {inicio && fin ? (
            <>
              {Math.ceil((fin - inicio) / (1000 * 60 * 60 * 24))} días seleccionados
            </>
          ) : (
            'Seleccione un rango de fechas'
          )}
        </span>
        <span>
          {inicio?.toLocaleDateString('es-MX', { weekday: 'long' })} -{' '}
          {fin?.toLocaleDateString('es-MX', { weekday: 'long' })}
        </span>
      </div>
    </div>
  )
}

export default SelectorFechas