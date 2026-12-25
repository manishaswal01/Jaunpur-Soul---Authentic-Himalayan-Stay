import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Mountain, Utensils, Compass, HeartHandshake, MapPin, Phone, Star,
  ArrowRight, CheckCircle2, Sparkles, Users, Calendar, ShieldCheck, Play, Flame
} from 'lucide-react';
import api from '../../services/api';
import { Reveal } from '../../components/common/MotionPrimitives';
import { useSettings } from '../../context/SettingsContext';
import VideoShowcase, { VideoLightbox } from '../../components/common/VideoShowcase';
import {
  MEDIA,
  CINEMA_VIDEOS,
  FALLBACK_ROOMS,
  FALLBACK_TREKS,
  FALLBACK_GALLERY,
  FALLBACK_REVIEWS,
  resolveMediaUrl,
} from '../../data/media';

export default function HomePage() {
  const { settings } = useSettings();
  const [rooms, setRooms] = useState(FALLBACK_ROOMS.slice(0, 3));
  const [treks, setTreks] = useState(FALLBACK_TREKS.slice(0, 3));
  const [reviews, setReviews] = useState(FALLBACK_REVIEWS.slice(0, 3));
  const [gallery, setGallery] = useState(FALLBACK_GALLERY.slice(0, 6));
  const [banners, setBanners] = useState({});
  const [featuredVideo, setFeaturedVideo] = useState(CINEMA_VIDEOS[0]);
  const [heroVideoOpen, setHeroVideoOpen] = useState(null);

  const [inquiry, setInquiry] = useState({ fullName: '', phone: '', email: '', experienceType: 'Homestay', message: '' });
  const [inquiryStatus, setInquiryStatus] = useState({ loading: false, message: '', error: false });

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 700], [0, 150]);

  useEffect(() => {
    console.log('%cDeveloped by: Manish Aswal — JAUNPUR SOUL', 'color: #E8922D; font-size: 18px; font-weight: bold;');
    Promise.all([
      api.get('/rooms').catch(() => ({ data: { data: [] } })),
      api.get('/treks').catch(() => ({ data: { data: [] } })),
      api.get('/reviews').catch(() => ({ data: { data: [] } })),
      api.get('/gallery').catch(() => ({ data: { data: [] } })),
      api.get('/media/banners').catch(() => ({ data: { data: [] } })),
      api.get('/media/videos').catch(() => ({ data: { data: [] } })),
    ]).then(([rRes, tRes, revRes, gRes, bRes, vRes]) => {
      if (rRes.data.data?.length) setRooms(rRes.data.data.slice(0, 3));
      if (tRes.data.data?.length) setTreks(tRes.data.data.slice(0, 3));
      if (revRes.data.data?.length) setReviews(revRes.data.data.slice(0, 3));
      if (gRes.data.data?.length) setGallery(gRes.data.data.slice(0, 6));
      const bMap = {};
      for (const b of bRes.data.data || []) bMap[b.key] = b.imageUrl;
      setBanners(bMap);
      const liveVideos = vRes.data.data || [];
      if (liveVideos.length) {
        const feat = liveVideos.find((v) => v.isFeatured) || liveVideos[0];
        setFeaturedVideo(feat);
      }
    });
  }, []);

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setInquiryStatus({ loading: true, message: '', error: false });
    try {
      await api.post('/inquiries', inquiry);
      setInquiryStatus({ loading: false, message: 'Inquiry received! Our team in Miriyagaon will reach out shortly.', error: false });
      setInquiry({ fullName: '', phone: '', email: '', experienceType: 'Homestay', message: '' });
    } catch (err) {
      setInquiryStatus({
        loading: false,
        message: err.response?.data?.message || 'Could not submit inquiry. Please message us on WhatsApp.',
        error: true,
      });
    }
  };

  return (
    <div className="overflow-hidden bg-ivory">
      {/* FULL-SCREEN CINEMATIC HIMALAYAN HERO */}
      <section className="relative h-screen min-h-[700px] flex items-center justify-center overflow-hidden bg-forest-dark">
        <motion.div style={{ y: heroY }} className="absolute inset-0 z-0">
          <img
            src={resolveMediaUrl(banners.hero, MEDIA.hero)}
            alt="Jaunpur Soul Garhwal Himalayan Sunrise"
            className="w-full h-full object-cover animate-ken-burns opacity-90"
          />
          {/* Rich Peacock-Teal + Warm Saffron atmospheric cinema vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-forest-dark/70 via-forest-dark/30 to-forest-dark/95" />
          <div className="absolute inset-0 bg-gradient-to-tr from-forest-dark/80 via-transparent to-gold/25" />
        </motion.div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center text-ivory pt-16">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-forest-dark/55 backdrop-blur-md border border-gold/50 text-gold-light uppercase tracking-[0.26em] text-[11px] font-bold mb-6 shadow-lg"
          >
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            Miriyagaon, Nainbagh • Tehri Garhwal, Uttarakhand
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.12 }}
            className="font-display text-5xl sm:text-7xl lg:text-[5.5rem] font-bold leading-[1.04] mb-6 tracking-tight drop-shadow-2xl"
          >
            Find Your Peace in the{' '}
            <span className="italic font-normal text-gradient-gold">Himalayas.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.28 }}
            className="text-base sm:text-xl text-ivory/90 max-w-2xl mx-auto font-normal leading-relaxed mb-10 drop-shadow"
          >
            Luxury mountain homestay, sweeping alpine treks, glowing Milky Way camps, and authentic farm-to-table Uttarakhandi hospitality.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.42 }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <Link to="/homestay" className="btn-gold !px-8 !py-4 !text-xs">
              Book Your Stay <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setHeroVideoOpen(featuredVideo)}
              className="inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-white/15 backdrop-blur-md border border-white/40 text-white text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-forest-dark transition-all duration-300 group"
            >
              <span className="w-7 h-7 rounded-full bg-gold text-forest-dark flex items-center justify-center group-hover:scale-110 transition">
                <Play className="w-3.5 h-3.5 fill-forest-dark ml-0.5" />
              </span>
              Watch 4K Film
            </button>
            <Link
              to="/trekking"
              className="px-7 py-4 rounded-full border border-gold/40 bg-forest-dark/50 backdrop-blur-md text-gold-light text-xs font-bold uppercase tracking-widest hover:bg-forest transition"
            >
              Discover Treks
            </Link>
          </motion.div>
        </div>

        {/* Bottom Highlight Metrics Ribbon */}
        <div className="hidden md:flex absolute bottom-8 inset-x-0 z-10 justify-center px-6">
          <div className="glass-dark rounded-full px-8 py-3.5 flex items-center gap-10 text-xs text-ivory/90">
            <span className="flex items-center gap-2"><strong className="text-gold-light text-sm">6,500 ft</strong> Valley Elevation</span>
            <span className="w-px h-4 bg-white/20" />
            <span className="flex items-center gap-2"><strong className="text-gold-light text-sm">4.9 ★</strong> Guest Rating</span>
            <span className="w-px h-4 bg-white/20" />
            <span className="flex items-center gap-2"><strong className="text-gold-light text-sm">100%</strong> Organic Pahadi Kitchen</span>
            <span className="w-px h-4 bg-white/20" />
            <span className="flex items-center gap-2"><strong className="text-gold-light text-sm">24/7</strong> Bonfire & Stargazing</span>
          </div>
        </div>
      </section>

      {/* VIBRANT USP STRIP */}
      <section className="relative z-20 -mt-8 md:-mt-0 bg-gradient-to-r from-forest via-forest-light to-forest text-ivory py-10 border-y border-gold/25 shadow-xl">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { icon: Mountain, title: 'Himalayan Panoramas', sub: 'Snow peaks & misty Garhwal ridges' },
            { icon: Utensils, title: 'Organic Pahadi Kitchen', sub: 'Farm-to-table Mandua & Gahat' },
            { icon: Compass, title: 'Guided Mountain Treks', sub: 'Curated trails & Milky Way camps' },
            { icon: HeartHandshake, title: 'Living Jaunpur Virasat', sub: 'Warm Uttarakhandi hospitality' },
          ].map((usp, idx) => {
            const Icon = usp.icon;
            return (
              <Reveal key={usp.title} delay={idx * 0.08}>
                <div className="flex flex-col items-center group">
                  <div className="w-14 h-14 p-3.5 rounded-2xl bg-gradient-to-br from-gold-light/25 to-terracotta/25 border border-gold/40 text-gold-light flex items-center justify-center mb-3 group-hover:scale-110 transition">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-ivory">{usp.title}</h3>
                  <p className="text-xs text-ivory/70 mt-1">{usp.sub}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* DISCOVER OUR HOMESTAY & VILLAGE LIFE ("VIRASAT.") */}
      <section className="relative py-24 px-6 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <Reveal>
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-gold/25 via-transparent to-aurora/25 blur-xl -z-10" />
              <img
                src={resolveMediaUrl(banners.homestay, MEDIA.homestay)}
                alt="Jaunpur Soul Stone & Deodar Heritage Homestay"
                className="w-full aspect-[4/3] lg:aspect-[4/4.6] object-cover rounded-[2rem] shadow-editorial border-4 border-white"
              />
              <div className="absolute -bottom-6 -right-3 sm:right-6 bg-gradient-to-br from-forest-dark to-forest text-ivory p-6 rounded-2xl shadow-2xl border border-gold/35 max-w-xs">
                <p className="font-display italic text-lg text-gold-light">“Experience the Soul of the Himalayas.”</p>
                <p className="text-xs text-ivory/80 mt-1">Authentic stone & deodar architecture lit with golden lanterns in Miriyagaon.</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <span className="inline-block px-3.5 py-1 rounded-full bg-gold/15 text-gold-dark text-[11px] font-bold uppercase tracking-[0.24em]">
              Discover Our Homestay
            </span>
            <h2 className="font-display text-4xl sm:text-6xl font-bold text-forest mt-4 mb-6 tracking-tight leading-[1.08]">
              VIRASAT. <span className="italic font-normal text-terracotta">Authentic Village Living.</span>
            </h2>
            <p className="text-lg font-medium italic text-forest mb-4">
              “Gaon mein pasu-palan, bageeche aur kheti ka asli anubhav.”
            </p>
            <p className="text-charcoal-muted leading-relaxed mb-8">
              Humare homestay mein aapko Jaunpur ke paramparik tyohar aur sudh hawa milegi. Aap bageecho se taaza phal tod sakte hain aur pahadi jeevan ko karib se dekh sakte hain. Far from crowded hill stations, Miriyagaon invites you to slow down and reconnect with nature.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 mb-8 text-xs font-bold uppercase tracking-wider text-forest">
              <div className="bg-white p-4 rounded-2xl border border-forest/10 shadow-card">
                <span className="text-gold-dark block text-base font-display mb-1">01</span>
                Traditional Architecture
              </div>
              <div className="bg-white p-4 rounded-2xl border border-forest/10 shadow-card">
                <span className="text-gold-dark block text-base font-display mb-1">02</span>
                Heritage Village Walks
              </div>
              <div className="bg-white p-4 rounded-2xl border border-forest/10 shadow-card">
                <span className="text-gold-dark block text-base font-display mb-1">03</span>
                Organic Farm Sessions
              </div>
            </div>
            <Link to="/about" className="btn-primary">
              Read Our Story <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* CINEMA VIDEO REEL SHOWCASE */}
      <VideoShowcase />

      {/* FEATURED ROOMS */}
      <section className="py-24 bg-gradient-to-b from-sand/70 via-ivory to-sand/50 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <Reveal>
              <span className="text-xs font-bold uppercase tracking-[0.26em] text-terracotta">Mountain Sanctuary</span>
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest mt-2">Featured Rooms & Camps</h2>
            </Reveal>
            <Link to="/homestay" className="btn-outline self-start md:self-auto">
              View All Rooms & Check Dates <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {rooms.map((room, i) => (
              <Reveal key={room.id} delay={i * 0.1}>
                <div className="editorial-card h-full flex flex-col">
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={resolveMediaUrl(room.images?.[0]?.url, MEDIA.deodarSuite)}
                      alt={room.name}
                      className="w-full h-full object-cover hover:scale-110 transition duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/60 via-transparent to-transparent" />
                    <span className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-forest/90 backdrop-blur-md text-gold-light text-[10px] font-bold uppercase tracking-wider border border-gold/30">
                      {room.category?.name}
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-2xl font-bold text-forest mb-2">{room.name}</h3>
                      <p className="text-sm text-charcoal-muted line-clamp-2 mb-4">{room.description}</p>
                      <div className="flex items-center gap-4 text-xs font-medium text-charcoal-muted mb-5">
                        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-terracotta" /> Up to {room.maxOccupancy} Guests</span>
                        <span>• {room.bedConfiguration}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-forest/10">
                      <div>
                        <span className="text-2xl font-bold text-forest">₹{Number(room.pricePerNight).toLocaleString('en-IN')}</span>
                        <span className="text-xs text-charcoal-muted"> / night</span>
                      </div>
                      <Link to={`/homestay?room=${room.id}`} className="btn-gold !px-5 !py-2.5">
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR TREKKING EXPERIENCES */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.26em] text-terracotta">Himalayan Adventures</span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest mt-2">Popular Trekking Experiences</h2>
          </Reveal>
          <Link to="/trekking" className="btn-outline self-start md:self-auto">
            Explore All Treks <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {treks.map((trek, i) => (
            <Reveal key={trek.id} delay={i * 0.1}>
              <div className="editorial-card h-full flex flex-col">
                <div className="relative h-60 overflow-hidden">
                  <img
                    src={resolveMediaUrl(trek.coverImage, MEDIA.starlightCamp)}
                    alt={trek.name}
                    className="w-full h-full object-cover hover:scale-110 transition duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/55 via-transparent to-transparent" />
                  <span className="absolute top-4 right-4 px-3.5 py-1 rounded-full bg-gradient-to-r from-gold-light to-terracotta text-forest-dark text-[10px] font-extrabold uppercase tracking-wider shadow-glow">
                    {trek.difficulty}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 text-xs text-terracotta font-bold mb-2">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {trek.durationLabel}</span>
                      {trek.distanceKm && <span>• {trek.distanceKm} km</span>}
                    </div>
                    <h3 className="font-display text-2xl font-bold text-forest mb-2">{trek.name}</h3>
                    <p className="text-sm text-charcoal-muted line-clamp-2 mb-5">{trek.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-forest/10">
                    <div>
                      <span className="text-2xl font-bold text-forest">₹{Number(trek.pricePerPerson).toLocaleString('en-IN')}</span>
                      <span className="text-xs text-charcoal-muted"> / person</span>
                    </div>
                    <Link to={`/trekking?trek=${trek.id}`} className="btn-primary !px-5 !py-2.5">
                      Reserve Slot
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TRADITIONAL UTTARAKHANDI FOOD ("Pure Kitchen.") */}
      <section className="relative py-24 bg-gradient-to-br from-forest-dark via-forest to-aurora text-ivory px-6 overflow-hidden">
        <div className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative max-w-6xl mx-auto text-center">
          <Reveal>
            <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-white/10 border border-gold/35 text-xs font-bold uppercase tracking-[0.26em] text-gold-light">
              <Flame className="w-3.5 h-3.5" /> Farm-To-Table Mountain Cuisine
            </span>
            <h2 className="font-display text-5xl sm:text-6xl italic font-bold mt-4 mb-5">
              Pure <span className="text-gradient-gold">Kitchen.</span>
            </h2>
            <p className="text-lg sm:text-xl text-ivory/85 italic font-light max-w-3xl mx-auto mb-14">
              “Mandua ki roti, Gahat ki daal aur ghar ka makkhan—wohi swad jo hamare apne khet se aata hai.”
            </p>
          </Reveal>

          <div className="grid md:grid-cols-2 gap-8">
            <Reveal>
              <div className="rounded-3xl overflow-hidden bg-white/10 backdrop-blur-md border border-white/15 p-3 shadow-2xl group">
                <div className="overflow-hidden rounded-2xl">
                  <img
                    src={resolveMediaUrl(banners.pahadiThali, MEDIA.pahadiThali)}
                    alt="Traditional Uttarakhandi Pahadi Thali"
                    className="w-full h-80 object-cover group-hover:scale-105 transition duration-700"
                  />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-light mt-4 mb-2">
                  Traditional Pahadi Thali & Homemade Makkhan
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.12}>
              <div className="rounded-3xl overflow-hidden bg-white/10 backdrop-blur-md border border-white/15 p-3 shadow-2xl group">
                <div className="overflow-hidden rounded-2xl">
                  <img
                    src={resolveMediaUrl(banners.terracedFarm, MEDIA.terracedFarm)}
                    alt="Organic Terraced Farms in Miriyagaon"
                    className="w-full h-80 object-cover group-hover:scale-105 transition duration-700"
                  />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-light mt-4 mb-2">
                  Grown Right In Our Terraced Village Farms
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE JAUNPUR SOUL */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-[0.26em] text-terracotta">The Jaunpur Soul Promise</span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest mt-2">Why Travelers Choose Us</h2>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: ShieldCheck, title: 'Zero Double-Bookings', desc: 'Real-time availability, transparent GST billing, and instant booking IDs.' },
            { icon: Sparkles, title: '100% Organic Meals', desc: 'Seasonal produce harvested from Miriyagaon terraces and cooked fresh.' },
            { icon: Compass, title: 'Local Trail Expertise', desc: 'Guided village walks, ridge hikes, and curated camping experiences.' },
            { icon: HeartHandshake, title: 'Community Tourism', desc: 'Every stay directly supports local Jaunpur families and craftspeople.' },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={idx * 0.08}>
                <div className="bg-white rounded-3xl p-7 border border-forest/10 shadow-card hover:shadow-editorial hover:border-gold/40 hover:-translate-y-1 transition-all duration-300 h-full">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-forest to-forest-light text-gold-light flex items-center justify-center mb-5 shadow-md">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-forest mb-2">{item.title}</h3>
                  <p className="text-sm text-charcoal-muted leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* GUEST TESTIMONIALS */}
      <section className="py-24 bg-gradient-to-b from-sand/70 to-ivory px-6">
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-[0.26em] text-terracotta">Guest Voices</span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest mt-2">Stories From Our Guests</h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-8">
            {reviews.map((rev, i) => (
              <Reveal key={rev.id} delay={i * 0.1}>
                <div className="bg-white rounded-3xl p-8 border border-forest/10 shadow-card hover:shadow-editorial transition-all duration-300 h-full flex flex-col justify-between">
                  <div>
                    <div className="flex gap-1 text-gold mb-4">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-gold" />
                      ))}
                    </div>
                    {rev.title && <h4 className="font-display font-bold text-xl text-forest mb-2">{rev.title}</h4>}
                    <p className="text-sm text-charcoal-muted leading-relaxed italic">“{rev.comment}”</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-forest/10">
                    <p className="font-bold text-sm text-forest">{rev.guestName}</p>
                    <p className="text-xs text-terracotta font-medium">{rev.location || 'India'} • {rev.stayType}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PHOTO GALLERY PREVIEW */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.26em] text-terracotta">Visual Journey</span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest mt-2">Glimpses of Miriyagaon</h2>
          </div>
          <Link to="/gallery" className="btn-outline self-start">
            Open Full Gallery <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
          {gallery.map((img) => (
            <Link key={img.id} to="/gallery" className="group relative rounded-3xl overflow-hidden aspect-[4/3] shadow-card border border-forest/10">
              <img
                src={resolveMediaUrl(img.imageUrl, MEDIA.hero)}
                alt={img.title}
                className="w-full h-full object-cover group-hover:scale-110 transition duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition duration-300 flex items-end p-5">
                <span className="text-ivory text-xs font-bold tracking-wide">{img.title}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* LOCATION MAP & QUICK INQUIRY */}
      <section id="contact" className="py-24 bg-white border-t border-forest/10 px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-start">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.26em] text-terracotta">Find Us in Tehri Garhwal</span>
            <h2 className="font-display text-4xl font-bold text-forest mt-2 mb-4">Location & Quick Inquiry</h2>
            <p className="text-sm text-charcoal-muted mb-6 leading-relaxed">
              Nestled in serene Miriyagaon near Nainbagh along the Mussoorie–Yamunotri belt, Jaunpur Soul is an easy scenic drive from Dehradun and Mussoorie.
            </p>
            <div className="space-y-3 text-sm mb-6 font-medium text-forest">
              <p className="flex items-center gap-3"><MapPin className="w-5 h-5 text-terracotta shrink-0" /> {settings.address || 'Miriyagaon, Nainbagh, Tehri Garhwal, Uttarakhand'}</p>
              <p className="flex items-center gap-3"><Phone className="w-5 h-5 text-terracotta shrink-0" /> {settings.contactPhone || '+91 9410505636'}</p>
            </div>
            <div className="rounded-3xl overflow-hidden border border-forest/15 h-72 bg-sand shadow-card relative">
              <iframe
                title="Jaunpur Soul Exact Location Map — Miriya Gaon"
                src="https://maps.google.com/maps?q=30.594770,78.050050&t=&z=16&ie=UTF8&iwloc=&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="https://maps.app.goo.gl/hUWeDbn2kE6W8WcE7"
                target="_blank"
                rel="noreferrer"
                className="btn-outline !py-2.5 !px-5"
              >
                <MapPin className="w-4 h-4" /> Open Exact Location in Google Maps
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <form onSubmit={handleInquirySubmit} className="bg-ivory rounded-3xl p-8 sm:p-10 border border-gold/25 shadow-editorial space-y-5">
              <div>
                <h3 className="font-display text-3xl font-bold text-forest">Send a Quick Inquiry</h3>
                <p className="text-xs text-charcoal-muted mt-1">Have custom group dates or trek questions? Our hospitality team replies swiftly.</p>
              </div>
              <input
                type="text"
                required
                placeholder="Your Full Name *"
                value={inquiry.fullName}
                onChange={(e) => setInquiry({ ...inquiry, fullName: e.target.value })}
                className="input-field"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  type="tel"
                  required
                  placeholder="Mobile / WhatsApp Number *"
                  value={inquiry.phone}
                  onChange={(e) => setInquiry({ ...inquiry, phone: e.target.value })}
                  className="input-field"
                />
                <input
                  type="email"
                  placeholder="Email Address (Optional)"
                  value={inquiry.email}
                  onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <select
                value={inquiry.experienceType}
                onChange={(e) => setInquiry({ ...inquiry, experienceType: e.target.value })}
                className="input-field"
              >
                <option value="Homestay">Homestay Stay</option>
                <option value="Trekking">Himalayan Trekking</option>
                <option value="Camping">Starlight Mountain Camping</option>
                <option value="Village Experience">Village & Organic Food Experience</option>
                <option value="Group Retreat">Family / Group Retreat</option>
              </select>
              <textarea
                rows={3}
                placeholder="Preferred dates, number of guests, or special requests..."
                value={inquiry.message}
                onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                className="input-field"
              />
              <button type="submit" disabled={inquiryStatus.loading} className="btn-gold w-full !py-4">
                {inquiryStatus.loading ? 'Sending Inquiry...' : 'Confirm Inquiry'}
              </button>
              {inquiryStatus.message && (
                <div className={`flex items-center gap-2 text-xs p-3 rounded-xl ${inquiryStatus.error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{inquiryStatus.message}</span>
                </div>
              )}
            </form>
          </Reveal>
        </div>
      </section>

      <VideoLightbox video={heroVideoOpen} onClose={() => setHeroVideoOpen(null)} />
    </div>
  );
}
