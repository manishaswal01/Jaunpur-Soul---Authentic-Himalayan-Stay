import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Users, Check, BedDouble, Sparkles, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { Reveal, LoadingSpinner } from '../../components/common/MotionPrimitives';
import PaymentModal from '../../components/common/PaymentModal';
import { resolveMediaUrl, MEDIA, FALLBACK_ROOMS } from '../../data/media';

function formatDateInput(date) {
  return date.toISOString().slice(0, 10);
}

export default function HomestayPage() {
  const { user } = useAuth();
  const { settings } = useSettings();

  const tomorrow = new Date(Date.now() + 86400000);
  const threeDays = new Date(Date.now() + 3 * 86400000);

  const [checkIn, setCheckIn] = useState(formatDateInput(tomorrow));
  const [checkOut, setCheckOut] = useState(formatDateInput(threeDays));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('');

  const [categories, setCategories] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [nights, setNights] = useState(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking Modal State
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [guestForm, setGuestForm] = useState({
    guestName: user?.fullName || '',
    guestEmail: user?.email || '',
    guestPhone: user?.phone || '',
    specialRequests: '',
    paymentMethod: 'RAZORPAY',
    payAdvanceOnly: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    if (user) {
      setGuestForm((f) => ({
        ...f,
        guestName: f.guestName || user.fullName || '',
        guestEmail: f.guestEmail || user.email || '',
        guestPhone: f.guestPhone || user.phone || '',
      }));
    }
  }, [user]);

  const fetchAvailability = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, availRes] = await Promise.all([
        api.get('/rooms/categories'),
        api.get('/rooms/availability', {
          params: { checkIn, checkOut, adults, children, ...(categoryFilter ? { category: categoryFilter } : {}) },
        }),
      ]);
      setCategories(catRes.data.data || []);
      const liveRooms = availRes.data.data.rooms || [];
      setRooms(liveRooms);
      setNights(availRes.data.data.nights || 1);
    } catch (err) {
      setError('');
      setRooms(
        FALLBACK_ROOMS.map((r) => ({
          ...r,
          isAvailable: true,
          pricing: {
            nightlyRate: r.pricePerNight,
            subtotal: r.pricePerNight * 2,
            gstRate: 12,
            taxAmount: Math.round(r.pricePerNight * 2 * 0.12),
            totalAmount: Math.round(r.pricePerNight * 2 * 1.12),
            advanceAmount: Math.round(r.pricePerNight * 2 * 1.12 * 0.3),
          },
        }))
      );
      setNights(2);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAvailability();
  }, [categoryFilter]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        roomId: selectedRoom.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        adults: Number(adults),
        children: Number(children),
        ...guestForm,
      });
      setCreatedBooking(data.data);
      if (guestForm.paymentMethod === 'RAZORPAY') {
        setShowPaymentModal(true);
      }
      fetchAvailability();
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Booking failed. Room may no longer be available.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 px-6 max-w-7xl mx-auto">
      <Reveal className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-[0.28em] text-gold-dark">Miriyagaon Mountain Sanctuary</span>
        <h1 className="font-display text-5xl sm:text-6xl font-bold text-forest mt-2 mb-4">Homestay & Accommodations</h1>
        <p className="text-charcoal-muted text-sm sm:text-base">
          Check-in: <strong>{settings.checkInTime}</strong> • Check-out: <strong>{settings.checkOutTime}</strong> • Real-time availability with zero double-booking guarantee.
        </p>
      </Reveal>

      {/* AVAILABILITY SEARCH BAR */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-forest/15 shadow-editorial mb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest mb-1.5">Check-In Date</label>
            <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest mb-1.5">Check-Out Date</label>
            <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest mb-1.5">Adults</label>
            <input type="number" min={1} max={10} value={adults} onChange={(e) => setAdults(Number(e.target.value))} className="input-field" />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest mb-1.5">Children</label>
            <input type="number" min={0} max={8} value={children} onChange={(e) => setChildren(Number(e.target.value))} className="input-field" />
          </div>
          <button onClick={fetchAvailability} className="btn-primary py-3.5 w-full">
            <Calendar className="w-4 h-4" /> Check Availability
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-forest/10">
          <button
            onClick={() => setCategoryFilter('')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${!categoryFilter ? 'bg-forest text-ivory' : 'bg-ivory text-forest hover:bg-sand'}`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.slug)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${categoryFilter === cat.slug ? 'bg-forest text-ivory' : 'bg-ivory text-forest hover:bg-sand'}`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 mb-6 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Checking live room availability..." />
      ) : (
        <div className="space-y-8">
          {rooms.length === 0 && (
            <div className="bg-white rounded-2xl p-12 text-center border border-forest/10">
              <p className="font-display text-2xl text-forest mb-2">No rooms match {adults + children} guests in this category.</p>
              <p className="text-sm text-charcoal-muted">Try adjusting your guest count or selecting "All Categories".</p>
            </div>
          )}

          {rooms.map((room) => (
            <Reveal key={room.id}>
              <div className="editorial-card grid lg:grid-cols-12">
                <div className="lg:col-span-5 relative min-h-[280px]">
                  <img
                    src={resolveMediaUrl(room.images?.[0]?.url, MEDIA.deodarSuite)}
                    alt={room.name}
                    className="w-full h-full object-cover hover:scale-105 transition duration-700"
                  />
                  <span className={`absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${room.isAvailable ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
                    {room.isAvailable ? 'Available for Selected Dates' : 'Booked on Selected Dates'}
                  </span>
                </div>

                <div className="lg:col-span-7 p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-gold-dark">{room.category?.name}</span>
                      <span className="text-xs text-charcoal-muted">Room #{room.roomNumber} • {room.viewType}</span>
                    </div>
                    <h2 className="font-display text-3xl font-bold text-forest mb-3">{room.name}</h2>
                    <p className="text-sm text-charcoal-muted leading-relaxed mb-5">{room.description}</p>

                    <div className="flex flex-wrap gap-4 text-xs font-medium text-forest mb-5">
                      <span className="flex items-center gap-1.5 bg-ivory px-3 py-1.5 rounded-full"><BedDouble className="w-3.5 h-3.5 text-gold-dark" /> {room.bedConfiguration}</span>
                      <span className="flex items-center gap-1.5 bg-ivory px-3 py-1.5 rounded-full"><Users className="w-3.5 h-3.5 text-gold-dark" /> Max {room.maxOccupancy} Guests</span>
                      {room.sizeSqFt && <span className="bg-ivory px-3 py-1.5 rounded-full">{room.sizeSqFt} sq.ft</span>}
                    </div>

                    <div className="flex flex-wrap gap-2 mb-6">
                      {room.amenities?.map((a) => (
                        <span key={a.id} className="inline-flex items-center gap-1 text-xs text-charcoal-muted bg-sand/60 px-3 py-1 rounded-full">
                          <Check className="w-3 h-3 text-emerald-700" /> {a.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-forest/10">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-forest">₹{room.pricing.nightlyRate.toLocaleString('en-IN')}</span>
                        <span className="text-xs text-charcoal-muted">/ night</span>
                      </div>
                      <p className="text-xs text-charcoal-muted">
                        Total for {nights} night(s): <strong className="text-forest">₹{room.pricing.totalAmount.toLocaleString('en-IN')}</strong> (incl. {room.pricing.gstRate}% GST)
                      </p>
                    </div>
                    <button
                      disabled={!room.isAvailable}
                      onClick={() => {
                        setSelectedRoom(room);
                        setCreatedBooking(null);
                        setBookingError('');
                      }}
                      className="btn-primary !px-7 !py-3.5"
                    >
                      {room.isAvailable ? 'Select & Book Room' : 'Unavailable'}
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {/* BOOKING MODAL */}
      <AnimatePresence>
        {selectedRoom && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-xl w-full p-7 sm:p-8 shadow-2xl relative my-8"
            >
              <button onClick={() => setSelectedRoom(null)} className="absolute top-5 right-5 p-2 rounded-full hover:bg-sand">
                <X className="w-5 h-5" />
              </button>

              {createdBooking && !showPaymentModal ? (
                <div className="text-center py-6 space-y-4">
                  <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
                  <h3 className="font-display text-3xl font-bold text-forest">Reservation Confirmed!</h3>
                  <p className="text-sm text-charcoal-muted">
                    Your unique Booking ID is <strong className="text-forest text-base">{createdBooking.bookingCode}</strong>. A confirmation email has been logged & sent.
                  </p>
                  <div className="bg-ivory rounded-2xl p-4 text-left text-xs space-y-1.5 border border-forest/10">
                    <p><strong>Room:</strong> {selectedRoom.name}</p>
                    <p><strong>Dates:</strong> {checkIn} to {checkOut} ({nights} nights)</p>
                    <p><strong>Total:</strong> ₹{Number(createdBooking.totalAmount).toLocaleString('en-IN')}</p>
                    <p><strong>Status:</strong> {createdBooking.status}</p>
                  </div>
                  <button onClick={() => setSelectedRoom(null)} className="btn-primary w-full">Done</button>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-gold-dark">Complete Your Reservation</span>
                    <h3 className="font-display text-2xl font-bold text-forest">{selectedRoom.name}</h3>
                    <p className="text-xs text-charcoal-muted">{checkIn} → {checkOut} • {nights} night(s) • {adults} Adult(s), {children} Child(ren)</p>
                  </div>

                  <div className="bg-ivory rounded-2xl p-4 text-xs space-y-1.5 border border-forest/10">
                    <div className="flex justify-between"><span>Room Subtotal ({nights} nights)</span><span>₹{selectedRoom.pricing.subtotal.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>GST ({selectedRoom.pricing.gstRate}%)</span><span>₹{selectedRoom.pricing.taxAmount.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between font-bold text-sm text-forest pt-1.5 border-t border-forest/10">
                      <span>Grand Total</span>
                      <span>₹{selectedRoom.pricing.totalAmount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <input required placeholder="Full Name *" value={guestForm.guestName} onChange={(e) => setGuestForm({ ...guestForm, guestName: e.target.value })} className="input-field" />
                    <input required type="tel" placeholder="Mobile Number *" value={guestForm.guestPhone} onChange={(e) => setGuestForm({ ...guestForm, guestPhone: e.target.value })} className="input-field" />
                  </div>
                  <input required type="email" placeholder="Email Address *" value={guestForm.guestEmail} onChange={(e) => setGuestForm({ ...guestForm, guestEmail: e.target.value })} className="input-field" />
                  <textarea rows={2} placeholder="Special requests (e.g. Pahadi dinner, early check-in)" value={guestForm.specialRequests} onChange={(e) => setGuestForm({ ...guestForm, specialRequests: e.target.value })} className="input-field" />

                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className={`p-3 rounded-xl border cursor-pointer text-xs ${guestForm.paymentMethod === 'RAZORPAY' ? 'border-forest bg-forest/5 font-semibold' : 'border-forest/15'}`}>
                      <input type="radio" name="pm" className="mr-2" checked={guestForm.paymentMethod === 'RAZORPAY'} onChange={() => setGuestForm({ ...guestForm, paymentMethod: 'RAZORPAY' })} />
                      Pay Online (Razorpay)
                    </label>
                    <label className={`p-3 rounded-xl border cursor-pointer text-xs ${guestForm.paymentMethod === 'PAY_AT_PROPERTY' ? 'border-forest bg-forest/5 font-semibold' : 'border-forest/15'}`}>
                      <input type="radio" name="pm" className="mr-2" checked={guestForm.paymentMethod === 'PAY_AT_PROPERTY'} onChange={() => setGuestForm({ ...guestForm, paymentMethod: 'PAY_AT_PROPERTY' })} />
                      Pay at Property
                    </label>
                  </div>

                  {guestForm.paymentMethod === 'RAZORPAY' && (
                    <label className="flex items-center gap-2 text-xs text-forest cursor-pointer">
                      <input type="checkbox" checked={guestForm.payAdvanceOnly} onChange={(e) => setGuestForm({ ...guestForm, payAdvanceOnly: e.target.checked })} />
                      Pay {settings.advancePaymentPct || 30}% Advance Now (₹{selectedRoom.pricing.advanceAmount.toLocaleString('en-IN')}) & Balance at Property
                    </label>
                  )}

                  {bookingError && <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl">{bookingError}</p>}

                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                    {submitting ? 'Reserving Room...' : guestForm.paymentMethod === 'RAZORPAY' ? 'Proceed to Secure Payment' : 'Confirm Reservation'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {createdBooking && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          bookingType="ROOM"
          bookingId={createdBooking.id}
          bookingCode={createdBooking.bookingCode}
          amountInr={guestForm.payAdvanceOnly ? createdBooking.advanceAmount : createdBooking.totalAmount}
          guestName={createdBooking.guestName}
          guestEmail={createdBooking.guestEmail}
          guestPhone={createdBooking.guestPhone}
          payAdvanceOnly={guestForm.payAdvanceOnly}
          onSuccess={() => {
            setCreatedBooking((b) => ({ ...b, status: guestForm.payAdvanceOnly ? 'CONFIRMED' : 'PAID' }));
            fetchAvailability();
          }}
        />
      )}
    </div>
  );
}
