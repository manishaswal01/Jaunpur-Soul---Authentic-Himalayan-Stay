import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, Shield, Phone, MapPin, Instagram, Facebook, Mountain, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/homestay', label: 'Homestay' },
  { to: '/trekking', label: 'Trekking' },
  { to: '/experiences', label: 'Experiences' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'About' },
];

export default function PublicLayout() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isStaff } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const solidNav = scrolled || !isHome;

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      {/* Animated Floating Glass / Editorial Header */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-500 ${
          solidNav
            ? 'bg-ivory/95 backdrop-blur-xl border-b border-forest/10 py-3.5 shadow-[0_10px_40px_-15px_rgba(6,32,36,0.18)] text-forest'
            : 'bg-gradient-to-b from-forest-dark/80 via-forest-dark/35 to-transparent py-5 text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg ${
                solidNav
                  ? 'bg-gradient-to-br from-forest to-forest-light text-gold-light'
                  : 'bg-gradient-to-br from-gold-light via-gold to-terracotta text-forest-dark'
              }`}
            >
              <Mountain className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight block leading-none">
                {settings.businessName || 'JAUNPUR SOUL'}
              </span>
              <span
                className={`text-[9px] uppercase tracking-[0.26em] font-semibold block mt-1 ${
                  solidNav ? 'text-gold-dark' : 'text-gold-light'
                }`}
              >
                Himalayan Sanctuary
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-xs font-bold uppercase tracking-widest transition relative py-1 ${
                    isActive
                      ? solidNav
                        ? 'text-terracotta after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-gradient-to-r after:from-gold after:to-terracotta after:rounded-full'
                        : 'text-gold-light after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-gold-light after:rounded-full'
                      : solidNav
                      ? 'hover:text-terracotta'
                      : 'text-white/90 hover:text-gold-light'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <Link
                to={isStaff ? '/admin' : '/dashboard'}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition ${
                  solidNav
                    ? 'border-forest/20 text-forest hover:bg-forest hover:text-ivory'
                    : 'border-white/35 bg-white/10 backdrop-blur-md text-white hover:bg-white hover:text-forest-dark'
                }`}
              >
                {isStaff ? <Shield className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                {isStaff ? 'Admin Panel' : 'My Account'}
              </Link>
            ) : (
              <Link
                to="/login"
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
                  solidNav ? 'text-forest hover:bg-forest/10' : 'text-white hover:bg-white/15'
                }`}
              >
                Sign In
              </Link>
            )}
            <Link to="/homestay" className="btn-gold !py-2.5 !px-5">
              <Sparkles className="w-3.5 h-3.5" /> Book Stay
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className={`lg:hidden p-2.5 rounded-xl transition ${solidNav ? 'hover:bg-forest/10' : 'bg-white/10 backdrop-blur-md hover:bg-white/20'}`}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-ivory text-forest border-t border-forest/10 px-6 py-5 space-y-3 shadow-2xl"
            >
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="block py-2.5 text-sm font-bold uppercase tracking-wider border-b border-forest/10 hover:text-terracotta"
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-2 flex flex-col gap-2.5">
                {user ? (
                  <Link to={isStaff ? '/admin' : '/dashboard'} className="btn-outline w-full">
                    {isStaff ? 'Open Admin Dashboard' : 'My Customer Dashboard'}
                  </Link>
                ) : (
                  <Link to="/login" className="btn-outline w-full">
                    Sign In / Register
                  </Link>
                )}
                <Link to="/homestay" className="btn-gold w-full">
                  Book Your Stay
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Ultra-Luxury Midnight Obsidian Footer with Saffron Accent Glow */}
      <footer className="relative bg-forest-dark text-ivory pt-24 pb-12 overflow-hidden">
        <div className="pointer-events-none absolute -top-40 -left-32 w-96 h-96 rounded-full bg-gold/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-32 w-[28rem] h-[28rem] rounded-full bg-aurora/20 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 sm:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-16 border-b border-white/10">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-gold-light via-gold to-terracotta text-forest-dark flex items-center justify-center shadow-glow">
                <Mountain className="w-5 h-5" />
              </div>
              <h3 className="font-display text-3xl font-bold italic text-ivory leading-none">
                {settings.businessName || 'JAUNPUR SOUL'}
              </h3>
            </div>
            <p className="text-gold-light text-xs font-bold uppercase tracking-[0.22em] mb-4">
              {settings.tagline || 'Experience the Soul of the Himalayas.'}
            </p>
            <p className="text-sm text-ivory/75 leading-relaxed">
              Authentic Uttarakhandi mountain homestay, Himalayan trekking adventures, organic farm-to-table kitchen, and serene village tourism in Tehri Garhwal.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light mb-5">Explore</h4>
            <ul className="space-y-3 text-sm text-ivory/80">
              <li><Link to="/homestay" className="hover:text-gold-light transition">Rooms & Suites</Link></li>
              <li><Link to="/trekking" className="hover:text-gold-light transition">Himalayan Treks</Link></li>
              <li><Link to="/experiences" className="hover:text-gold-light transition">Village Experiences</Link></li>
              <li><Link to="/gallery" className="hover:text-gold-light transition">Photo & Video Gallery</Link></li>
              <li><Link to="/about" className="hover:text-gold-light transition">Our Story & Heritage</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light mb-5">Guest Services</h4>
            <ul className="space-y-3 text-sm text-ivory/80">
              <li><Link to="/dashboard" className="hover:text-gold-light transition">My Bookings & Invoices</Link></li>
              <li><Link to="/login" className="hover:text-gold-light transition">Guest & Staff Login</Link></li>
              <li>Check-in: {settings.checkInTime || '12:00 PM'} • Check-out: {settings.checkOutTime || '10:00 AM'}</li>
              <li className="text-xs text-ivory/60 pt-1">{settings.cancellationPolicy}</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light mb-5">Visit Us</h4>
            <div className="space-y-3.5 text-sm text-ivory/85">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                <span>{settings.address || 'Miriyagaon, Nainbagh, Jaunpur, Tehri Garhwal, Uttarakhand'}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <a href={`tel:${settings.contactPhone || '+919410505636'}`} className="hover:text-gold-light transition">
                  {settings.contactPhone || '+91 9410505636'}
                </a>
              </p>
              <div className="flex items-center gap-3 pt-2">
                <a
                  href={settings.facebookUrl || 'https://facebook.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-full bg-white/10 hover:bg-gradient-to-br hover:from-gold-light hover:to-terracotta hover:text-forest-dark transition"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={settings.instagramUrl || 'https://instagram.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-full bg-white/10 hover:bg-gradient-to-br hover:from-gold-light hover:to-terracotta hover:text-forest-dark transition"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-6 sm:px-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/60">
          <p>© {new Date().getFullYear()} JAUNPUR SOUL — Crafted for Jaunpur Heritage Tourism.</p>
          <p className="uppercase tracking-[0.2em]">
            Designed & Developed by <span className="text-gold-light font-bold">Manish Aswal</span>
          </p>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={`https://wa.me/${settings.whatsappNumber || '919410505636'}?text=Hi, I am interested in Jaunpur Soul Homestay & Treks.`}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-6 right-6 z-40 bg-[#25D366] text-white p-3.5 rounded-full shadow-[0_12px_30px_-5px_rgba(37,211,102,0.6)] hover:scale-110 transition-transform duration-300 flex items-center gap-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" fill="currentColor" viewBox="0 0 16 16">
          <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z" />
        </svg>
      </a>
    </div>
  );
}
