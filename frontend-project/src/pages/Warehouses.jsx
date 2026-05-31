import { useState, useEffect } from 'react'
import api from '../api'

const emptyWarehouse = { warehouseCode: '', warehouseName: '', warehouseLocation: '' }

function Warehouses() {
  const [warehouses, setWarehouses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyWarehouse)
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [alert, setAlert] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchWarehouses() }, [])

  async function fetchWarehouses() {
    try {
      const data = await api.get('/api/warehouses')
      setWarehouses(data)
    } catch (err) {
      showAlert('Failed to load warehouses', 'error')
    } finally {
      setLoading(false)
    }
  }

  function showAlert(msg, type) {
    setAlert({ msg, type })
    setTimeout(() => setAlert(null), 3000)
  }

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/api/warehouses/${form.warehouseCode}`, form)
        showAlert('Warehouse updated', 'success')
      } else {
        await api.post('/api/warehouses', form)
        showAlert('Warehouse added', 'success')
      }
      setForm(emptyWarehouse)
      setShowForm(false)
      setEditing(false)
      fetchWarehouses()
    } catch (err) {
      showAlert(err.message || 'Operation failed', 'error')
    }
  }

  function handleEdit(wh) {
    setForm({ ...wh })
    setEditing(true)
    setShowForm(true)
  }

  async function handleDelete(code) {
    if (!confirm('Delete this warehouse?')) return
    try {
      await api.del(`/api/warehouses/${code}`)
      showAlert('Warehouse deleted', 'success')
      fetchWarehouses()
    } catch (err) {
      showAlert('Failed to delete', 'error')
    }
  }

  function handleCancel() {
    setForm(emptyWarehouse); setShowForm(false); setEditing(false)
  }

  const filtered = warehouses.filter(w =>
    !search ||
    w.warehouseCode?.toLowerCase().includes(search.toLowerCase()) ||
    w.warehouseName?.toLowerCase().includes(search.toLowerCase()) ||
    w.warehouseLocation?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="loading">Loading warehouses...</div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Warehouses</h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(false); setForm(emptyWarehouse) }}>
          + Add Warehouse
        </button>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      {showForm && (
        <div className="modal-overlay" onClick={handleCancel}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>{editing ? 'Edit Warehouse' : 'Add New Warehouse'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Warehouse Code *</label>
                  <input name="warehouseCode" value={form.warehouseCode} onChange={handleChange} required disabled={editing} placeholder="e.g. WH001" />
                </div>
                <div className="form-group">
                  <label>Warehouse Name *</label>
                  <input name="warehouseName" value={form.warehouseName} onChange={handleChange} required placeholder="Warehouse name" />
                </div>
                <div className="form-group">
                  <label>Location</label>
                  <input name="warehouseLocation" value={form.warehouseLocation} onChange={handleChange} placeholder="e.g. Kigali" />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-success">{editing ? 'Update' : 'Save'}</button>
                <button type="button" className="btn btn-outline" onClick={handleCancel}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="filter-bar">
          <input placeholder="Search warehouses..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="4"><div className="empty-state"><p>No warehouses found</p></div></td></tr>
              ) : (
                filtered.map(w => (
                  <tr key={w.warehouseCode}>
                    <td><strong>{w.warehouseCode}</strong></td>
                    <td>{w.warehouseName}</td>
                    <td>{w.warehouseLocation || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-warning" onClick={() => handleEdit(w)}>Edit</button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(w.warehouseCode)}>Del</button>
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

export default Warehouses
