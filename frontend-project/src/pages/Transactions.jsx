import { useState, useEffect } from 'react'
import api from '../api'

const emptyTxn = {
  transactionDate: new Date().toISOString().split('T')[0],
  quantityMoved: '',
  transactionType: 'IN',
  productCode: '',
  warehouseCode: ''
}

function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [products, setProducts] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyTxn)
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [alert, setAlert] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    try {
      const [txns, prods, whs] = await Promise.all([
        api.get('/api/transactions'),
        api.get('/api/products'),
        api.get('/api/warehouses')
      ])
      setTransactions(txns)
      setProducts(prods)
      setWarehouses(whs)
    } catch (err) {
      showAlert('Failed to load data', 'error')
    } finally {
      setLoading(false)
    }
  }

  function showAlert(msg, type) {
    setAlert({ msg, type })
    setTimeout(() => setAlert(null), 3000)
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        quantityMoved: Number(form.quantityMoved)
      }
      if (editing) {
        await api.put(`/api/transactions/${form.transactionId}`, payload)
        showAlert('Transaction updated successfully', 'success')
      } else {
        await api.post('/api/transactions', payload)
        showAlert('Transaction recorded successfully', 'success')
      }
      setForm(emptyTxn)
      setShowForm(false)
      setEditing(false)
      fetchAll()
    } catch (err) {
      showAlert(err.message || 'Transaction failed', 'error')
    }
  }

  function handleEdit(txn) {
    setForm({
      transactionId: txn.transactionId,
      transactionDate: txn.transactionDate,
      quantityMoved: txn.quantityMoved,
      transactionType: txn.transactionType,
      productCode: txn.productCode,
      warehouseCode: txn.warehouseCode
    })
    setEditing(true)
    setShowForm(true)
  }

  async function handleDelete(id) {
    if (!confirm('Delete this transaction? Stock will be adjusted.')) return
    try {
      await api.del(`/api/transactions/${id}`)
      showAlert('Transaction deleted', 'success')
      fetchAll()
    } catch (err) {
      showAlert('Failed to delete', 'error')
    }
  }

  const filtered = transactions.filter(t =>
    !search ||
    t.productCode?.toLowerCase().includes(search.toLowerCase()) ||
    t.productName?.toLowerCase().includes(search.toLowerCase()) ||
    t.warehouseName?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="loading">Loading transactions...</div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Stock Transactions</h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(false); setForm(emptyTxn) }}>
          + New Transaction
        </button>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>{editing ? 'Edit Stock Transaction' : 'Record Stock Transaction'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Transaction Date *</label>
                  <input name="transactionDate" type="date" value={form.transactionDate} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Transaction Type *</label>
                  <select name="transactionType" value={form.transactionType} onChange={handleChange} required>
                    <option value="IN">Stock In (Receive)</option>
                    <option value="OUT">Stock Out (Dispatch)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Product *</label>
                  <select name="productCode" value={form.productCode} onChange={handleChange} required>
                    <option value="">-- Select Product --</option>
                    {products.map(p => (
                      <option key={p.productCode} value={p.productCode}>
                        {p.productCode} - {p.productName} (Stock: {p.quantityInStock})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Warehouse *</label>
                  <select name="warehouseCode" value={form.warehouseCode} onChange={handleChange} required>
                    <option value="">-- Select Warehouse --</option>
                    {warehouses.map(w => (
                      <option key={w.warehouseCode} value={w.warehouseCode}>
                        {w.warehouseCode} - {w.warehouseName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Quantity *</label>
                  <input name="quantityMoved" type="number" min="1" value={form.quantityMoved} onChange={handleChange} required placeholder="Quantity" />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-success">{editing ? 'Update Transaction' : 'Record Transaction'}</button>
                <button type="button" className="btn btn-outline" onClick={() => { setShowForm(false); setEditing(false); setForm(emptyTxn) }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="filter-bar">
          <input placeholder="Search by product or warehouse..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Date</th>
                <th>Type</th>
                <th>Product</th>
                <th>Warehouse</th>
                <th>Quantity</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7"><div className="empty-state"><p>No transactions found</p></div></td></tr>
              ) : (
                filtered.map(t => (
                  <tr key={t.transactionId}>
                    <td>#{t.transactionId}</td>
                    <td>{t.transactionDate}</td>
                    <td>
                      <span className={`badge ${t.transactionType === 'IN' ? 'badge-in' : 'badge-out'}`}>
                        {t.transactionType === 'IN' ? 'STOCK IN' : 'STOCK OUT'}
                      </span>
                    </td>
                    <td>{t.productName || t.productCode || '-'}</td>
                    <td>{t.warehouseName || t.warehouseCode || '-'}</td>
                    <td><strong>{t.quantityMoved}</strong></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-warning" onClick={() => handleEdit(t)}>Edit</button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(t.transactionId)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Transactions
