import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { Reveal, LoadingSpinner } from '../../components/common/MotionPrimitives';
import VideoShowcase from '../../components/common/VideoShowcase';
import { resolveMediaUrl, MEDIA, FALLBACK_GALLERY } from '../../data/media';

const CATEGORIES = [
  { key: 'ALL', label: 'All Moments' },
  { key: 'HOMESTAY', label: 'Homestay' },
  { key: 'ROOMS', label: 'Rooms' },
  { key: 'MOUNTAINS', label: 'Mountain Views' },
  { key: 'TREKKING', label: 'Trekking' },
  { key: 'FOOD', label: 'Pahadi Food' },
  { key: 'VILLAGE_LIFE', label: 'Village Life' },
  { key: 'CULTURE', label: 'Culture' },
];

export default function GalleryPage() {
  const [images, setImages] = useState(FALLBACK_GALLERY);
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get('/gallery', { params: { category } })
      .then((res) => {
        const list = res.data.data || [];
        if (list.length > 0) {
          setImages(list);
        } else {
          setImages(
            category === 'ALL'
              ? FALLBACK_GALLERY
              : FALLBACK_GALLERY.filter((g) => g.category === category)
          );
        }
      })
      .catch(() => {
        setImages(
          category === 'ALL'
            ? FALLBACK_GALLERY
            : FALLBACK_GALLERY.filter((g) => g.category === category)
        );
      })
      .finally(() => setLoading(false));
  }, [category]);

  const current = lightboxIdx !== null ? images[lightboxIdx] : null;

  return (
    <div className="pt-28 bg-ivory">
      <div className="pb-20 px-6 max-w-7xl mx-auto">
        <Reveal className="text-center max-w-3xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-gold/15 text-xs font-bold uppercase tracking-[0.26em] text-gold-dark">
            <Sparkles className="w-3.5 h-3.5" /> Miriyagaon Through The Lens
          </span>
          <h1 className="font-display text-5xl sm:text-6xl font-bold text-forest mt-4 mb-4">
            Photo & <span className="italic font-normal text-terracotta">Video Gallery</span>
          </h1>
          <p className="text-sm sm:text-base text-charcoal-muted">
            Curated photography and 4K cinema films from Jaunpur Soul—our homestay, valley horizons, organic kitchen, starlight camps, and Garhwal ridge trails.
          </p>
        </Reveal>

        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
                category === c.key
                  ? 'bg-gradient-to-r from-forest to-forest-light text-gold-light shadow-md'
                  : 'bg-white border border-forest/15 text-forest hover:bg-sand hover:border-gold/40'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading photographs..." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {images.map((img, idx) => (
              <motion.button
                key={img.id}
                layout
                whileHover={{ y: -6 }}
                onClick={() => setLightboxIdx(idx)}
                className="group text-left rounded-3xl overflow-hidden bg-white border border-forest/10 shadow-card hover:shadow-editorial hover:border-gold/40 transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden relative">
                  <img
                    src={resolveMediaUrl(img.imageUrl, MEDIA.hero)}
                    alt={img.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition" />
                </div>
                <div className="p-5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-terracotta">
                    {String(img.category || '').replace('_', ' ')}
                  </span>
                  <h3 className="font-display text-xl font-bold text-forest mt-0.5">{img.title}</h3>
                  {img.caption && <p className="text-xs text-charcoal-muted mt-1">{img.caption}</p>}
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      {/* Dedicated 4K Video Cinema Section */}
      <VideoShowcase compact />

      {/* Animated Photo Lightbox */}
      <AnimatePresence>
        {current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 bg-forest-dark/95 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <button
              onClick={() => setLightboxIdx(null)}
              className="absolute top-6 right-6 p-3 rounded-full bg-white/10 text-white hover:bg-gold hover:text-forest-dark transition"
            >
              <X className="w-6 h-6" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((lightboxIdx - 1 + images.length) % images.length);
              }}
              className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/10 text-white hover:bg-gold hover:text-forest-dark transition"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div onClick={(e) => e.stopPropagation()} className="max-w-5xl w-full text-center">
              <img
                src={resolveMediaUrl(current.imageUrl, MEDIA.hero)}
                alt={current.title}
                className="max-h-[75vh] mx-auto rounded-3xl object-contain shadow-2xl border border-white/10"
              />
              <h3 className="font-display text-2xl sm:text-3xl text-ivory mt-5">{current.title}</h3>
              {current.caption && <p className="text-sm text-gold-light/90 mt-1">{current.caption}</p>}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((lightboxIdx + 1) % images.length);
              }}
              className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/10 text-white hover:bg-gold hover:text-forest-dark transition"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
