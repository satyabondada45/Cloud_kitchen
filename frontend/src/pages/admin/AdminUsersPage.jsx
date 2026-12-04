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
        <table className="data-table responsive-cards">
          <thead>
            <tr>
              <th style={{ width: '15%' }}>Name</th>
              <th style={{ width: '11%' }}>Role</th>
              <th style={{ width: '23%' }}>Contact</th>
              <th style={{ width: '18%' }}>Kitchen / Orders</th>
              <th style={{ width: '11%' }}>Status</th>
              <th style={{ width: '11%' }}>Last Login</th>
              <th style={{ width: '11%' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td data-label="Name"><strong>{u.name}</strong></td>
                <td data-label="Role"><span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                <td data-label="Contact" className="break-anywhere" style={{ fontSize: 13 }}>
                  <div>
                    <div>{u.email}</div>
                    <div style={{ color: 'var(--ink-muted)' }}>{u.phone}</div>
                  </div>
                </td>
                <td data-label="Kitchen / Orders" className="break-anywhere" style={{ fontSize: 13 }}>
                  <div>
                    {u.kitchen_name ? <div>{u.kitchen_name}</div> : null}
                    <span>{u.orders_count} orders</span>
                  </div>
                </td>
                <td data-label="Status"><StatusBadge status={u.status} /></td>
                <td data-label="Last Login" style={{ fontSize: 12.5 }}>{formatDateTimeDisplay(u.last_login_at)}</td>
                <td data-label="Action">
                  {u.role !== 'admin' && (
                    <Button
                      size="sm"
                      className="btn-table"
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
