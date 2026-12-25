import React, { useEffect, useState } from 'react';
import { Plus, Search, Users, Compass } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge, LoadingSpinner } from '../../components/common/MotionPrimitives';

export function AdminTreksPage() {
  const { user, hasPermission } = useAuth();
  const isGuideOnly = user?.role === 'TREK_GUIDE';
  const [treks, setTreks] = useState([]);
  const [trekBookings, setTrekBookings] = useState([]);
  const [assignedDates, setAssignedDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newTrek, setNewTrek] = useState({
    name: '', description: '', difficulty: 'MODERATE', durationDays: 2, durationLabel: '2 Days / 1 Night',
    distanceKm: 12, startingPoint: 'Miriyagaon', endingPoint: 'Nainbagh', maxGroupSize: 12, minAge: 12, pricePerPerson: 2800,
  });

  const load = () => {
    setLoading(true);
    if (isGuideOnly) {
      api.get('/treks/my-assignments').then((r) => setAssignedDates(r.data.data || [])).finally(() => setLoading(false));
    } else {
      Promise.all([
        api.get('/treks', { params: { includeInactive: 'true' } }),
        api.get('/trek-bookings'),
      ])
        .then(([t, b]) => {
          setTreks(t.data.data || []);
          setTrekBookings(b.data.data || []);
        })
        .finally(() => setLoading(false));
    }
  };
  useEffect(load, []);

  const handleCreateTrek = async (e) => {
    e.preventDefault();
    await api.post('/treks', newTrek);
    setShowAdd(false);
    setNewTrek({ ...newTrek, name: '', description: '' });
    load();
  };

  const updateProgress = async (dateId, progressStatus) => {
    await api.patch(`/treks/dates/${dateId}`, { progressStatus });
    load();
  };

  const updateBooking = async (id, status) => {
    await api.patch(`/trek-bookings/${id}/status`, { status });
    load();
  };

  if (loading) return <LoadingSpinner />;

  if (isGuideOnly) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-bold text-forest">My Assigned Treks (Guide View)</h1>
        <div className="space-y-4">
          {assignedDates.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl p-6 border border-forest/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-forest">{d.trek?.name}</h3>
                  <p className="text-xs text-charcoal-muted">
                    {new Date(d.startDate).toDateString()} • {d.bookedSlots}/{d.maxParticipants} Participants
                  </p>
                </div>
                <select
                  value={d.progressStatus}
                  onChange={(e) => updateProgress(d.id, e.target.value)}
                  className="input-field !w-auto !py-2 text-xs font-semibold"
                >
                  {['SCHEDULED', 'BRIEFING', 'IN_PROGRESS', 'SUMMIT_REACHED', 'COMPLETED', 'CANCELLED'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="text-xs text-charcoal-muted">
                Participants: {d.bookings?.flatMap((b) => b.participants).map((p) => `${p.fullName} (${p.age})`).join(', ') || 'None yet'}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest">Trekking Operations</h1>
          <p className="text-xs text-charcoal-muted mt-1">Manage verified trek packages, dates, capacity limits, guides, and trek reservations.</p>
        </div>
        {hasPermission('treks:manage') && (
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary !py-2.5"><Plus className="w-4 h-4" /> Create Trek</button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleCreateTrek} className="bg-white rounded-2xl p-6 border border-forest/15 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input required placeholder="Trek Name" value={newTrek.name} onChange={(e) => setNewTrek({ ...newTrek, name: e.target.value })} className="input-field" />
          <select value={newTrek.difficulty} onChange={(e) => setNewTrek({ ...newTrek, difficulty: e.target.value })} className="input-field">
            {['EASY', 'MODERATE', 'CHALLENGING', 'DIFFICULT'].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input required type="number" placeholder="Price / Person (INR)" value={newTrek.pricePerPerson} onChange={(e) => setNewTrek({ ...newTrek, pricePerPerson: Number(e.target.value) })} className="input-field" />
          <input required placeholder="Starting Point" value={newTrek.startingPoint} onChange={(e) => setNewTrek({ ...newTrek, startingPoint: e.target.value })} className="input-field" />
          <input required placeholder="Ending Point" value={newTrek.endingPoint} onChange={(e) => setNewTrek({ ...newTrek, endingPoint: e.target.value })} className="input-field" />
          <input type="number" placeholder="Max Group Size" value={newTrek.maxGroupSize} onChange={(e) => setNewTrek({ ...newTrek, maxGroupSize: Number(e.target.value) })} className="input-field" />
          <textarea required placeholder="Verified trek description" value={newTrek.description} onChange={(e) => setNewTrek({ ...newTrek, description: e.target.value })} className="input-field sm:col-span-2 lg:col-span-3" />
          <button type="submit" className="btn-primary">Save Trek Package</button>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        {treks.map((t) => (
          <div key={t.id} className="bg-white rounded-2xl p-5 border border-forest/10 shadow-card">
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gold/20 text-gold-dark">{t.difficulty}</span>
              <span className="font-bold text-forest">₹{Number(t.pricePerPerson).toLocaleString('en-IN')}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-forest">{t.name}</h3>
            <p className="text-xs text-charcoal-muted mt-1">{t.durationLabel} • Max {t.maxGroupSize} trekkers</p>
            <div className="mt-3 space-y-1.5">
              {t.dates?.slice(0, 3).map((d) => (
                <div key={d.id} className="text-[11px] bg-ivory px-3 py-1.5 rounded-lg flex justify-between">
                  <span>{new Date(d.startDate).toLocaleDateString('en-IN')}</span>
                  <span className="font-semibold text-forest">{d.bookedSlots}/{d.maxParticipants} booked</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
        <div className="p-5 border-b border-forest/10 font-display text-xl font-bold text-forest flex items-center gap-2">
          <Compass className="w-5 h-5 text-gold-dark" /> Trek Bookings ({trekBookings.length})
        </div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-ivory text-xs uppercase text-forest">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Trek & Date</th>
              <th className="p-4">Lead Contact</th>
              <th className="p-4">Participants</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {trekBookings.map((b) => (
              <tr key={b.id}>
                <td className="p-4 font-mono text-xs font-bold text-gold-dark">{b.bookingCode}</td>
                <td className="p-4">
                  <div className="font-semibold text-forest">{b.trek?.name}</div>
                  <div className="text-xs text-charcoal-muted">{new Date(b.trekDate?.startDate).toLocaleDateString('en-IN')}</div>
                </td>
                <td className="p-4 text-xs">{b.contactName}<br />{b.contactPhone}</td>
                <td className="p-4 text-xs">{b.participantCount} ({b.participants?.map((p) => p.fullName).join(', ')})</td>
                <td className="p-4"><StatusBadge status={b.status} /></td>
                <td className="p-4">
                  {hasPermission('treks:manage') ? (
                    <div className="flex gap-1.5">
                      {b.status !== 'CONFIRMED' && b.status !== 'CANCELLED' && (
                        <button onClick={() => updateBooking(b.id, 'CONFIRMED')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px]">Confirm</button>
                      )}
                      {b.status !== 'CANCELLED' && (
                        <button onClick={() => updateBooking(b.id, 'CANCELLED')} className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-[11px]">Cancel</button>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-charcoal-muted">View only</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/admin/customers', { params: search ? { search } : {} }).then((r) => setCustomers(r.data.data || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const toggle = async (id) => {
    await api.patch(`/admin/customers/${id}/toggle`);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-forest flex items-center gap-2"><Users className="w-7 h-7 text-gold-dark" /> Customer Directory</h1>
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-charcoal-muted" />
          <input placeholder="Search guests..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} className="input-field !pl-10 !py-2.5" />
        </div>
        <button onClick={load} className="btn-primary !py-2.5">Search</button>
      </div>
      {loading ? <LoadingSpinner /> : (
        <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory text-xs uppercase text-forest">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Bookings</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-semibold text-forest">{c.fullName}</td>
                  <td className="p-4 text-xs">{c.email}<br />{c.phone || '—'}</td>
                  <td className="p-4 text-xs">{c._count?.roomBookings || 0} Stays • {c._count?.trekBookings || 0} Treks</td>
                  <td className="p-4"><StatusBadge status={c.isActive ? 'CONFIRMED' : 'CANCELLED'} /></td>
                  <td className="p-4">
                    <button onClick={() => toggle(c.id)} className="px-3 py-1 rounded-lg border border-forest/20 text-xs font-semibold">
                      {c.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminStaffPage() {
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', roleName: 'RECEPTIONIST', department: '', designation: '' });

  const load = () => {
    setLoading(true);
    setError('');
    api.get('/admin/staff')
      .then((r) => {
        setStaff(r.data.data.staff || []);
        setRoles(r.data.data.roles || []);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Staff list load nahi ho saki. Backend server & database sync check karein.');
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const createStaff = async (e) => {
    e.preventDefault();
    await api.post('/admin/staff', form);
    setForm({ fullName: '', email: '', phone: '', password: '', roleName: 'RECEPTIONIST', department: '', designation: '' });
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-forest">Staff & Role-Based Access Control</h1>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-4 rounded-2xl">
          {error}
        </div>
      )}

      <form onSubmit={createStaff} className="bg-white rounded-2xl p-6 border border-forest/10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
        <input required type="email" placeholder="Staff Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
        <input required type="password" minLength={6} placeholder="Initial Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
        <select value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value })} className="input-field">
          {['SUPER_ADMIN', 'RECEPTIONIST', 'TREK_GUIDE', 'HOUSEKEEPING', 'KITCHEN'].map((r) => (
            <option key={r} value={r}>{r.replace('_', ' ')}</option>
          ))}
        </select>
        <input placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="input-field" />
        <button type="submit" className="btn-primary">Add Staff Member</button>
      </form>

      <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-ivory text-xs uppercase text-forest">
            <tr>
              <th className="p-4">Staff Member</th>
              <th className="p-4">Role</th>
              <th className="p-4">Department</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="p-4">
                  <div className="font-semibold text-forest">{s.fullName}</div>
                  <div className="text-xs text-charcoal-muted">{s.email} • {s.phone}</div>
                </td>
                <td className="p-4"><span className="px-2.5 py-1 rounded-full bg-forest/10 text-forest text-xs font-bold">{s.role?.name}</span></td>
                <td className="p-4 text-xs">{s.staffProfile?.department || '—'}</td>
                <td className="p-4"><StatusBadge status={s.isActive ? 'CONFIRMED' : 'CANCELLED'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
