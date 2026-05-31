import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import './Navbar.css'

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('sms_user'))
  } catch {
    return null
  }
}

function Navbar() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const user = getUser()
  const isAdmin = user?.role === 'admin'

  const navItems = [
    { path: '/products', label: 'Products', icon: '📦' },
    { path: '/warehouses', label: 'Warehouses', icon: '🏭' },
    { path: '/transactions', label: 'Transactions', icon: '🔄' },
    { path: '/reports', label: 'Reports', icon: '📊' },
  ]

  if (isAdmin) {
    navItems.push({ path: '/users', label: 'Users', icon: '👥' })
  }

  navItems.push({ path: '/logout', label: 'Logout', icon: '🚪' })

  function closeSidebar() {
    setSidebarOpen(false)
  }

  return (
    <>
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={closeSidebar} />
      <nav className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">SMS</div>
          <div className="brand-text">
            <span className="brand-title">StockHub</span>
            <span className="brand-subtitle">Stock Management</span>
          </div>
        </div>

        <div className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item-active' : ''}`
              }
              onClick={closeSidebar}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="sidebar-footer">
          <span>StockHub Ltd © 2026</span>
          <span>Kigali, Rwanda</span>
        </div>
      </nav>

      <div className="topbar">
        <button className="topbar-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
          <span className="hamburger-line" />
          <span className="hamburger-line" />
          <span className="hamburger-line" />
        </button>
        <div className="topbar-title">Stock Management System</div>
        <div className="topbar-user">{user?.fullName || 'User'}</div>
      </div>
    </>
  )
}

export default Navbar
