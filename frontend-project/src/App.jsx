import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Home from './pages/Home'
import Products from './pages/Products'
import Warehouses from './pages/Warehouses'
import Transactions from './pages/Transactions'
import Reports from './pages/Reports'
import Users from './pages/Users'
import './App.css'

function isLoggedIn() {
  return !!localStorage.getItem('sms_token')
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('sms_user'))
  } catch {
    return null
  }
}

function ProtectedRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />
  }
  return (
    <>
      <Navbar />
      <main className="main-content">{children}</main>
    </>
  )
}

function AdminRoute({ children }) {
  const user = getUser()
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />
  }
  if (user?.role !== 'admin') {
    return <Navigate to="/products" replace />
  }
  return (
    <>
      <Navbar />
      <main className="main-content">{children}</main>
    </>
  )
}

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/products" element={<ProtectedRoute><Products /></ProtectedRoute>} />
        <Route path="/warehouses" element={<ProtectedRoute><Warehouses /></ProtectedRoute>} />
        <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
        <Route path="/users" element={<AdminRoute><Users /></AdminRoute>} />
        <Route path="/logout" element={<Logout />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

function Logout() {
  localStorage.removeItem('sms_token')
  localStorage.removeItem('sms_user')
  return <Navigate to="/" replace />
}

export default App
