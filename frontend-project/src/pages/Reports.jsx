import { useState, useEffect, useRef } from 'react'
import api from '../api'

function Reports() {
  const [summary, setSummary] = useState(null)
  const [stockLevels, setStockLevels] = useState([])
  const [transactions, setTransactions] = useState([])
  const [activeTab, setActiveTab] = useState('summary')
  const [loading, setLoading] = useState(true)
  const [alert, setAlert] = useState(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const movementsRef = useRef(null)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    try {
      const [sum, levels] = await Promise.all([
        api.get('/api/reports/summary'),
        api.get('/api/reports/stock-levels'),
      ])
      setSummary(sum)
      setStockLevels(levels)
      await fetchMovements()
    } catch (err) {
      setAlert('Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  async function fetchMovements() {
    try {
      let path = '/api/reports/stock-movements'
      const params = []
      if (startDate) params.push(`startDate=${startDate}`)
      if (endDate) params.push(`endDate=${endDate}`)
      if (params.length) path += '?' + params.join('&')
      const txns = await api.get(path)
      setTransactions(txns)
    } catch (err) {
      setAlert('Failed to load movements')
    }
  }

  function handleFilter() {
    fetchMovements()
  }

  function formatMoney(val) {
    if (!val && val !== 0) return '-'
    return `${Number(val).toLocaleString()} RWF`
  }

  function exportCSV(type) {
    let data, filename, headers, rows
    if (type === 'stock-levels') {
      data = stockLevels
      filename = 'stock_levels_report.csv'
      headers = ['Product Code', 'Product Name', 'Category', 'Quantity', 'Unit Price', 'Total Value', 'Supplier']
      rows = data.map(p => [p.productCode, p.productName, p.category, p.quantityInStock, p.unitPrice || 0, p.totalValue || 0, p.supplierName || ''])
    } else {
      data = transactions
      filename = 'stock_movements_report.csv'
      headers = ['Date', 'Type', 'Product', 'Warehouse', 'Quantity']
      rows = data.map(t => [t.transactionDate, t.transactionType, t.productName || t.productCode, t.warehouseName || t.warehouseCode, t.quantityMoved])
    }
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="loading">Loading reports...</div>

  const tabs = [
    { id: 'summary', label: 'Dashboard Summary' },
    { id: 'stock-levels', label: 'Stock Levels' },
    { id: 'movements', label: 'Stock Movements' },
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Reports</h1>
        <button className="btn btn-primary" onClick={fetchAll}>Refresh Data</button>
      </div>

      {alert && <div className="alert alert-error">{alert}</div>}

      <div className="card" style={{ padding: '8px' }}>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'summary' && summary && (
        <>
          <div className="summary-cards">
            <div className="summary-card summary-products">
              <div className="label">Total Products</div>
              <div className="number">{summary.totalProducts}</div>
              <div style={{ fontSize: 13, color: 'var(--text-light)' }}>
                {summary.lowStockItems} items low in stock
              </div>
            </div>
            <div className="summary-card summary-warehouses">
              <div className="label">Total Warehouses</div>
              <div className="number">{summary.totalWarehouses}</div>
            </div>
            <div className="summary-card summary-transactions">
              <div className="label">Total Transactions</div>
              <div className="number">{summary.totalTransactions}</div>
              <div style={{ fontSize: 13, color: 'var(--text-light)' }}>
                In: {summary.totalStockIn} | Out: {summary.totalStockOut}
              </div>
            </div>
            <div className="summary-card summary-value">
              <div className="label">Total Stock Value</div>
              <div className="number">{formatMoney(summary.totalStockValue)}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2>Quick Overview</h2>
            </div>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{summary.lowStockItems}</div>
                <div className="stat-label">Low Stock Items (≤10)</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{summary.totalStockIn}</div>
                <div className="stat-label">Total Units Received</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{summary.totalStockOut}</div>
                <div className="stat-label">Total Units Dispatched</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{summary.totalProducts}</div>
                <div className="stat-label">Registered Products</div>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'stock-levels' && (
        <div className="card">
          <div className="card-header">
            <h2>Stock Level Report</h2>
            <button className="btn btn-sm btn-primary" onClick={() => exportCSV('stock-levels')}>Export CSV</button>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Qty in Stock</th>
                  <th>Unit Price</th>
                  <th>Total Value</th>
                  <th>Supplier</th>
                </tr>
              </thead>
              <tbody>
                {stockLevels.length === 0 ? (
                  <tr><td colSpan="7"><div className="empty-state"><p>No stock data available</p></div></td></tr>
                ) : (
                  stockLevels.map(p => (
                    <tr key={p.productCode}>
                      <td><strong>{p.productCode}</strong></td>
                      <td>{p.productName}</td>
                      <td>{p.category || '-'}</td>
                      <td>
                        {p.quantityInStock}
                        {p.quantityInStock <= 10 && <span className="badge badge-low" style={{ marginLeft: 8 }}>Low</span>}
                      </td>
                      <td>{formatMoney(p.unitPrice)}</td>
                      <td>{formatMoney(p.totalValue)}</td>
                      <td>{p.supplierName || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'movements' && (
        <div className="card">
          <div className="card-header">
            <h2>Stock Movement Report</h2>
            <button className="btn btn-sm btn-primary" onClick={() => exportCSV('movements')}>Export CSV</button>
          </div>
          <div className="filter-bar">
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="Start date" style={{ maxWidth: 180 }} />
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="End date" style={{ maxWidth: 180 }} />
            <button className="btn btn-sm btn-primary" onClick={handleFilter}>Filter</button>
            {(startDate || endDate) && <button className="btn btn-sm btn-outline" onClick={() => { setStartDate(''); setEndDate(''); fetchMovements() }}>Clear</button>}
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Product</th>
                  <th>Warehouse</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr><td colSpan="5"><div className="empty-state"><p>No movements recorded</p></div></td></tr>
                ) : (
                  transactions.map(t => (
                    <tr key={t.transactionId}>
                      <td>{t.transactionDate}</td>
                      <td>
                        <span className={`badge ${t.transactionType === 'IN' ? 'badge-in' : 'badge-out'}`}>
                          {t.transactionType === 'IN' ? 'IN' : 'OUT'}
                        </span>
                      </td>
                      <td>{t.productName || t.productCode || '-'}</td>
                      <td>{t.warehouseName || t.warehouseCode || '-'}</td>
                      <td><strong>{t.quantityMoved}</strong></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Reports
