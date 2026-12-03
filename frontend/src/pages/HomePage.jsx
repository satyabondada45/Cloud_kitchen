import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, ChefHat, Clock, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react'
import { apiRequest } from '../services/api'
import Button from '../components/Button'
import CategoryCard from '../components/CategoryCard'
import LoadingSpinner from '../components/LoadingSpinner'
import MenuCard from '../components/MenuCard'

export default function HomePage() {
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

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
    { num: '01', title: 'Choose Your Food', desc: 'Explore chef-curated biryanis, kebabs, and regional classics freshly updated in our menu.' },
    { num: '02', title: 'Place Your Order', desc: 'Sign in, review your delivery address, and confirm your order with transparent pricing.' },
    { num: '03', title: 'We Prepare It Fresh', desc: 'Our kitchen accepts your ticket, shares an exact preparation estimate, and cooks to order.' },
    { num: '04', title: 'Enjoy Your Meal', desc: 'Track every stage live until sealed, piping-hot dishes arrive at your doorstep.' },
  ]

  const pillars = [
    { icon: <ChefHat size={22} />, title: 'Crafted in Small Batches', desc: 'Aged basmati, stone-ground spices, and slow-simmered gravies prepared daily.' },
    { icon: <Clock size={22} />, title: 'Live Kitchen Transparency', desc: 'Real-time order milestones and accurate server-calculated ready times.' },
    { icon: <ShieldCheck size={22} />, title: 'Sealed & Hygienic Dispatch', desc: 'Tamper-evident eco packaging with itemized GST invoices for every order.' },
    { icon: <Truck size={22} />, title: 'Reliable Doorstep Delivery', desc: 'Dedicated kitchen dispatch ensuring dishes reach you warm and aromatic.' },
  ]

  const reviews = [
    { name: 'Ananya Deshmukh', city: 'Koramangala', quote: 'The Hyderabadi Dum Biryani arrives steaming with unmistakable saffron aroma, and the live ready-time estimate is spot on.' },
    { name: 'Karthik Rajagopal', city: 'Indiranagar', quote: 'Consistent spice balance every single weekend. The Old Delhi Butter Chicken and Garlic Naan feel straight out of a heritage dining room.' },
    { name: 'Neha Kulkarni', city: 'Residency Road', quote: 'Love the clean itemized invoices and transparent kitchen status updates from acceptance to dispatch.' },
  ]

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-kicker">
              <Sparkles size={14} /> Heritage Cloud Kitchen
            </div>
            <h1 className="hero-title">
              Authentic Flavours.<br />
              Freshly Prepared.
            </h1>
            <p className="hero-subtitle">
              Order your favourite meals from our kitchen. Slow-sealed dum biryanis, charcoal-kissed kebabs, and comforting regional classics delivered straight from our hearth.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/menu" className="btn btn-primary btn-lg">
                Explore Menu <ArrowRight size={18} />
              </Link>
              <Link to="/register" className="btn btn-secondary btn-lg">
                Create Account
              </Link>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginTop: 28, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
              <span><strong style={{ color: 'var(--ink-primary)' }}>100% Fresh</strong> cooked to order</span>
              <span><strong style={{ color: 'var(--ink-primary)' }}>Free Delivery</strong> above ₹499</span>
              <span><strong style={{ color: 'var(--ink-primary)' }}>Live Tracking</strong> from kitchen to door</span>
            </div>
          </div>

          <div className="hero-visual-card">
            <img
              src="/uploads/menu/chicken-biryani.svg"
              alt="Signature Hyderabadi Chicken Dum Biryani"
              style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-warm)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 6px 4px' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 700 }}>
                  Hyderabadi Chicken Dum Biryani
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  Saffron basmati · Slow-cooked 25 mins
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
            <h2 style={{ fontSize: 34, marginBottom: 4 }}>Explore Our Culinary Categories</h2>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
              Every category is centrally curated and updated live from our kitchen catalog.
            </p>
          </div>
          <Link to="/menu" className="btn btn-ghost btn-sm" style={{ color: 'var(--brand-primary)' }}>
            View Full Menu <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading categories..." />
        ) : error ? (
          <div className="card card-padded" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span style={{ color: 'var(--crimson)' }}>{error}</span>
            <Button size="sm" variant="secondary" onClick={handleRetry}>Retry</Button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 14 }}>
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </section>

      {/* Featured Dishes */}
      <section className="container" style={{ padding: '36px 20px 44px' }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 34, marginBottom: 4 }}>House Signature Dishes</h2>
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            Most loved creations prepared fresh by our culinary team.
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

      {/* How It Works */}
      <section style={{ background: 'var(--bg-warm)', borderTop: '1px solid var(--border-warm)', borderBottom: '1px solid var(--border-warm)', padding: '56px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 36px' }}>
            <h2 style={{ fontSize: 36, marginBottom: 8 }}>How Ordering Works</h2>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
              From your table selection to our hot dum station, every step is tracked seamlessly.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 18 }}>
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
        <h2 style={{ fontSize: 34, marginBottom: 24 }}>Why Diners Trust Saffron &amp; Hearth</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 18 }}>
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
            Trusted across Bengaluru for slow-cooked consistency and warm hospitality.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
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
            background: 'linear-gradient(135deg, #2b1d16 0%, #5a281d 100%)',
            color: '#fffdf9',
            padding: '40px 32px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div style={{ maxWidth: 560 }}>
            <h2 style={{ fontSize: 34, color: '#fffdf9', marginBottom: 8 }}>
              Ready for Dinner from Our Hearth?
            </h2>
            <p style={{ margin: 0, color: '#e6d8c5', fontSize: 15 }}>
              Browse today&apos;s live menu, register in seconds, and follow every dish from prep station to doorstep.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/menu" className="btn btn-gold btn-lg">Explore Menu</Link>
            <Link to="/register" className="btn btn-secondary btn-lg">Register Now</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
