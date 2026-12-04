import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatDateTimeDisplay } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'

export default function AdminUsersPage() {
  const { showToast } = useToast()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest('/admin/users/list.php')
      setUsers(res.data.users || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    let active = true
    apiRequest('/admin/users/list.php')
      .then((res) => {
        if (active) setUsers(res.data.users || [])
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [showToast])

  const toggleStatus = async (u) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active'
    try {
      const res = await apiRequest('/admin/users/status.php', {
        method: 'POST',
        body: { user_id: u.id, status: nextStatus },
      })
      showToast(res.message, 'success')
      loadUsers()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  if (loading) return <LoadingSpinner label="Loading platform accounts..." />

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Contact</th>
              <th>Kitchen / Orders</th>
              <th>Status</th>
              <th>Last Login</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.name}</strong></td>
                <td><span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                <td className="break-anywhere" style={{ fontSize: 13 }}>
                  <div>{u.email}</div>
                  <div style={{ color: 'var(--ink-muted)' }}>{u.phone}</div>
                </td>
                <td className="break-anywhere" style={{ fontSize: 13 }}>
                  {u.kitchen_name ? <div>{u.kitchen_name}</div> : null}
                  <span>{u.orders_count} orders</span>
                </td>
                <td><StatusBadge status={u.status} /></td>
                <td style={{ fontSize: 12.5 }}>{formatDateTimeDisplay(u.last_login_at)}</td>
                <td>
                  {u.role !== 'admin' && (
                    <Button
                      size="sm"
                      variant={u.status === 'active' ? 'danger' : 'success'}
                      onClick={() => toggleStatus(u)}
                    >
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
