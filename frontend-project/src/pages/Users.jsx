import { useState, useEffect } from 'react'
import api from '../api'

function Users() {
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'staff' })
  const [editing, setEditing] = useState(false)
  const [alert, setAlert] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    try {
      const data = await api.get('/api/users')
      setUsers(data)
    } catch (err) {
      showAlert('Failed to load users', 'error')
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
        const payload = { ...form }
        if (!payload.password) delete payload.password
        await api.put(`/api/users/${form.userId}`, payload)
        showAlert('User updated', 'success')
      } else {
        await api.post('/api/auth/register', form)
        showAlert('User registered', 'success')
      }
      setForm({ fullName: '', email: '', password: '', role: 'staff' })
      setShowForm(false)
      setEditing(false)
      fetchUsers()
    } catch (err) {
      showAlert(err.message || 'Operation failed', 'error')
    }
  }

  function handleEdit(user) {
    setForm({ userId: user.userId, fullName: user.fullName, email: user.email, password: '', role: user.role })
    setEditing(true)
    setShowForm(true)
  }

  async function handleDelete(id, name) {
    if (!confirm(`Delete user "${name}"?`)) return
    try {
      await api.del(`/api/users/${id}`)
      showAlert('User deleted', 'success')
      fetchUsers()
    } catch (err) {
      showAlert(err.message || 'Failed to delete', 'error')
    }
  }

  function handleCancel() {
    setForm({ fullName: '', email: '', password: '', role: 'staff' })
    setShowForm(false)
    setEditing(false)
  }

  if (loading) return <div className="loading">Loading users...</div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>User Management</h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(false); setForm({ fullName: '', email: '', password: '', role: 'staff' }) }}>
          + Add User
        </button>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      {showForm && (
        <div className="modal-overlay" onClick={handleCancel}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>{editing ? 'Edit User' : 'Register New User'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input name="fullName" value={form.fullName} onChange={handleChange} required placeholder="Full name" />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input name="email" type="email" value={form.email} onChange={handleChange} required placeholder="email@example.com" />
                </div>
                <div className="form-group">
                  <label>Password {editing ? '(leave blank to keep)' : '*'}</label>
                  <input name="password" type="password" value={form.password} onChange={handleChange} required={!editing} placeholder="••••••••" />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select name="role" value={form.role} onChange={handleChange}>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-success">{editing ? 'Update User' : 'Register User'}</button>
                <button type="button" className="btn btn-outline" onClick={handleCancel}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr><td colSpan="5"><div className="empty-state"><p>No users found</p></div></td></tr>
              ) : (
                users.map(u => (
                  <tr key={u.userId}>
                    <td><strong>{u.fullName}</strong></td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === 'admin' ? 'badge-in' : 'badge-out'}`}>{u.role}</span></td>
                    <td>{u.createdAt || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-warning" onClick={() => handleEdit(u)}>Edit</button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u.userId, u.fullName)}>Del</button>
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

export default Users