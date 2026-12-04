import { useCallback, useState } from 'react'
import { Route, BrowserRouter, Navigate, Routes } from 'react-router-dom'
import { BarChart3, ClipboardList, FileText, LayoutDashboard, Users, UtensilsCrossed } from 'lucide-react'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { RestaurantNotificationProvider } from './context/RestaurantNotificationContext'
import { ToastProvider } from './context/ToastContext'
import { BRAND } from './config/brand'
import SplashScreen from './components/SplashScreen'
import DashboardLayout from './layouts/DashboardLayout'
import MainLayout from './layouts/MainLayout'
import ProtectedRoute from './routes/ProtectedRoute'

import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MenuDetailPage from './pages/MenuDetailPage'
import MenuPage from './pages/MenuPage'
import RegisterPage from './pages/RegisterPage'
import UnauthorizedPage from './pages/UnauthorizedPage'

import CartPage from './pages/customer/CartPage'
import CheckoutPage from './pages/customer/CheckoutPage'
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage'
import CustomerOrderDetailPage from './pages/customer/CustomerOrderDetailPage'
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage'

import RestaurantDashboardPage from './pages/restaurant/RestaurantDashboardPage'
import RestaurantInvoicesPage from './pages/restaurant/RestaurantInvoicesPage'
import RestaurantOrderDetailPage from './pages/restaurant/RestaurantOrderDetailPage'
import RestaurantOrdersPage from './pages/restaurant/RestaurantOrdersPage'

import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminMenuPage from './pages/admin/AdminMenuPage'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminRevenuePage from './pages/admin/AdminRevenuePage'
import AdminUsersPage from './pages/admin/AdminUsersPage'

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
  { to: '/admin/menu', label: 'Menu & Categories', icon: <UtensilsCrossed size={17} /> },
  { to: '/admin/orders', label: 'Order Monitoring', icon: <ClipboardList size={17} /> },
  { to: '/admin/revenue', label: 'Revenue Analytics', icon: <BarChart3 size={17} /> },
  { to: '/admin/users', label: 'Accounts', icon: <Users size={17} /> },
]

const RESTAURANT_NAV = [
  { to: '/restaurant/dashboard', label: 'Kitchen Queue', icon: <LayoutDashboard size={17} /> },
  { to: '/restaurant/orders', label: 'All Orders', icon: <ClipboardList size={17} /> },
  { to: '/restaurant/invoices', label: 'Billing & Invoices', icon: <FileText size={17} /> },
]

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const handleSplashComplete = useCallback(() => setShowSplash(false), [])

  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          {showSplash && (
            <SplashScreen
              durationMs={1100}
              fadeMs={400}
              onComplete={handleSplashComplete}
            />
          )}
          <BrowserRouter>
            <Routes>
              {/* Public & Customer Layout */}
              <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/menu/:id" element={<MenuDetailPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/403" element={<UnauthorizedPage />} />

                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CartPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CheckoutPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerOrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders/:id"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerOrderDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/customer" element={<Navigate to="/customer/dashboard" replace />} />
                <Route
                  path="/customer/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customer/profile"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customer/orders"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerOrdersPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Restaurant Kitchen Portal */}
              <Route
                path="/restaurant"
                element={
                  <ProtectedRoute allowedRoles={['restaurant']}>
                    <RestaurantNotificationProvider>
                      <DashboardLayout
                        title={BRAND.restaurantPanelTitle}
                        subtitle="Accept incoming orders, manage preparation times, and issue customer invoices."
                        navItems={RESTAURANT_NAV}
                      />
                    </RestaurantNotificationProvider>
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/restaurant/dashboard" replace />} />
                <Route path="dashboard" element={<RestaurantDashboardPage />} />
                <Route path="orders" element={<RestaurantOrdersPage />} />
                <Route path="orders/:id" element={<RestaurantOrderDetailPage />} />
                <Route path="invoices" element={<RestaurantInvoicesPage />} />
              </Route>

              {/* Admin Control Console */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardLayout
                      title={BRAND.adminPanelTitle}
                      subtitle="Centralized menu catalog, order monitoring, and revenue analytics."
                      navItems={ADMIN_NAV}
                    />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="menu" element={<AdminMenuPage />} />
                <Route path="menu/create" element={<AdminMenuPage initialMode="create" />} />
                <Route path="menu/edit/:id" element={<AdminMenuPage initialMode="edit" />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="revenue" element={<AdminRevenuePage />} />
                <Route path="users" element={<AdminUsersPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  )
}
