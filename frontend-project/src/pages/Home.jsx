import { Link } from 'react-router-dom'
import './Home.css'

function Home() {
  return (
    <div className="landing">
      <div className="landing-hero">
        <div className="hero-badge">StockHub Ltd — Kigali, Rwanda</div>
        <h1 className="hero-title">Welcome to Stock Management System</h1>
        <p className="hero-subtitle">
          Efficiently manage your stock inventory, track movements, and generate reports.
        </p>
        <div className="hero-actions">
          <Link to="/login" className="btn btn-primary btn-lg">Go to Login</Link>
        </div>
      </div>
      <div className="landing-footer">
        <p>&copy; 2026 StockHub Ltd. All rights reserved. Kigali, Rwanda</p>
      </div>
    </div>
  )
}

export default Home
