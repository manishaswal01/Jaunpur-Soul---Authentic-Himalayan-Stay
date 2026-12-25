import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Home, Heart, Mountain, Users, Leaf } from 'lucide-react';
import { Reveal } from '../../components/common/MotionPrimitives';
import api from '../../services/api';
import { MEDIA, resolveMediaUrl } from '../../data/media';

export default function AboutPage() {
  const [courtyardImg, setCourtyardImg] = useState(MEDIA.culture);

  useEffect(() => {
    api
      .get('/media/banners')
      .then((res) => {
        const hit = (res.data.data || []).find((b) => b.key === 'aboutCourtyard');
        if (hit?.imageUrl) setCourtyardImg(resolveMediaUrl(hit.imageUrl, MEDIA.culture));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="pt-28 pb-24">
      <section className="max-w-5xl mx-auto px-6 text-center mb-16">
        <Reveal>
          <span className="text-xs font-bold uppercase tracking-[0.28em] text-gold-dark">Our Story • Miriyagaon, Jaunpur</span>
          <h1 className="font-display text-5xl sm:text-6xl font-bold text-forest mt-3 mb-6">
            Rooted in <span className="italic font-normal">Himalayan Heritage.</span>
          </h1>
          <p className="text-base sm:text-lg text-charcoal-muted leading-relaxed max-w-3xl mx-auto">
            JAUNPUR SOUL was born out of a deep love for our ancestral land in Miriyagaon, Nainbagh (Tehri Garhwal). We wanted travelers to experience Uttarakhand beyond commercial hill stations—through living village traditions, terraced organic farms, crisp mountain trails, and heartfelt Pahadi warmth.
          </p>
        </Reveal>
      </section>

      <section className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center mb-24">
        <Reveal>
          <img
            src={courtyardImg}
            alt="Jaunpur Soul Heritage Courtyard"
            className="w-full h-[460px] object-cover rounded-3xl shadow-editorial border-4 border-white"
          />
        </Reveal>
        <Reveal delay={0.12} className="space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-forest">Traditional Architecture & Mountain Lifestyle</h2>
          <p className="text-charcoal-muted leading-relaxed">
            Jaunpur is celebrated across Uttarakhand for its distinct dialect, festive dances, terraced mountain agriculture, and timeless wood-and-stone homes. At Jaunpur Soul, every courtyard, balcony, and meal honors this heritage while delivering modern comfort, hygiene, and warm hospitality.
          </p>
          <p className="text-charcoal-muted leading-relaxed">
            Mornings begin with golden light over pine ridges and fresh herbal chai. Afternoons invite you into fruit orchards or quiet village footpaths, and evenings gather around a warm chulha kitchen and mountain bonfire.
          </p>
        </Reveal>
      </section>

      <section className="bg-sand/60 py-20 px-6 mb-20">
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-12">
            <h2 className="font-display text-4xl font-bold text-forest">Our Pillars of Hospitality</h2>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Sprout, title: 'Organic Farming', desc: 'Chemical-free terraced cultivation of Mandua (finger millet), Gahat, seasonal vegetables, and orchard fruits.' },
              { icon: Home, title: 'Authentic Architecture', desc: 'Natural stone, timber accents, and open valley balconies designed to breathe with the mountain climate.' },
              { icon: Leaf, title: 'Sustainable Tourism', desc: 'Low-impact stays, waste reduction, solar heating, and respectful engagement with village ecosystems.' },
              { icon: Heart, title: 'Atithi Devo Bhava', desc: 'Personal, unhurried hospitality where every guest is welcomed as family, not a room number.' },
              { icon: Users, title: 'Local Community Impact', desc: 'Local kitchen hosts, housekeeping teams, farmers, and trail coordinators share directly in tourism growth.' },
              { icon: Mountain, title: 'Himalayan Exploration', desc: 'Curated village walks, mountain photography spots, stargazing camps, and guided Garhwal trails.' },
            ].map((p, idx) => {
              const Icon = p.icon;
              return (
                <Reveal key={p.title} delay={idx * 0.06}>
                  <div className="bg-white rounded-2xl p-6 border border-forest/10 h-full">
                    <Icon className="w-7 h-7 text-gold-dark mb-3" />
                    <h3 className="font-display text-xl font-bold text-forest mb-2">{p.title}</h3>
                    <p className="text-sm text-charcoal-muted leading-relaxed">{p.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 text-center">
        <Reveal>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-forest mb-4">Ready to Experience Jaunpur Soul?</h2>
          <p className="text-charcoal-muted mb-8">Plan your mountain stay or guided trekking getaway with live availability and instant booking.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/homestay" className="btn-primary">Explore Homestay</Link>
            <Link to="/trekking" className="btn-gold">Discover Treks</Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
