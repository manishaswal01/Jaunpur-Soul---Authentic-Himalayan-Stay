import React, { useEffect, useState } from 'react';
import { Download, Search, Plus, Trash2, Sparkles } from 'lucide-react';
import api, { downloadProtectedFile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge, LoadingSpinner } from '../../components/common/MotionPrimitives';
import { resolveMediaUrl, MEDIA } from '../../data/media';

export function AdminBookingsPage() {
  const { user, hasPermission } = useAuth();
  const isKitchen = user?.role === 'KITCHEN';
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/bookings', { params: { ...(search ? { search } : {}), ...(statusFilter ? { status: statusFilter } : {}) } })
      .then((r) => setBookings(r.data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter]);

  const updateStatus = async (id, payload) => {
    await api.patch(`/bookings/${id}/status`, payload);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-forest">{isKitchen ? 'Kitchen & Meal Requests' : 'Homestay Bookings'}</h1>
        {hasPermission('bookings:manage') && (
          <button onClick={() => downloadProtectedFile('/bookings/export/csv', 'jaunpur-soul-bookings.csv')} className="btn-outline !py-2">
            <Download className="w-4 h-4" /> Export CSV Report
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl p-4 border border-forest/10 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-charcoal-muted" />
          <input
            placeholder="Search by booking ID, guest name, phone, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            className="input-field !pl-10 !py-2.5"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field !w-auto !py-2.5">
          <option value="">All Statuses</option>
          {['PENDING', 'PAYMENT_PENDING', 'CONFIRMED', 'PAID', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'REJECTED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button onClick={load} className="btn-primary !py-2.5">Search</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-ivory text-xs uppercase text-forest border-b border-forest/10">
              <tr>
                <th className="p-4">Booking</th>
                <th className="p-4">Guest</th>
                <th className="p-4">Room & Dates</th>
                <th className="p-4">{isKitchen ? 'Guests & Meal Notes' : 'Amount'}</th>
                <th className="p-4">Status</th>
                {!isKitchen && <th className="p-4">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="p-4 font-mono text-xs font-bold text-gold-dark">{b.bookingCode}</td>
                  <td className="p-4">
                    <div className="font-semibold text-forest">{b.guestName}</div>
                    {!isKitchen && <div className="text-xs text-charcoal-muted">{b.guestPhone} • {b.guestEmail}</div>}
                  </td>
                  <td className="p-4 text-xs">
                    <div className="font-medium">{b.room?.name}</div>
                    <div className="text-charcoal-muted">{new Date(b.checkInDate).toLocaleDateString('en-IN')} → {new Date(b.checkOutDate).toLocaleDateString('en-IN')} ({b.nights}N)</div>
                  </td>
                  <td className="p-4 text-xs">
                    {isKitchen ? (
                      <>
                        <div className="font-semibold text-forest">{b.adults || 0} Adults, {b.children || 0} Kids</div>
                        <div className="text-charcoal-muted max-w-xs">{b.specialRequests || 'Standard meal plan'}</div>
                      </>
                    ) : (
                      <>
                        <div className="font-bold text-forest">₹{Number(b.totalAmount).toLocaleString('en-IN')}</div>
                        <div className="text-charcoal-muted">Paid: ₹{Number(b.paidAmount).toLocaleString('en-IN')}</div>
                      </>
                    )}
                  </td>
                  <td className="p-4 space-y-1">
                    <div><StatusBadge status={b.status} /></div>
                    {!isKitchen && <div><StatusBadge status={b.paymentStatus} /></div>}
                  </td>
                  {!isKitchen && (
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {hasPermission('bookings:manage') && (
                        <>
                          {['PENDING', 'PAYMENT_PENDING'].includes(b.status) && (
                            <button onClick={() => updateStatus(b.id, { status: 'CONFIRMED' })} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold">Confirm</button>
                          )}
                          {['CONFIRMED', 'PAID'].includes(b.status) && (
                            <button onClick={() => updateStatus(b.id, { status: 'CHECKED_IN' })} className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold">Check In</button>
                          )}
                          {b.status === 'CHECKED_IN' && (
                            <button onClick={() => updateStatus(b.id, { status: 'CHECKED_OUT' })} className="px-2.5 py-1 rounded-lg bg-slate-700 text-white text-[11px] font-semibold">Check Out</button>
                          )}
                          {b.paymentStatus !== 'PAID' && (
                            <button onClick={() => updateStatus(b.id, { paymentStatus: 'PAID', paidAmount: Number(b.totalAmount) })} className="px-2.5 py-1 rounded-lg bg-gold text-charcoal text-[11px] font-semibold">Mark Paid</button>
                          )}
                          {!['CANCELLED', 'REJECTED', 'CHECKED_OUT'].includes(b.status) && (
                            <button onClick={() => updateStatus(b.id, { status: 'CANCELLED', cancellationReason: 'Cancelled by admin' })} className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-[11px] font-semibold">Cancel</button>
                          )}
                        </>
                      )}
                      {b.invoice && (
                        <button onClick={() => downloadProtectedFile(`/invoices/${b.invoice.id}/pdf`, `${b.invoice.invoiceNumber}.pdf`)} className="px-2.5 py-1 rounded-lg border border-forest/20 text-forest text-[11px] font-semibold">
                          PDF
                        </button>
                      )}
                    </div>
                  </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminRoomsPage() {
  const { hasPermission } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newRoom, setNewRoom] = useState({
    roomNumber: '', name: '', categoryId: '', description: '', bedConfiguration: '1 King Bed',
    maxAdults: 2, maxChildren: 1, maxOccupancy: 3, pricePerNight: 3500, viewType: 'Himalayan Valley',
  });

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/rooms', { params: { includeInactive: 'true' } }), api.get('/rooms/categories')])
      .then(([r, c]) => {
        setRooms(r.data.data || []);
        setCategories(c.data.data || []);
        if (c.data.data?.[0] && !newRoom.categoryId) setNewRoom((nr) => ({ ...nr, categoryId: c.data.data[0].id }));
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    await api.post('/rooms', {
      ...newRoom,
      images: ['/images/homestay-heritage.jpg'],
      amenities: ['Mountain View', 'Organic Breakfast', 'Hot Water', 'Wi-Fi'],
    });
    setShowAdd(false);
    setNewRoom({ ...newRoom, roomNumber: '', name: '' });
    load();
  };

  const toggleActive = async (room) => {
    await api.put(`/rooms/${room.id}`, { isActive: !room.isActive });
    load();
  };

  const updateHousekeeping = async (id, status) => {
    await api.patch(`/rooms/${id}/housekeeping`, { housekeepingStatus: status });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this room?')) return;
    try {
      await api.delete(`/rooms/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Cannot delete room');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest">Rooms & Housekeeping</h1>
          <p className="text-xs text-charcoal-muted mt-1">Manage homestay inventory, pricing, availability, and cleaning status.</p>
        </div>
        {hasPermission('rooms:write') && (
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary !py-2.5">
            <Plus className="w-4 h-4" /> Add Room
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleCreateRoom} className="bg-white rounded-2xl p-6 border border-forest/15 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input required placeholder="Room Number (e.g. JS-105)" value={newRoom.roomNumber} onChange={(e) => setNewRoom({ ...newRoom, roomNumber: e.target.value })} className="input-field" />
          <input required placeholder="Room Name" value={newRoom.name} onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })} className="input-field" />
          <select required value={newRoom.categoryId} onChange={(e) => setNewRoom({ ...newRoom, categoryId: e.target.value })} className="input-field">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input required type="number" placeholder="Price / Night (INR)" value={newRoom.pricePerNight} onChange={(e) => setNewRoom({ ...newRoom, pricePerNight: Number(e.target.value) })} className="input-field" />
          <input placeholder="Bed Configuration" value={newRoom.bedConfiguration} onChange={(e) => setNewRoom({ ...newRoom, bedConfiguration: e.target.value })} className="input-field" />
          <input type="number" placeholder="Max Occupancy" value={newRoom.maxOccupancy} onChange={(e) => setNewRoom({ ...newRoom, maxOccupancy: Number(e.target.value) })} className="input-field" />
          <textarea placeholder="Description" value={newRoom.description} onChange={(e) => setNewRoom({ ...newRoom, description: e.target.value })} className="input-field sm:col-span-2 lg:col-span-3" />
          <button type="submit" className="btn-primary">Create Room</button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {rooms.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl p-5 border border-forest/10 shadow-card flex flex-col justify-between gap-4">
            <div className="flex gap-4">
              <img src={resolveMediaUrl(r.images?.[0]?.url, MEDIA.homestay)} alt={r.name} className="w-24 h-24 rounded-xl object-cover shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-gold-dark">{r.roomNumber}</span>
                  <StatusBadge status={r.housekeepingStatus} />
                </div>
                <h3 className="font-display text-lg font-bold text-forest">{r.name}</h3>
                <p className="text-xs text-charcoal-muted">{r.category?.name} • Max {r.maxOccupancy} guests</p>
                <p className="text-sm font-bold text-forest mt-1">₹{Number(r.pricePerNight).toLocaleString('en-IN')} / night</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-forest/10">
              {hasPermission('housekeeping:manage') && (
                <div className="flex items-center gap-1.5 text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-gold-dark" />
                  <select
                    value={r.housekeepingStatus}
                    onChange={(e) => updateHousekeeping(r.id, e.target.value)}
                    className="rounded-lg border border-forest/20 px-2 py-1 text-xs"
                  >
                    {['CLEAN', 'DIRTY', 'INSPECTING', 'MAINTENANCE'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}

              {hasPermission('rooms:write') && (
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleActive(r)} className="px-3 py-1 rounded-lg border border-forest/20 text-xs font-semibold">
                    {r.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => handleDelete(r.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
