import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { IndianRupee, CalendarCheck, BedDouble, Compass, Clock, CheckCircle2, LogIn, LogOut as LogOutIcon } from 'lucide-react';
import api from '../../services/api';
import { AnimatedCounter, StatusBadge, LoadingSpinner } from '../../components/common/MotionPrimitives';

const AUDIT_CATEGORIES = ['ALL', 'BOOKINGS', 'PAYMENTS', 'TREKS', 'MEDIA', 'STAFF'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [auditCat, setAuditCat] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);
  const [auditData, setAuditData] = useState({ logs: [], total: 0, totalPages: 1 });
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setAuditLoading(true);
    api
      .get('/admin/audit-logs', { params: { category: auditCat, page: auditPage, limit: 10 } })
      .then((res) => setAuditData(res.data.data))
      .catch(() => {})
      .finally(() => setAuditLoading(false));
  }, [auditCat, auditPage]);

  if (loading || !data) return <LoadingSpinner label="Loading live analytics..." />;

  const { kpis, monthlyRevenue, recentRoomBookings, recentActivities } = data;

  const cards = [
    { label: 'Total Revenue', value: kpis.totalRevenue, prefix: '₹', icon: IndianRupee, accent: 'text-emerald-700 bg-emerald-50' },
    { label: 'Total Bookings', value: kpis.totalBookings, icon: CalendarCheck, accent: 'text-forest bg-forest/10' },
    { label: "Today's Check-Ins", value: kpis.todaysCheckIns, icon: LogIn, accent: 'text-blue-700 bg-blue-50' },
    { label: "Today's Check-Outs", value: kpis.todaysCheckOuts, icon: LogOutIcon, accent: 'text-indigo-700 bg-indigo-50' },
    { label: 'Occupied Rooms', value: kpis.occupiedRooms, icon: BedDouble, accent: 'text-amber-700 bg-amber-50' },
    { label: 'Available Rooms', value: kpis.availableRooms, icon: CheckCircle2, accent: 'text-emerald-700 bg-emerald-50' },
    { label: 'Pending Bookings', value: kpis.pendingBookings, icon: Clock, accent: 'text-orange-700 bg-orange-50' },
    { label: 'Trek Bookings / Upcoming', value: kpis.totalTrekBookings, suffix: ` (${kpis.upcomingTreks} dates)`, icon: Compass, accent: 'text-gold-dark bg-gold/15' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest">Hospitality Command Center</h1>
        <p className="text-sm text-charcoal-muted mt-1">Live operational metrics directly from your PostgreSQL database.</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl p-5 border border-forest/10 shadow-card flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">{c.label}</p>
                <p className="text-2xl font-bold text-forest mt-1.5">
                  <AnimatedCounter value={c.value} prefix={c.prefix || ''} suffix={c.suffix || ''} />
                </p>
              </div>
              <div className={`p-3 rounded-xl ${c.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-forest/10 shadow-card">
          <h2 className="font-display text-xl font-bold text-forest mb-1">Monthly Revenue Breakdown</h2>
          <p className="text-xs text-charcoal-muted mb-5">Verified Homestay vs. Trekking revenue (INR)</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E2D8" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`} />
                <Legend />
                <Bar dataKey="homestay" name="Homestay" fill="#0C3B40" radius={[6, 6, 0, 0]} />
                <Bar dataKey="trekking" name="Trekking" fill="#E8922D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-forest/10 shadow-card flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-xl font-bold text-forest">Audit Activities</h2>
            <span className="text-[11px] font-bold text-gold-dark bg-gold/15 px-2.5 py-0.5 rounded-full">
              {auditData.total} total
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {AUDIT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setAuditCat(cat);
                  setAuditPage(1);
                }}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${
                  auditCat === cat ? 'bg-forest text-ivory' : 'bg-ivory text-forest hover:bg-sand'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 flex-1">
            {auditLoading ? (
              <p className="text-xs text-charcoal-muted py-6 text-center">Loading...</p>
            ) : auditData.logs.length > 0 ? (
              auditData.logs.map((act) => (
                <div key={act.id} className="text-xs border-b border-forest/10 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-forest">{act.action.replace(/_/g, ' ')}</p>
                    <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-sand text-forest shrink-0">
                      {act.entityType}
                    </span>
                  </div>
                  <p className="text-charcoal-muted text-[11px]">
                    {act.user?.fullName || 'Guest / System'} • {new Date(act.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-charcoal-muted py-6 text-center">Is category mein koi activity nahi hai.</p>
            )}
          </div>

          {auditData.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 mt-2 border-t border-forest/10 text-[11px]">
              <button
                disabled={auditPage <= 1}
                onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-forest/20 font-semibold text-forest disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-charcoal-muted">
                Page {auditPage} / {auditData.totalPages}
              </span>
              <button
                disabled={auditPage >= auditData.totalPages}
                onClick={() => setAuditPage((p) => Math.min(auditData.totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-forest/20 font-semibold text-forest disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent Room Bookings */}
      <div className="bg-white rounded-2xl border border-forest/10 shadow-card overflow-hidden">
        <div className="p-6 border-b border-forest/10">
          <h2 className="font-display text-xl font-bold text-forest">Recent Homestay Bookings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory text-xs uppercase text-forest">
              <tr>
                <th className="p-4">Booking ID</th>
                <th className="p-4">Guest</th>
                <th className="p-4">Room</th>
                <th className="p-4">Dates</th>
                <th className="p-4">Total</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {recentRoomBookings.map((b) => (
                <tr key={b.id}>
                  <td className="p-4 font-mono text-xs font-bold text-gold-dark">{b.bookingCode}</td>
                  <td className="p-4">
                    <div className="font-medium">{b.guestName}</div>
                    <div className="text-xs text-charcoal-muted">{b.guestPhone}</div>
                  </td>
                  <td className="p-4 text-xs">{b.room?.name}</td>
                  <td className="p-4 text-xs">{new Date(b.checkInDate).toLocaleDateString('en-IN')} – {new Date(b.checkOutDate).toLocaleDateString('en-IN')}</td>
                  <td className="p-4 font-semibold text-forest">₹{Number(b.totalAmount).toLocaleString('en-IN')}</td>
                  <td className="p-4"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
