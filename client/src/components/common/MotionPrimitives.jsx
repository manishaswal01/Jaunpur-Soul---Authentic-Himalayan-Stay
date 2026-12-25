import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export function Reveal({ children, delay = 0, className = '', y = 28 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value = 0, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    const duration = 700;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span>
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

const STATUS_STYLES = {
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CHECKED_IN: 'bg-blue-100 text-blue-800 border-blue-200',
  CHECKED_OUT: 'bg-slate-100 text-slate-700 border-slate-200',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  PAYMENT_PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  PARTIAL: 'bg-amber-100 text-amber-800 border-amber-200',
  CANCELLED: 'bg-red-100 text-red-800 border-red-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  FAILED: 'bg-red-100 text-red-800 border-red-200',
  CLEAN: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  DIRTY: 'bg-red-100 text-red-800 border-red-200',
  INSPECTING: 'bg-amber-100 text-amber-800 border-amber-200',
  MAINTENANCE: 'bg-purple-100 text-purple-800 border-purple-200',
};

export function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border tracking-wide ${cls}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="w-10 h-10 rounded-full border-2 border-forest/20 border-t-forest animate-spin" />
      <p className="text-xs uppercase tracking-widest text-charcoal-muted">{label}</p>
    </div>
  );
}
