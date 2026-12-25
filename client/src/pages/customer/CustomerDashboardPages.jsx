import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Compass, CreditCard, Download, XCircle, CheckCircle2 } from 'lucide-react';
import api, { downloadProtectedFile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge, LoadingSpinner, AnimatedCounter } from '../../components/common/MotionPrimitives';
import PaymentModal from '../../components/common/PaymentModal';

export function CustomerOverview() {
  const { user } = useAuth();
  const [stays, setStays] = useState([]);
  const [treks, setTreks] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/bookings/my').catch(() => ({ data: { data: [] } })),
      api.get('/trek-bookings/my').catch(() => ({ data: { data: [] } })),
      api.get('/payments/my').catch(() => ({ data: { data: [] } })),
    ])
      .then(([s, t, p]) => {
        setStays(s.data.data || []);
        setTreks(t.data.data || []);
        setPayments(p.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your portal..." />;
  const totalSpent = payments.filter((p) => p.status === 'PAID').reduce((acc, p) => acc + Number(p.amount), 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest">Namaste, {user?.fullName}</h1>
        <p className="text-sm text-charcoal-muted mt-1">Manage your Himalayan stays, trekking reservations, and GST invoices.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl p-6 border border-forest/10 shadow-card">
          <BedDouble className="w-6 h-6 text-gold-dark mb-2" />
          <p className="text-xs uppercase tracking-wider text-charcoal-muted">Homestay Bookings</p>
          <p className="text-3xl font-bold text-forest mt-1"><AnimatedCounter value={stays.length} /></p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-forest/10 shadow-card">
          <Compass className="w-6 h-6 text-gold-dark mb-2" />
          <p className="text-xs uppercase tracking-wider text-charcoal-muted">Trekking Adventures</p>
          <p className="text-3xl font-bold text-forest mt-1"><AnimatedCounter value={treks.length} /></p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-forest/10 shadow-card">
          <CreditCard className="w-6 h-6 text-gold-dark mb-2" />
          <p className="text-xs uppercase tracking-wider text-charcoal-muted">Total Paid</p>
          <p className="text-3xl font-bold text-forest mt-1"><AnimatedCounter value={totalSpent} prefix="₹" /></p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/homestay" className="btn-primary">Book a Homestay Room</Link>
        <Link to="/trekking" className="btn-gold">Reserve a Trek</Link>
      </div>
    </div>
  );
}

export function CustomerHomestayBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/bookings/my').then((r) => setBookings(r.data.data || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this homestay booking?')) return;
    await api.post(`/bookings/${id}/cancel`, { reason: 'Cancelled by guest via dashboard' });
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-forest">My Homestay Bookings</h1>
        <Link to="/homestay" className="btn-primary !py-2">New Stay</Link>
      </div>

      {bookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-forest/10">
          <p className="text-charcoal-muted mb-4">You haven’t booked a homestay yet.</p>
          <Link to="/homestay" className="btn-primary">Explore Rooms</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl p-6 border border-forest/10 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-gold-dark">{b.bookingCode}</span>
                  <StatusBadge status={b.status} />
                  <StatusBadge status={b.paymentStatus} />
                </div>
                <h3 className="font-display text-xl font-bold text-forest">{b.room?.name}</h3>
                <p className="text-xs text-charcoal-muted">
                  {new Date(b.checkInDate).toDateString()} → {new Date(b.checkOutDate).toDateString()} ({b.nights} nights) • {b.adults} Adult(s), {b.children} Child(ren)
                </p>
                <p className="text-sm font-semibold text-forest">
                  Total: ₹{Number(b.totalAmount).toLocaleString('en-IN')} • Paid: ₹{Number(b.paidAmount).toLocaleString('en-IN')}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {b.paymentStatus !== 'PAID' && !['CANCELLED', 'REJECTED'].includes(b.status) && (
                  <button onClick={() => setPayTarget(b)} className="btn-gold !px-4 !py-2">Pay Balance</button>
                )}
                {b.invoice && (
                  <button
                    onClick={() => downloadProtectedFile(`/invoices/${b.invoice.id}/pdf`, `${b.invoice.invoiceNumber}.pdf`)}
                    className="btn-outline !px-4 !py-2"
                  >
                    <Download className="w-3.5 h-3.5" /> Invoice PDF
                  </button>
                )}
                {!['CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'REJECTED'].includes(b.status) && (
                  <button onClick={() => handleCancel(b.id)} className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50">
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {payTarget && (
        <PaymentModal
          isOpen={true}
          onClose={() => setPayTarget(null)}
          bookingType="ROOM"
          bookingId={payTarget.id}
          bookingCode={payTarget.bookingCode}
          amountInr={Math.max(0, Number(payTarget.totalAmount) - Number(payTarget.paidAmount))}
          guestName={payTarget.guestName}
          guestEmail={payTarget.guestEmail}
          guestPhone={payTarget.guestPhone}
          onSuccess={load}
        />
      )}
    </div>
  );
}

export function CustomerTrekBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/trek-bookings/my').then((r) => setBookings(r.data.data || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this trekking booking?')) return;
    await api.patch(`/trek-bookings/${id}/status`, { status: 'CANCELLED', cancellationReason: 'Cancelled by guest' });
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-forest">My Trekking Bookings</h1>
        <Link to="/trekking" className="btn-primary !py-2">Explore Treks</Link>
      </div>
      {bookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-forest/10">
          <p className="text-charcoal-muted mb-4">No trekking bookings yet.</p>
          <Link to="/trekking" className="btn-primary">Discover Treks</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl p-6 border border-forest/10 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-gold-dark">{b.bookingCode}</span>
                  <StatusBadge status={b.status} />
                  <StatusBadge status={b.paymentStatus} />
                </div>
                <h3 className="font-display text-xl font-bold text-forest">{b.trek?.name}</h3>
                <p className="text-xs text-charcoal-muted">
                  Start: {new Date(b.trekDate?.startDate).toDateString()} • {b.participantCount} participant(s)
                </p>
                <p className="text-sm font-semibold text-forest">Total: ₹{Number(b.totalAmount).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {b.invoice && (
                  <button onClick={() => downloadProtectedFile(`/invoices/${b.invoice.id}/pdf`, `${b.invoice.invoiceNumber}.pdf`)} className="btn-outline !px-4 !py-2">
                    <Download className="w-3.5 h-3.5" /> Invoice PDF
                  </button>
                )}
                {!['CANCELLED', 'REJECTED'].includes(b.status) && (
                  <button onClick={() => handleCancel(b.id)} className="px-4 py-2 rounded-full text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50">
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CustomerPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/payments/my').then((r) => setPayments(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-forest">Payment History</h1>
      <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-ivory text-xs uppercase text-forest border-b border-forest/10">
            <tr>
              <th className="p-4">Date</th>
              <th className="p-4">Booking</th>
              <th className="p-4">Method</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-4 text-xs">{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                <td className="p-4 font-medium">{p.roomBooking?.bookingCode || p.trekBooking?.bookingCode}</td>
                <td className="p-4 text-xs">{p.method}</td>
                <td className="p-4 font-semibold text-forest">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                <td className="p-4"><StatusBadge status={p.status} /></td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-charcoal-muted">No payment records yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CustomerProfile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    city: user?.customerProfile?.city || '',
    state: user?.customerProfile?.state || '',
    preferences: user?.customerProfile?.preferences || '',
  });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    await api.put('/auth/profile', profile);
    await refreshUser();
    setMsg('Profile updated successfully!');
  };

  const changePwd = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      setMsg('Password changed successfully!');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to change password');
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="font-display text-3xl font-bold text-forest">Profile & Security</h1>
      {msg && (
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 text-xs p-3 rounded-xl">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <form onSubmit={saveProfile} className="bg-white rounded-2xl p-6 border border-forest/10 space-y-4">
        <h2 className="font-display text-xl font-bold text-forest">Personal Information</h2>
        <input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Full Name" className="input-field" />
        <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Phone" className="input-field" />
        <div className="grid grid-cols-2 gap-3">
          <input value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} placeholder="City" className="input-field" />
          <input value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} placeholder="State" className="input-field" />
        </div>
        <textarea rows={2} value={profile.preferences} onChange={(e) => setProfile({ ...profile, preferences: e.target.value })} placeholder="Dietary or stay preferences" className="input-field" />
        <button type="submit" className="btn-primary">Save Profile</button>
      </form>

      <form onSubmit={changePwd} className="bg-white rounded-2xl p-6 border border-forest/10 space-y-4">
        <h2 className="font-display text-xl font-bold text-forest">Change Password</h2>
        <input required type="password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} placeholder="Current Password" className="input-field" />
        <input required type="password" minLength={6} value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} placeholder="New Password (min 6 chars)" className="input-field" />
        <button type="submit" className="btn-outline">Update Password</button>
      </form>
    </div>
  );
}
