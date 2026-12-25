import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, BedDouble, Compass, CreditCard, User, LogOut, ArrowLeft, Mountain } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LINKS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/bookings', label: 'Homestay Bookings', icon: BedDouble },
  { to: '/dashboard/treks', label: 'Trekking Bookings', icon: Compass },
  { to: '/dashboard/payments', label: 'Payments & Invoices', icon: CreditCard },
  { to: '/dashboard/profile', label: 'Profile & Security', icon: User },
];

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col lg:flex-row">
      <aside className="lg:w-72 bg-forest text-ivory p-6 flex flex-col justify-between shrink-0">
        <div>
          <Link to="/" className="flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-full bg-gold/20 text-gold flex items-center justify-center">
              <Mountain className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight">JAUNPUR SOUL</div>
              <div className="text-[10px] uppercase tracking-widest text-gold-light">Guest Portal</div>
            </div>
          </Link>

          <div className="bg-white/10 rounded-2xl p-4 mb-6">
            <p className="text-xs text-ivory/60">Welcome back,</p>
            <p className="font-semibold text-sm truncate">{user?.fullName}</p>
            <p className="text-xs text-gold-light truncate">{user?.email}</p>
          </div>

          <nav className="space-y-1.5">
            {LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                      isActive ? 'bg-gold text-charcoal font-semibold' : 'text-ivory/80 hover:bg-white/10'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-white/10 space-y-2">
          <Link to="/" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider text-ivory/75 hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" /> Back to Website
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider text-red-300 hover:bg-red-500/15">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
