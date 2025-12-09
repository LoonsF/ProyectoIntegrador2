import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useHotel } from '../../../contextos/HotelContext'
import { reservaService } from '../../../servicios/reservaService'
import { formateadores } from '../../../utils/formateadores'
import { useAuth } from '../../../contextos/AuthContext'
import { FaUser, FaIdCard, FaCreditCard, FaCheckCircle, FaCamera } from 'react-icons/fa'
import toast from 'react-hot-toast'

const CheckIn = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { hacerCheckIn } = useHotel()
  const { user } = useAuth()
  const [reserva, setReserva] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)
  const [datosCheckIn, setDatosCheckIn] = useState({
    documentosVerificados: ['identificacion'],
    depositoGarantia: 0,
    metodoPagoDeposito: 'efectivo'
  })

  useEffect(() => {
    cargarReserva()
  }, [id])

  const cargarReserva = async () => {
    try {
      setCargando(true)
      const data = await reservaService.getById(id)
      setReserva(data)
      
      // Calcular depósito sugerido (30% del total)
      const depositoSugerido = data.total * 0.3
      setDatosCheckIn(prev => ({
        ...prev,
        depositoGarantia: depositoSugerido
      }))
    } catch (error) {
      toast.error('Error al cargar la reserva')
      navigate('/reservas')
    } finally {
      setCargando(false)
    }
  }

  const handleDocumentoChange = (documento) => {
    setDatosCheckIn(prev => {
      const documentos = [...prev.documentosVerificados]
      const index = documentos.indexOf(documento)
      
      if (index > -1) {
        documentos.splice(index, 1)
      } else {
        documentos.push(documento)
      }
      
      return { ...prev, documentosVerificados: documentos }
    })
  }

  const manejarSubmit = async (e) => {
    e.preventDefault()
    
    if (!datosCheckIn.documentosVerificados.includes('identificacion')) {
      toast.error('Debe verificar al menos la identificación')
      return
    }

    try {
      setProcesando(true)
      await hacerCheckIn(id, {
        ...datosCheckIn,
        recibidoPor: user.id
      })
      toast.success('Check-in realizado exitosamente')
      navigate('/reservas')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al realizar check-in')
    } finally {
      setProcesando(false)
    }
  }

  if (cargando) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (!reserva) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Reserva no encontrada</h3>
        <p className="mt-2 text-sm text-gray-500">La reserva que buscas no existe o ha sido eliminada.</p>
      </div>
    )
  }

  if (!reserva.puedeCheckIn) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Esta reserva no puede realizar check-in en este momento.
                Estado actual: <span className="font-medium">{formateadores.estadoReserva(reserva.estado)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Check-in</h1>
        <p className="text-gray-600">Complete el proceso de check-in para la reserva</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Información de la Reserva */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Información de la Reserva</h2>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-sm text-gray-500">Código de Reserva</p>
                  <p className="font-medium text-lg">{reserva.codigoReserva}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Huésped Principal</p>
                  <div className="flex items-center mt-1">
                    <FaUser className="h-4 w-4 text-gray-400 mr-2" />
                    <p className="font-medium">{reserva.huespedPrincipalInfo?.nombreCompleto}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-sm text-gray-500">Fechas</p>
                  <p className="font-medium">
                    {formateadores.fecha(reserva.fechaEntrada)} - {formateadores.fecha(reserva.fechaSalida)}
                  </p>
                  <p className="text-sm text-gray-500">{reserva.noches} noches</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Habitaciones</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {reserva.habitaciones?.map((hab, idx) => (
                      <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                        {hab.habitacion?.numero}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500">Total de la Reserva</p>
                  <p className="text-2xl font-bold">{formateadores.moneda(reserva.total)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Anticipo Pagado</p>
                  <p className="text-lg font-medium">
                    {formateadores.moneda(reserva.anticipoPagado || 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Formulario de Check-in */}
          <div className="mt-6 bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Proceso de Check-in</h2>
            </div>
            
            <form onSubmit={manejarSubmit} className="p-6">
              {/* Documentos Verificados */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  <FaIdCard className="inline mr-2" />
                  Documentos Verificados
                </label>
                <div className="space-y-3">
                  {[
                    { id: 'identificacion', label: 'Identificación Oficial' },
                    { id: 'tarjeta-credito', label: 'Tarjeta de Crédito' },
                    { id: 'reserva', label: 'Confirmación de Reserva' },
                    { id: 'vacunacion', label: 'Comprobante de Vacunación (si aplica)' }
                  ].map((doc) => (
                    <label key={doc.id} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={datosCheckIn.documentosVerificados.includes(doc.id)}
                        onChange={() => handleDocumentoChange(doc.id)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-3 text-sm text-gray-700">{doc.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Depósito de Garantía */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  <FaCreditCard className="inline mr-2" />
                  Depósito de Garantía
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Monto</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-gray-500 sm:text-sm">$</span>
                      </div>
                      <input
                        type="number"
                        value={datosCheckIn.depositoGarantia}
                        onChange={(e) => setDatosCheckIn(prev => ({
                          ...prev,
                          depositoGarantia: parseFloat(e.target.value) || 0
                        }))}
                        className="pl-7 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Método de Pago</label>
                    <select
                      value={datosCheckIn.metodoPagoDeposito}
                      onChange={(e) => setDatosCheckIn(prev => ({
                        ...prev,
                        metodoPagoDeposito: e.target.value
                      }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="efectivo">Efectivo</option>
                      <option value="tarjeta-credito">Tarjeta de Crédito</option>
                      <option value="tarjeta-debito">Tarjeta de Débito</option>
                    </select>
                  </div>
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  Depósito sugerido: {formateadores.moneda(reserva.total * 0.3)} (30% del total)
                </p>
              </div>

              {/* Firma Digital (simulada) */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  <FaCamera className="inline mr-2" />
                  Firma Digital del Huésped
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <p className="text-gray-500 mb-4">Área para firma digital o captura de huella</p>
                  <button
                    type="button"
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Capturar Firma
                  </button>
                </div>
              </div>

              {/* Botón de Check-in */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={procesando}
                  className="px-6 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {procesando ? (
                    <>
                      <div className="loading-spinner inline-block mr-2"></div>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <FaCheckCircle className="inline mr-2" />
                      Completar Check-in
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Panel Lateral - Instrucciones */}
        <div>
          <div className="bg-blue-50 rounded-lg p-6 mb-6">
            <h3 className="font-medium text-blue-900 mb-4">Instrucciones para Check-in</h3>
            <ul className="space-y-3 text-sm text-blue-800">
              <li className="flex items-start">
                <FaCheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <span>Verificar identificación del huésped</span>
              </li>
              <li className="flex items-start">
                <FaCheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <span>Confirmar datos de la tarjeta de crédito</span>
              </li>
              <li className="flex items-start">
                <FaCheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <span>Recibir depósito de garantía</span>
              </li>
              <li className="flex items-start">
                <FaCheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <span>Entregar llaves o tarjetas de acceso</span>
              </li>
              <li className="flex items-start">
                <FaCheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <span>Explicar políticas del hotel</span>
              </li>
            </ul>
          </div>

          {/* Información del Huésped */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-medium text-gray-900 mb-4">Información del Huésped</h3>
            {reserva.huespedPrincipalInfo && (
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Nombre Completo</p>
                  <p className="font-medium">{reserva.huespedPrincipalInfo.nombreCompleto}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium">{reserva.huespedPrincipalInfo.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Teléfono</p>
                  <p className="font-medium">{reserva.huespedPrincipalInfo.telefono}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Documento</p>
                  <p className="font-medium">
                    {formateadores.documento(
                      reserva.huespedPrincipalInfo.tipoDocumento,
                      reserva.huespedPrincipalInfo.numeroDocumento
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Categoría del huésped */}
            {reserva.huespedPrincipalInfo?.estadisticas?.categoria && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-500">Categoría del Huésped</p>
                <span className={`inline-block px-2 py-1 text-xs rounded mt-1 ${
                  reserva.huespedPrincipalInfo.estadisticas.categoria === 'diamante' ? 'bg-purple-100 text-purple-800' :
                  reserva.huespedPrincipalInfo.estadisticas.categoria === 'platino' ? 'bg-blue-100 text-blue-800' :
                  reserva.huespedPrincipalInfo.estadisticas.categoria === 'oro' ? 'bg-yellow-100 text-yellow-800' :
                  reserva.huespedPrincipalInfo.estadisticas.categoria === 'plata' ? 'bg-gray-100 text-gray-800' :
                  'bg-orange-100 text-orange-800'
                }`}>
                  {reserva.huespedPrincipalInfo.estadisticas.categoria.toUpperCase()}
                </span>
                <p className="text-xs text-gray-500 mt-1">
                  {reserva.huespedPrincipalInfo.estadisticas.totalEstancias} estancias previas
                </p>
              </div>
            )}
          </div>

          {/* Recepcionista */}
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h3 className="font-medium text-gray-900 mb-4">Recepcionista</h3>
            <div className="flex items-center">
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                <span className="font-semibold text-blue-600">
                  {user?.nombres?.charAt(0) || 'R'}
                </span>
              </div>
              <div className="ml-3">
                <p className="font-medium">{user?.nombreCompleto}</p>
                <p className="text-sm text-gray-500">{user?.rol}</p>
              </div>
            </div>
            <p className="text-sm text-gray-500 mt-4">
              Fecha y hora: {new Date().toLocaleString('es-MX')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CheckIn