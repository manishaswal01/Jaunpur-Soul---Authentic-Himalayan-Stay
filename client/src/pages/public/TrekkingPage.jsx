import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, Calendar, Users, MapPin, Check, X, ShieldAlert, Backpack, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Reveal, LoadingSpinner } from '../../components/common/MotionPrimitives';
import PaymentModal from '../../components/common/PaymentModal';
import { resolveMediaUrl, MEDIA, FALLBACK_TREKS } from '../../data/media';

export default function TrekkingPage() {
  const { user } = useAuth();
  const [treks, setTreks] = useState([]);
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedTrek, setSelectedTrek] = useState(null);
  const [selectedDateId, setSelectedDateId] = useState('');
  const [participantCount, setParticipantCount] = useState(1);
  const [participants, setParticipants] = useState([{ fullName: user?.fullName || '', age: 24, gender: 'Other', emergencyContact: '' }]);
  const [contact, setContact] = useState({
    contactName: user?.fullName || '',
    contactEmail: user?.email || '',
    contactPhone: user?.phone || '',
    specialRequests: '',
    paymentMethod: 'RAZORPAY',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);
  const [showPayment, setShowPayment] = useState(false);

  const loadTreks = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/treks', { params: difficulty ? { difficulty } : {} });
      const list = data.data || [];
      setTreks(
        list.length > 0
          ? list
          : difficulty
          ? FALLBACK_TREKS.filter((t) => t.difficulty === difficulty)
          : FALLBACK_TREKS
      );
    } catch {
      setTreks(
        difficulty
          ? FALLBACK_TREKS.filter((t) => t.difficulty === difficulty)
          : FALLBACK_TREKS
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTreks();
  }, [difficulty]);

  const openTrekModal = (trek) => {
    setSelectedTrek(trek);
    setSelectedDateId(trek.dates?.[0]?.id || '');
    setParticipantCount(1);
    setParticipants([{ fullName: user?.fullName || '', age: 24, gender: 'Other', emergencyContact: '' }]);
    setContact({
      contactName: user?.fullName || '',
      contactEmail: user?.email || '',
      contactPhone: user?.phone || '',
      specialRequests: '',
      paymentMethod: 'RAZORPAY',
    });
    setCreatedBooking(null);
    setError('');
  };

  const handleCountChange = (count) => {
    const n = Math.max(1, Math.min(20, Number(count)));
    setParticipantCount(n);
    setParticipants((prev) => {
      const next = [...prev];
      while (next.length < n) next.push({ fullName: '', age: 24, gender: 'Other', emergencyContact: '' });
      return next.slice(0, n);
    });
  };

  const handleBookTrek = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/trek-bookings', {
        trekId: selectedTrek.id,
        trekDateId: selectedDateId,
        participantCount,
        ...contact,
        participants: participants.map((p) => ({ ...p, age: Number(p.age) })),
      });
      setCreatedBooking(data.data);
      if (contact.paymentMethod === 'RAZORPAY') setShowPayment(true);
      loadTreks();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete trek booking');
    } finally {
      setSubmitting(false);
    }
  };

  const activeDateObj = selectedTrek?.dates?.find((d) => d.id === selectedDateId);

  return (
    <div className="pt-28 pb-24 px-6 max-w-7xl mx-auto">
      <Reveal className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-[0.28em] text-gold-dark">Himalayan Expeditions</span>
        <h1 className="font-display text-5xl sm:text-6xl font-bold text-forest mt-2 mb-4">Trekking Adventures</h1>
        <p className="text-sm sm:text-base text-charcoal-muted">
          Explore curated ridge trails, forest walks, and alpine camps around Jaunpur & Tehri Garhwal with real-time slot capacity management.
        </p>
      </Reveal>

      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {['', 'EASY', 'MODERATE', 'CHALLENGING', 'DIFFICULT'].map((diff) => (
          <button
            key={diff || 'ALL'}
            onClick={() => setDifficulty(diff)}
            className={`px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition ${difficulty === diff ? 'bg-forest text-ivory' : 'bg-white border border-forest/15 text-forest hover:bg-sand'}`}
          >
            {diff || 'All Levels'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading trekking packages..." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {treks.map((trek) => (
            <Reveal key={trek.id}>
              <div className="editorial-card h-full flex flex-col">
                <div className="relative h-60">
                  <img src={resolveMediaUrl(trek.coverImage, MEDIA.trekRidge)} alt={trek.name} className="w-full h-full object-cover hover:scale-105 transition duration-700" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-gold text-charcoal text-[10px] font-bold uppercase">
                    {trek.difficulty}
                  </span>
                  {trek.isDemoContent && (
                    <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-semibold">
                      Demo Package
                    </span>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap gap-3 text-xs text-gold-dark font-semibold mb-2">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {trek.durationLabel}</span>
                      {trek.distanceKm && <span>• {trek.distanceKm} km</span>}
                      <span>• Min Age {trek.minAge}+</span>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-forest mb-2">{trek.name}</h2>
                    <p className="text-sm text-charcoal-muted line-clamp-3 mb-4">{trek.description}</p>
                    <p className="text-xs text-charcoal-muted flex items-center gap-1.5 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-forest" /> {trek.startingPoint} → {trek.endingPoint}
                    </p>
                    <p className="text-xs text-charcoal-muted flex items-center gap-1.5 mb-4">
                      <Users className="w-3.5 h-3.5 text-forest" /> Max {trek.maxGroupSize} trekkers • {trek.dates?.length || 0} upcoming dates
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-forest/10">
                    <div>
                      <span className="text-2xl font-bold text-forest">₹{Number(trek.pricePerPerson).toLocaleString('en-IN')}</span>
                      <span className="text-xs text-charcoal-muted"> / person</span>
                    </div>
                    <button onClick={() => openTrekModal(trek)} className="btn-primary !px-5 !py-2.5">
                      Details & Book
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {/* TREK DETAIL & BOOKING MODAL */}
      <AnimatePresence>
        {selectedTrek && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-9 shadow-2xl relative my-8"
            >
              <button onClick={() => setSelectedTrek(null)} className="absolute top-5 right-5 p-2 rounded-full hover:bg-sand">
                <X className="w-5 h-5" />
              </button>

              {createdBooking && !showPayment ? (
                <div className="text-center py-10 space-y-4">
                  <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
                  <h3 className="font-display text-3xl font-bold text-forest">Trek Reservation Confirmed!</h3>
                  <p className="text-sm text-charcoal-muted">Booking ID: <strong className="text-forest">{createdBooking.bookingCode}</strong></p>
                  <button onClick={() => setSelectedTrek(null)} className="btn-primary">Close</button>
                </div>
              ) : (
                <div className="grid lg:grid-cols-12 gap-8">
                  {/* Left: Full Trek Info */}
                  <div className="lg:col-span-6 space-y-5">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-gold-dark">{selectedTrek.difficulty} • {selectedTrek.durationLabel}</span>
                      <h2 className="font-display text-3xl font-bold text-forest mt-1">{selectedTrek.name}</h2>
                      {selectedTrek.isDemoContent && (
                        <p className="mt-2 text-xs bg-amber-50 border border-amber-200 text-amber-800 p-2.5 rounded-xl flex items-center gap-2">
                          <ShieldAlert className="w-4 h-4 shrink-0" /> Demo trekking package — verified route, permits & guide credentials are configurable in Admin &gt; Trekking.
                        </p>
                      )}
                    </div>
                    <p className="text-sm text-charcoal-muted leading-relaxed">{selectedTrek.description}</p>

                    {Array.isArray(selectedTrek.itinerary) && selectedTrek.itinerary.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-forest mb-2">Itinerary</h4>
                        <div className="space-y-2.5">
                          {selectedTrek.itinerary.map((step, i) => (
                            <div key={i} className="bg-ivory p-3 rounded-xl border border-forest/10 text-xs">
                              <p className="font-bold text-forest">Day {step.day}: {step.title}</p>
                              <p className="text-charcoal-muted mt-0.5">{step.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <h4 className="font-bold uppercase tracking-wider text-emerald-800 mb-1.5">Included</h4>
                        <ul className="space-y-1 text-charcoal-muted">
                          {selectedTrek.inclusions?.map((inc, i) => <li key={i} className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />{inc}</li>)}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-bold uppercase tracking-wider text-red-700 mb-1.5">Excluded</h4>
                        <ul className="space-y-1 text-charcoal-muted">
                          {selectedTrek.exclusions?.map((exc, i) => <li key={i}>• {exc}</li>)}
                        </ul>
                      </div>
                    </div>

                    {selectedTrek.equipment?.length > 0 && (
                      <div className="text-xs">
                        <h4 className="font-bold uppercase tracking-wider text-forest mb-1.5 flex items-center gap-1.5"><Backpack className="w-4 h-4" /> Required Equipment</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedTrek.equipment.map((eq, i) => <span key={i} className="bg-sand px-2.5 py-1 rounded-full">{eq}</span>)}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Booking Form */}
                  <form onSubmit={handleBookTrek} className="lg:col-span-6 bg-ivory rounded-2xl p-6 border border-forest/10 space-y-4">
                    <h3 className="font-display text-2xl font-bold text-forest flex items-center gap-2"><Compass className="w-5 h-5 text-gold-dark" /> Book Your Trek</h3>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-forest mb-1">Select Trek Date *</label>
                      <select required value={selectedDateId} onChange={(e) => setSelectedDateId(e.target.value)} className="input-field">
                        {selectedTrek.dates?.map((d) => (
                          <option key={d.id} value={d.id} disabled={d.availableSlots <= 0}>
                            {new Date(d.startDate).toDateString()} — {d.availableSlots} slot(s) left {d.guide ? `(${d.guide.fullName})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-forest mb-1">Number of Participants (Max {activeDateObj?.availableSlots || selectedTrek.maxGroupSize})</label>
                      <input type="number" min={1} max={activeDateObj?.availableSlots || selectedTrek.maxGroupSize} value={participantCount} onChange={(e) => handleCountChange(e.target.value)} className="input-field" />
                    </div>

                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                      <p className="text-[11px] font-bold uppercase text-forest">Participant Details (Min age {selectedTrek.minAge})</p>
                      {participants.map((p, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 bg-white p-2.5 rounded-xl border border-forest/10">
                          <input
                            required
                            placeholder={`Trekker ${idx + 1} Name *`}
                            value={p.fullName}
                            onChange={(e) => {
                              const next = [...participants];
                              next[idx].fullName = e.target.value;
                              setParticipants(next);
                            }}
                            className="col-span-8 text-xs border-b border-forest/15 py-1 outline-none"
                          />
                          <input
                            required
                            type="number"
                            min={selectedTrek.minAge}
                            max={80}
                            placeholder="Age"
                            value={p.age}
                            onChange={(e) => {
                              const next = [...participants];
                              next[idx].age = e.target.value;
                              setParticipants(next);
                            }}
                            className="col-span-4 text-xs border-b border-forest/15 py-1 outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input required placeholder="Lead Contact Name *" value={contact.contactName} onChange={(e) => setContact({ ...contact, contactName: e.target.value })} className="input-field !py-2.5" />
                      <input required type="tel" placeholder="Mobile Number *" value={contact.contactPhone} onChange={(e) => setContact({ ...contact, contactPhone: e.target.value })} className="input-field !py-2.5" />
                    </div>
                    <input required type="email" placeholder="Email Address *" value={contact.contactEmail} onChange={(e) => setContact({ ...contact, contactEmail: e.target.value })} className="input-field !py-2.5" />

                    <div className="bg-white rounded-xl p-3.5 border border-forest/10 text-xs flex justify-between items-center">
                      <span>Estimated Total ({participantCount} × ₹{Number(selectedTrek.pricePerPerson).toLocaleString('en-IN')} + GST)</span>
                      <strong className="text-base text-forest">
                        ₹{Math.round(Number(selectedTrek.pricePerPerson) * participantCount * 1.12).toLocaleString('en-IN')}
                      </strong>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className={`p-2.5 rounded-xl border cursor-pointer ${contact.paymentMethod === 'RAZORPAY' ? 'border-forest bg-forest/5 font-semibold' : 'border-forest/15'}`}>
                        <input type="radio" className="mr-1.5" checked={contact.paymentMethod === 'RAZORPAY'} onChange={() => setContact({ ...contact, paymentMethod: 'RAZORPAY' })} />
                        Razorpay Online
                      </label>
                      <label className={`p-2.5 rounded-xl border cursor-pointer ${contact.paymentMethod === 'PAY_AT_PROPERTY' ? 'border-forest bg-forest/5 font-semibold' : 'border-forest/15'}`}>
                        <input type="radio" className="mr-1.5" checked={contact.paymentMethod === 'PAY_AT_PROPERTY'} onChange={() => setContact({ ...contact, paymentMethod: 'PAY_AT_PROPERTY' })} />
                        Pay at Base
                      </label>
                    </div>

                    {error && <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl">{error}</p>}

                    <button type="submit" disabled={submitting || !selectedDateId} className="btn-primary w-full py-3.5">
                      {submitting ? 'Confirming Slots...' : 'Reserve Trekking Slots'}
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {createdBooking && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          bookingType="TREK"
          bookingId={createdBooking.id}
          bookingCode={createdBooking.bookingCode}
          amountInr={createdBooking.totalAmount}
          guestName={createdBooking.contactName}
          guestEmail={createdBooking.contactEmail}
          guestPhone={createdBooking.contactPhone}
          onSuccess={() => loadTreks()}
        />
      )}
    </div>
  );
}
