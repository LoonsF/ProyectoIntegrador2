import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contextos/AuthContext'
import { HotelProvider } from './contextos/HotelContext'
import Login from './paginas/Login'
import PanelPrincipal from './paginas/PanelPrincipal'
import Reservas from './paginas/Reservas'
import Habitaciones from './paginas/Habitaciones'
import Huespedes from './paginas/Huespedes'
import Reportes from './paginas/Reportes'
import PrivateRoute from './componentes/autenticacion/PrivateRoute'
import PublicRoute from './componentes/autenticacion/PublicRoute'

function App() {
  return (
    <Router>
      <AuthProvider>
        <HotelProvider>
          <Routes>
            <Route path="/login" element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } />
            
            <Route path="/" element={
              <PrivateRoute>
                <PanelPrincipal />
              </PrivateRoute>
            } />
            
            <Route path="/reservas" element={
              <PrivateRoute>
                <Reservas />
              </PrivateRoute>
            } />
            
            <Route path="/habitaciones" element={
              <PrivateRoute>
                <Habitaciones />
              </PrivateRoute>
            } />
            
            <Route path="/huespedes" element={
              <PrivateRoute>
                <Huespedes />
              </PrivateRoute>
            } />
            
            <Route path="/reportes" element={
              <PrivateRoute>
                <Reportes />
              </PrivateRoute>
            } />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HotelProvider>
      </AuthProvider>
    </Router>
  )
}

export default App