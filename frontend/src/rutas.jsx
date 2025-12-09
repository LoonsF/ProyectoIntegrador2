import { Navigate } from 'react-router-dom'
import PanelPrincipal from './paginas/PanelPrincipal'
import Reservas from './paginas/Reservas'
import Habitaciones from './paginas/Habitaciones'
import Huespedes from './paginas/Huespedes'
import Reportes from './paginas/Reportes'
import Login from './paginas/Login'

export const rutasPublicas = [
  {
    path: '/login',
    element: <Login />
  }
]

export const rutasPrivadas = [
  {
    path: '/',
    element: <PanelPrincipal />,
    title: 'Dashboard',
    icon: 'dashboard'
  },
  {
    path: '/reservas',
    element: <Reservas />,
    title: 'Reservas',
    icon: 'calendar'
  },
  {
    path: '/habitaciones',
    element: <Habitaciones />,
    title: 'Habitaciones',
    icon: 'bed'
  },
  {
    path: '/huespedes',
    element: <Huespedes />,
    title: 'Huéspedes',
    icon: 'users'
  },
  {
    path: '/reportes',
    element: <Reportes />,
    title: 'Reportes',
    icon: 'chart'
  }
]