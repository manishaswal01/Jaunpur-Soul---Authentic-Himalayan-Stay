import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, X, Film, Clock, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { CINEMA_VIDEOS, MEDIA, resolveMediaUrl } from '../../data/media';
import { Reveal } from './MotionPrimitives';

function extractYoutubeId(input = '') {
  const s = String(input || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const match = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : s;
}

function normalizeVideo(v) {
  const isMp4 = v.videoType === 'MP4';
  return {
    id: v.id,
    videoType: isMp4 ? 'MP4' : 'YOUTUBE',
    videoUrl: v.videoUrl || v.youtubeId || '',
    youtubeId: isMp4 ? '' : extractYoutubeId(v.youtubeId || v.videoUrl || ''),
    title: v.title,
    subtitle: v.subtitle || '',
    duration: v.duration || '04:00',
    tag: v.tag || 'Cinema Reel',
    poster: resolveMediaUrl(v.posterUrl || v.poster, MEDIA.hero),
    description: v.description || '',
  };
}

export function VideoLightbox({ video, onClose }) {
  const normalized = video ? normalizeVideo(video) : null;

  return (
    <AnimatePresence>
      {normalized && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-forest-dark/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
        >
          <button
            onClick={onClose}
            aria-label="Close Video Player"
            className="absolute top-5 right-5 sm:top-8 sm:right-8 p-3 rounded-full bg-white/10 text-ivory hover:bg-gold hover:text-forest-dark transition z-10"
          >
            <X className="w-6 h-6" />
          </button>

          <motion.div
            initial={{ scale: 0.92, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl"
          >
            <div className="relative aspect-video rounded-3xl overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] border border-gold/30 bg-black">
              {normalized.videoType === 'MP4' ? (
                <video
                  src={normalized.videoUrl}
                  poster={normalized.poster}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <iframe
                  src={`https://www.youtube.com/embed/${normalized.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                  title={normalized.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              )}
            </div>
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-ivory px-1">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-light">
                  {normalized.tag} • {normalized.duration}
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-bold">{normalized.title}</h3>
                <p className="text-xs sm:text-sm text-ivory/75 mt-1">{normalized.description}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-gold-light/90 bg-white/10 px-4 py-2 rounded-full self-start sm:self-center">
                <Film className="w-3.5 h-3.5" /> {normalized.videoType === 'MP4' ? 'HD Video' : '4K Cinema'}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function VideoShowcase({ compact = false }) {
  const [videos, setVideos] = useState(CINEMA_VIDEOS.map(normalizeVideo));
  const [activeVideo, setActiveVideo] = useState(null);

  useEffect(() => {
    api
      .get('/media/videos')
      .then((res) => {
        const live = res.data.data || [];
        if (live.length > 0) setVideos(live.map(normalizeVideo));
      })
      .catch(() => {});
  }, []);

  if (!videos.length) return null;
  const [featured, ...rest] = videos;

  return (
    <section className="relative bg-forest-dark text-ivory py-24 px-6 overflow-hidden">
      <div className="pointer-events-none absolute -top-28 right-0 w-[30rem] h-[30rem] rounded-full bg-gold/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -left-24 w-[28rem] h-[28rem] rounded-full bg-aurora/25 blur-3xl" />

      <div className="relative max-w-7xl mx-auto">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gold/15 border border-gold/35 text-gold-light text-[11px] font-bold uppercase tracking-[0.26em]">
              <Sparkles className="w-3.5 h-3.5" /> Experience Jaunpur in Motion
            </span>
            <h2 className="font-display text-4xl sm:text-6xl font-bold mt-4 leading-tight">
              Himalayan <span className="italic font-normal text-gradient-gold">Cinema Reels.</span>
            </h2>
          </div>
          <p className="text-sm sm:text-base text-ivory/75 max-w-md leading-relaxed">
            Breathtaking 4K drone flights, misty Garhwal ridge trails, and starry campfire nights from our region—tap any reel to play in HD cinema mode.
          </p>
        </Reveal>

        {/* Featured Cinema Film */}
        <Reveal>
          <button
            type="button"
            onClick={() => setActiveVideo(featured)}
            className="group relative w-full aspect-[16/9] sm:aspect-[21/9] rounded-[2rem] overflow-hidden border border-white/15 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.75)] text-left mb-8"
          >
            <img
              src={featured.poster}
              alt={featured.title}
              className="w-full h-full object-cover animate-ken-burns group-hover:scale-110 transition-transform duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-dark via-forest-dark/35 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-forest-dark/80 via-transparent to-transparent" />

            <div className="absolute top-5 left-5 sm:top-7 sm:left-7 flex items-center gap-2.5">
              <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-gold-light via-gold to-terracotta text-forest-dark text-[10px] font-extrabold uppercase tracking-widest shadow-glow">
                {featured.tag}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md text-ivory text-[11px] font-semibold">
                <Clock className="w-3 h-3 text-gold-light" /> {featured.duration}
              </span>
            </div>

            <div className="absolute inset-0 flex items-center justify-center">
              <span className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-gold-light via-gold to-terracotta text-forest-dark flex items-center justify-center shadow-glow animate-pulse-gold group-hover:scale-110 transition-transform duration-300">
                <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-forest-dark ml-1" />
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="max-w-xl">
                <p className="text-xs uppercase tracking-[0.22em] text-gold-light font-semibold mb-1.5">
                  {featured.subtitle}
                </p>
                <h3 className="font-display text-2xl sm:text-4xl font-bold text-ivory">
                  {featured.title}
                </h3>
                {!compact && (
                  <p className="text-xs sm:text-sm text-ivory/80 mt-2 hidden sm:block">
                    {featured.description}
                  </p>
                )}
              </div>
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold-light group-hover:translate-x-1 transition">
                Watch in 4K <Play className="w-3.5 h-3.5 fill-gold-light" />
              </span>
            </div>
          </button>
        </Reveal>

        {rest.length > 0 && (
          <div className="grid md:grid-cols-3 gap-6">
            {rest.map((vid, idx) => (
              <Reveal key={vid.id} delay={idx * 0.1}>
                <button
                  type="button"
                  onClick={() => setActiveVideo(vid)}
                  className="group relative w-full rounded-3xl overflow-hidden bg-white/5 border border-white/15 hover:border-gold/50 transition-all duration-500 text-left shadow-xl hover:-translate-y-1.5"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img
                      src={vid.poster}
                      alt={vid.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/90 via-forest-dark/25 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/50 text-white flex items-center justify-center group-hover:bg-gold group-hover:border-gold group-hover:text-forest-dark group-hover:scale-110 transition-all duration-300">
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      </span>
                    </div>
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-forest-dark/75 backdrop-blur-md border border-white/15 text-gold-light text-[10px] font-bold uppercase tracking-wider">
                      {vid.tag}
                    </span>
                    <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-black/55 text-ivory text-[10px] font-semibold">
                      {vid.duration}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] uppercase tracking-widest text-gold-light/90 font-semibold mb-1">
                      {vid.subtitle}
                    </p>
                    <h4 className="font-display text-xl font-bold text-ivory group-hover:text-gold-light transition">
                      {vid.title}
                    </h4>
                    <p className="text-xs text-ivory/70 mt-1.5 line-clamp-2">{vid.description}</p>
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      <VideoLightbox video={activeVideo} onClose={() => setActiveVideo(null)} />
    </section>
  );
}
