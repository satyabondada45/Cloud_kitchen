import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Award, ChefHat, Clock, Heart, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react'
import { BRAND } from '../config/brand'
import { useAuth } from '../hooks/useAuth'
import { apiRequest } from '../services/api'
import { getDefaultRouteForRole } from '../utils/roles'
import Button from '../components/Button'
import CategoryCard from '../components/CategoryCard'
import LoadingSpinner from '../components/LoadingSpinner'
import MenuCard from '../components/MenuCard'

export default function HomePage() {
  const { user, isAuthenticated, isCustomer } = useAuth()
  const location = useLocation()
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const dashboardRoute = getDefaultRouteForRole(user?.role)

  useEffect(() => {
    if (!location.hash || loading) return
    const targetId = location.hash.slice(1)
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [location.hash, loading])

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/menu/categories.php'),
      apiRequest('/menu/items.php?featured=1'),
    ])
      .then(([catRes, featRes]) => {
        if (!active) return
        setCategories(catRes.data.categories || [])
        setFeatured((featRes.data.items || []).slice(0, 6))
        setError('')
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load menu.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [reloadKey])

  const steps = [
    { num: '01', title: 'Choose Your Meal', desc: 'Explore traditional homemade biryanis, curries, and family recipes freshly listed in our menu.' },
    { num: '02', title: 'Place Your Order', desc: 'Sign in, confirm your delivery address, and review transparent, honest pricing.' },
    { num: '03', title: 'Cooked Fresh at Home', desc: 'Our kitchen prepares every dish fresh to order and shares an accurate ready time.' },
    { num: '04', title: 'Delivered Warm', desc: 'Follow every step live until wholesome, aromatic dishes reach your dining table.' },
  ]

  const pillars = [
    { icon: <Heart size={22} />, title: 'Traditional Family Recipes', desc: 'Prepared with hand-roasted spices, pure ghee, and time-honoured home cooking methods.' },
    { icon: <ChefHat size={22} />, title: 'Fresh Small-Batch Cooking', desc: 'No mass-produced gravies — every order is cooked fresh with wholesome ingredients.' },
    { icon: <Clock size={22} />, title: 'Live Kitchen Updates', desc: 'Follow your meal from acceptance to preparation and doorstep delivery in real time.' },
    { icon: <ShieldCheck size={22} />, title: 'Hygienic Sealed Packaging', desc: 'Packed safely with love and accompanied by an itemized tax invoice.' },
  ]

  const reviews = [
    { name: 'Ananya Deshmukh', city: 'Koramangala', quote: 'Tastes genuinely like a home-cooked Sunday feast. The Dum Biryani arrives warm, fragrant, and never overly oily.' },
    { name: 'Karthik Rajagopal', city: 'Indiranagar', quote: 'Sobha’s Home Food has become our family go-to on busy weeknights. Every curry feels lovingly slow-simmered.' },
    { name: 'Neha Kulkarni', city: 'Residency Road', quote: 'Clear preparation times, spotless packaging, and authentic flavour that reminds you of home.' },
  ]

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-kicker">
              <Sparkles size={14} /> {BRAND.name} · {BRAND.tagline}
            </div>
            <h1 className="hero-title">
              Authentic Homemade Taste.<br />
              Freshly Prepared with Love.
            </h1>
            <p className="hero-subtitle">
              Welcome to {BRAND.name}. Enjoy traditional Indian recipes, hand-roasted spices, and comforting homemade meals freshly cooked and delivered warm to your doorstep.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/menu" className="btn btn-primary btn-lg">
                Explore Our Menu <ArrowRight size={18} />
              </Link>
              {!isAuthenticated ? (
                <Link to="/register" className="btn btn-secondary btn-lg">
                  Create Account
                </Link>
              ) : isCustomer ? (
                <Link to="/orders" className="btn btn-secondary btn-lg">
                  My Orders
                </Link>
              ) : (
                <Link to={dashboardRoute} className="btn btn-secondary btn-lg">
                  Go to Dashboard
                </Link>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', marginTop: 28, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              <span><strong style={{ color: 'var(--ink-primary)' }}>100% Homemade</strong> traditional recipes</span>
              <span><strong style={{ color: 'var(--ink-primary)' }}>Free Delivery</strong> above ₹499</span>
              <span><strong style={{ color: 'var(--ink-primary)' }}>Live Tracking</strong> from kitchen to door</span>
            </div>
          </div>

          <div className="hero-visual-card">
            <img
              src="/uploads/menu/chicken-biryani.svg"
              alt="Signature Homemade Hyderabadi Dum Biryani"
              style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-warm)' }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 6px 4px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 700 }}>
                  Hyderabadi Chicken Dum Biryani
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  Traditional home recipe · Slow-cooked 25 mins
                </div>
              </div>
              <Link to="/menu?category=biryani" className="btn btn-gold btn-sm">
                Order Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="container" style={{ padding: '52px 20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          <div>
            <h2 style={{ fontSize: 34, marginBottom: 4 }}>Explore Our Menu Categories</h2>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
              Traditional courses lovingly prepared and updated daily in our kitchen.
            </p>
          </div>
          <Link to="/menu" className="btn btn-ghost btn-sm" style={{ color: 'var(--brand-primary)' }}>
            View Full Menu <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading categories..." />
        ) : error ? (
          <div className="card card-padded" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span style={{ color: 'var(--crimson)' }}>{error}</span>
            <Button size="sm" variant="secondary" onClick={handleRetry}>Retry</Button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 155px), 1fr))', gap: 14 }}>
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </section>

      {/* Featured Homemade Dishes */}
      <section className="container" style={{ padding: '36px 20px 44px' }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 34, marginBottom: 4 }}>Featured Homemade Dishes</h2>
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            Beloved family specials prepared fresh by {BRAND.name}.
          </p>
        </div>

        {!loading && !error && (
          <div className="menu-grid">
            {featured.map((item) => (
              <MenuCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* About Us Section */}
      <section id="about" style={{ background: 'var(--bg-warm)', borderTop: '1px solid var(--border-warm)', borderBottom: '1px solid var(--border-warm)', padding: '56px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 38px' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--brand-primary)' }}>
              About {BRAND.name}
            </span>
            <h2 style={{ fontSize: 38, margin: '6px 0 10px' }}>The Warmth of Home Cooking, Every Single Day</h2>
            <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 15.5 }}>
              Rooted in traditional Indian home kitchens, {BRAND.name} brings wholesome, slow-simmered family recipes straight to your table—without shortcuts, artificial preservatives, or compromise on authenticity.
            </p>
          </div>

          <div className="grid-cards">
            {steps.map((s) => (
              <div key={s.num} className="card card-padded" style={{ background: 'var(--surface-soft)' }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 28, fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 8 }}>
                  {s.num}
                </div>
                <h3 style={{ fontSize: 22, marginBottom: 6 }}>{s.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="container" style={{ padding: '56px 20px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Award size={20} color="var(--brand-primary)" />
          <span style={{ fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--brand-primary)' }}>
            Our Promise
          </span>
        </div>
        <h2 style={{ fontSize: 34, marginBottom: 24 }}>Why Families Choose {BRAND.name}</h2>

        <div className="grid-cards">
          {pillars.map((p) => (
            <div key={p.title} className="card card-padded">
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: 'var(--brand-primary-soft)',
                  color: 'var(--brand-primary)',
                  display: 'grid',
                  placeItems: 'center',
                  marginBottom: 14,
                }}
              >
                {p.icon}
              </div>
              <h3 style={{ fontSize: 21, marginBottom: 6 }}>{p.title}</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="container" style={{ padding: '36px 20px 44px' }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 34, marginBottom: 4 }}>Words from Our Guests</h2>
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            Trusted across Bengaluru for comforting homemade flavours and consistent care.
          </p>
        </div>
        <div className="grid-cards">
          {reviews.map((rev) => (
            <div key={rev.name} className="card card-padded" style={{ background: 'var(--surface-soft)' }}>
              <div style={{ display: 'flex', gap: 4, color: 'var(--brand-gold)', marginBottom: 10 }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" />
                ))}
              </div>
              <p style={{ fontSize: 14.5, color: 'var(--ink-primary)', fontStyle: 'italic', marginTop: 0 }}>
                &ldquo;{rev.quote}&rdquo;
              </p>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-primary)' }}>
                {rev.name} <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>· {rev.city}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Call To Action */}
      <section className="container" style={{ padding: '12px 20px 10px' }}>
        <div
          className="card card-padded"
          style={{
            background: 'linear-gradient(135deg, #641E16 0%, #35251F 100%)',
            color: '#FFF8ED',
            padding: 'clamp(22px, 4vw, 40px) clamp(18px, 4vw, 32px)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div style={{ maxWidth: 560, minWidth: 0 }}>
            <h2 style={{ fontSize: 'clamp(26px, 4vw, 34px)', color: '#FFF8ED', marginBottom: 8 }}>
              Craving Comforting Homemade Food Tonight?
            </h2>
            <p style={{ margin: 0, color: '#EAD8C3', fontSize: 15 }}>
              Browse today&apos;s fresh menu from {BRAND.name}, order in seconds, and track every meal live to your doorstep.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/menu" className="btn btn-gold btn-lg">
              <Truck size={18} /> Order Now
            </Link>
            {!isAuthenticated ? (
              <Link to="/register" className="btn btn-secondary btn-lg">Register</Link>
            ) : isCustomer ? (
              <Link to="/orders" className="btn btn-secondary btn-lg">My Orders</Link>
            ) : (
              <Link to={dashboardRoute} className="btn btn-secondary btn-lg">Go to Dashboard</Link>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
