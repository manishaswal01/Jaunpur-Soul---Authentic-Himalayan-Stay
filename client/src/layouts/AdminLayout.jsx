import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BedDouble, CalendarCheck, Compass, Users, UserCog,
  IndianRupee, Settings, MessageSquare, LogOut, ArrowLeft, Mountain, Menu, X, Image as ImageIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, show: hasPermission('dashboard:view') },
    { to: '/admin/bookings', label: user?.role === 'KITCHEN' ? 'Kitchen & Meal Requests' : 'Homestay Bookings', icon: CalendarCheck, show: hasPermission('bookings:read') },
    { to: '/admin/rooms', label: 'Rooms & Housekeeping', icon: BedDouble, show: hasPermission('rooms:read') || hasPermission('housekeeping:manage') },
    { to: '/admin/treks', label: 'Trekking Operations', icon: Compass, show: hasPermission('treks:read') || hasPermission('treks:guide') },
    { to: '/admin/customers', label: 'Customers', icon: Users, show: hasPermission('customers:manage') },
    { to: '/admin/staff', label: 'Staff & Roles', icon: UserCog, show: hasPermission('staff:manage') },
    { to: '/admin/finance', label: 'Finance & Reports', icon: IndianRupee, show: hasPermission('finance:manage') },
    { to: '/admin/inquiries', label: 'Inquiries & Reviews', icon: MessageSquare, show: hasPermission('bookings:manage') || hasPermission('gallery:manage') },
    { to: '/admin/media', label: 'Media & Videos', icon: ImageIcon, show: hasPermission('gallery:manage') },
    { to: '/admin/settings', label: 'Business Settings', icon: Settings, show: hasPermission('settings:manage') },
  ].filter((m) => m.show);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden bg-forest-dark text-ivory px-5 py-4 flex items-center justify-between">
        <span className="font-display font-bold text-lg">JAUNPUR SOUL Admin</span>
        <button onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      <aside className={`${sidebarOpen ? 'block' : 'hidden'} lg:flex lg:w-72 bg-forest-dark text-ivory p-6 flex-col justify-between shrink-0`}>
        <div>
          <Link to="/admin" className="flex items-center gap-2.5 mb-7">
            <div className="w-9 h-9 rounded-full bg-gold text-charcoal flex items-center justify-center">
              <Mountain className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight">JAUNPUR SOUL</div>
              <div className="text-[10px] uppercase tracking-widest text-gold-light">Hospitality Control</div>
            </div>
          </Link>

          <div className="bg-white/10 rounded-2xl p-3.5 mb-6">
            <span className="inline-block px-2 py-0.5 rounded-full bg-gold/20 text-gold-light text-[10px] font-bold uppercase tracking-wider mb-1">
              {user?.role?.replace('_', ' ')}
            </span>
            <p className="font-semibold text-sm truncate">{user?.fullName}</p>
            <p className="text-[11px] text-ivory/60 truncate">{user?.email}</p>
          </div>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive ? 'bg-gold text-charcoal font-semibold shadow-sm' : 'text-ivory/80 hover:bg-white/10'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-white/10 space-y-2">
          <Link to="/" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider text-ivory/75 hover:bg-white/10">
            <ArrowLeft className="w-4 h-4" /> Public Website
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider text-red-300 hover:bg-red-500/15">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
