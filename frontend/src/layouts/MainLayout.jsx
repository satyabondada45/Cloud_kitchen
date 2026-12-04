import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { BRAND } from '../config/brand'
import { useCart } from '../hooks/useCart'
import Button from '../components/Button'
import CartDrawer from '../components/CartDrawer'
import Footer from '../components/Footer'
import Header from '../components/Header'
import Modal from '../components/Modal'

export default function MainLayout() {
  const { authPromptOpen, setAuthPromptOpen } = useCart()
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    document.title = BRAND.name
  }, [])

  return (
    <div style={{ minHeight: '100vh', width: '100%', maxWidth: '100%', display: 'flex', flexDirection: 'column' }}>
      <Header onOpenCart={() => setCartDrawerOpen(true)} />

      <main style={{ flex: 1, minWidth: 0, width: '100%' }}>
        <Outlet />
      </main>

      <Footer />

      <CartDrawer open={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />

      <Modal
        open={authPromptOpen}
        onClose={() => setAuthPromptOpen(false)}
        title="Sign In Required to Order"
      >
        <p style={{ color: 'var(--ink-secondary)', marginTop: 0 }}>
          Please login or register to continue ordering. Creating a customer account takes less than a minute and lets you track live kitchen preparation and download invoices.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <Button
            variant="secondary"
            onClick={() => {
              setAuthPromptOpen(false)
              navigate('/login')
            }}
          >
            Login
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setAuthPromptOpen(false)
              navigate('/register')
            }}
          >
            Create Customer Account
          </Button>
        </div>
      </Modal>
    </div>
  )
}
