import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Users, Check, X, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Reveal, LoadingSpinner } from '../../components/common/MotionPrimitives';
import { resolveMediaUrl, MEDIA, FALLBACK_EXPERIENCES } from '../../data/media';

export default function ExperiencesPage() {
  const { user } = useAuth();
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    scheduledDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    guestsCount: 2,
    guestName: user?.fullName || '',
    guestEmail: user?.email || '',
    guestPhone: user?.phone || '',
    specialRequests: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/experiences')
      .then((res) => {
        const list = res.data.data || [];
        setExperiences(list.length > 0 ? list : FALLBACK_EXPERIENCES);
      })
      .catch(() => setExperiences(FALLBACK_EXPERIENCES))
      .finally(() => setLoading(false));
  }, []);

  const handleBook = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/experiences/book', {
        experienceId: selected.id,
        ...form,
        guestsCount: Number(form.guestsCount),
      });
      setBooked(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 px-6 max-w-7xl mx-auto">
      <Reveal className="text-center max-w-3xl mx-auto mb-14">
        <span className="text-xs font-bold uppercase tracking-[0.28em] text-gold-dark">Authentic Uttarakhandi Living</span>
        <h1 className="font-display text-5xl sm:text-6xl font-bold text-forest mt-2 mb-4">Village & Cultural Experiences</h1>
        <p className="text-charcoal-muted text-sm sm:text-base">
          From organic farm harvests and chulha cooking to Himalayan bonfires and village walks—curated experiences hosted by our Miriyagaon community.
        </p>
      </Reveal>

      {loading ? (
        <LoadingSpinner label="Loading village experiences..." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {experiences.map((exp, i) => (
            <Reveal key={exp.id} delay={i * 0.05}>
              <div className="editorial-card h-full flex flex-col">
                <div className="relative h-52">
                  <img src={resolveMediaUrl(exp.imageUrl, MEDIA.terracedFarm)} alt={exp.name} className="w-full h-full object-cover hover:scale-105 transition duration-700" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-forest/90 text-ivory text-[10px] font-semibold uppercase">
                    {exp.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display text-xl font-bold text-forest mb-2">{exp.name}</h2>
                    <p className="text-xs text-charcoal-muted leading-relaxed mb-4">{exp.shortDesc}</p>
                    <div className="flex items-center gap-3 text-[11px] text-charcoal-muted mb-4">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-gold-dark" /> {exp.durationLabel}</span>
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-gold-dark" /> Max {exp.maxGuests}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-forest/10">
                    <div>
                      <span className="font-bold text-lg text-forest">₹{Number(exp.pricePerPerson).toLocaleString('en-IN')}</span>
                      <span className="text-[11px] text-charcoal-muted"> / guest</span>
                    </div>
                    <button
                      onClick={() => {
                        setSelected(exp);
                        setBooked(null);
                        setError('');
                      }}
                      className="btn-primary !px-4 !py-2"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="bg-white rounded-3xl max-w-lg w-full p-7 shadow-2xl relative my-8"
            >
              <button onClick={() => setSelected(null)} className="absolute top-5 right-5 p-2 rounded-full hover:bg-sand">
                <X className="w-5 h-5" />
              </button>

              {booked ? (
                <div className="text-center py-6 space-y-4">
                  <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                  <h3 className="font-display text-2xl font-bold text-forest">Experience Reserved!</h3>
                  <p className="text-sm text-charcoal-muted">Booking ID: <strong>{booked.bookingCode}</strong></p>
                  <button onClick={() => setSelected(null)} className="btn-primary">Done</button>
                </div>
              ) : (
                <form onSubmit={handleBook} className="space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-gold-dark">{selected.category}</span>
                    <h3 className="font-display text-2xl font-bold text-forest">{selected.name}</h3>
                    <p className="text-xs text-charcoal-muted mt-1">{selected.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {selected.highlights?.map((h, i) => (
                      <span key={i} className="inline-flex items-center gap-1 text-[11px] bg-ivory px-2.5 py-1 rounded-full border border-forest/10">
                        <Check className="w-3 h-3 text-emerald-700" /> {h}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <input required type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} className="input-field" />
                    <input required type="number" min={1} max={selected.maxGuests} value={form.guestsCount} onChange={(e) => setForm({ ...form, guestsCount: e.target.value })} className="input-field" placeholder="Guests" />
                  </div>
                  <input required placeholder="Full Name *" value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} className="input-field" />
                  <div className="grid grid-cols-2 gap-3">
                    <input required type="email" placeholder="Email *" value={form.guestEmail} onChange={(e) => setForm({ ...form, guestEmail: e.target.value })} className="input-field" />
                    <input required type="tel" placeholder="Phone *" value={form.guestPhone} onChange={(e) => setForm({ ...form, guestPhone: e.target.value })} className="input-field" />
                  </div>
                  {error && <p className="text-xs text-red-600">{error}</p>}
                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                    {submitting ? 'Booking...' : `Reserve for ₹${(Number(selected.pricePerPerson) * Number(form.guestsCount || 1)).toLocaleString('en-IN')}`}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
