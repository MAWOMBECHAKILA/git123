import { useState, useEffect } from 'react'
import api from '../api'

const emptyProduct = {
  productCode: '', productName: '', category: '', quantityInStock: 0,
  unitPrice: '', supplierName: '', dateReceived: ''
}

function Products() {
  const [products, setProducts] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyProduct)
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [alert, setAlert] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchProducts() }, [])

  async function fetchProducts() {
    try {
      const data = await api.get('/api/products')
      setProducts(data)
    } catch (err) {
      showAlert('Failed to load products', 'error')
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
      if (editing) {
        await api.put(`/api/products/${form.productCode}`, form)
        showAlert('Product updated successfully', 'success')
      } else {
        await api.post('/api/products', form)
        showAlert('Product added successfully', 'success')
      }
      setForm(emptyProduct)
      setShowForm(false)
      setEditing(false)
      fetchProducts()
    } catch (err) {
      showAlert(err.message || 'Operation failed', 'error')
    }
  }

  function handleEdit(product) {
    setForm({ ...product })
    setEditing(true)
    setShowForm(true)
  }

  async function handleDelete(code) {
    if (!confirm('Are you sure you want to delete this product?')) return
    try {
      await api.del(`/api/products/${code}`)
      showAlert('Product deleted', 'success')
      fetchProducts()
    } catch (err) {
      showAlert('Failed to delete product', 'error')
    }
  }

  function handleCancel() {
    setForm(emptyProduct)
    setShowForm(false)
    setEditing(false)
  }

  const filtered = products.filter(p =>
    !search || p.productCode?.toLowerCase().includes(search.toLowerCase()) ||
    p.productName?.toLowerCase().includes(search.toLowerCase()) ||
    p.category?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="loading">Loading products...</div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Products</h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(false); setForm(emptyProduct) }}>
          + Add Product
        </button>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      {showForm && (
        <div className="modal-overlay" onClick={handleCancel}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>{editing ? 'Edit Product' : 'Add New Product'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Product Code *</label>
                  <input name="productCode" value={form.productCode} onChange={handleChange} required disabled={editing} placeholder="e.g. PRD001" />
                </div>
                <div className="form-group">
                  <label>Product Name *</label>
                  <input name="productName" value={form.productName} onChange={handleChange} required placeholder="Product name" />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <input name="category" value={form.category} onChange={handleChange} placeholder="e.g. Electronics" />
                </div>
                <div className="form-group">
                  <label>Quantity in Stock</label>
                  <input name="quantityInStock" type="number" min="0" value={form.quantityInStock} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Unit Price</label>
                  <input name="unitPrice" type="number" step="0.01" min="0" value={form.unitPrice} onChange={handleChange} placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label>Supplier Name</label>
                  <input name="supplierName" value={form.supplierName} onChange={handleChange} placeholder="Supplier" />
                </div>
                <div className="form-group">
                  <label>Date Received</label>
                  <input name="dateReceived" type="date" value={form.dateReceived} onChange={handleChange} />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-success">
                  {editing ? 'Update Product' : 'Save Product'}
                </button>
                <button type="button" className="btn btn-outline" onClick={handleCancel}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="filter-bar">
          <input placeholder="Search by code, name, or category..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>Qty in Stock</th>
                <th>Unit Price</th>
                <th>Total Value</th>
                <th>Supplier</th>
                <th>Date Received</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="9"><div className="empty-state"><p>No products found</p></div></td></tr>
              ) : (
                filtered.map(p => (
                  <tr key={p.productCode}>
                    <td><strong>{p.productCode}</strong></td>
                    <td>{p.productName}</td>
                    <td>{p.category || '-'}</td>
                    <td>
                      {p.quantityInStock}
                      {p.quantityInStock <= 10 && <span className="badge badge-low" style={{ marginLeft: 8 }}>Low</span>}
                    </td>
                    <td>{p.unitPrice ? `${Number(p.unitPrice).toLocaleString()} RWF` : '-'}</td>
                    <td>{p.unitPrice ? `${Number(p.quantityInStock * p.unitPrice).toLocaleString()} RWF` : '-'}</td>
                    <td>{p.supplierName || '-'}</td>
                    <td>{p.dateReceived || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-warning" onClick={() => handleEdit(p)}>Edit</button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p.productCode)}>Del</button>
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

export default Products
