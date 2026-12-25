import React, { useEffect, useState } from 'react';
import { Download, Plus, Trash2, CheckCircle2, Phone, MessageCircle, Check, X } from 'lucide-react';
import api, { downloadProtectedFile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { StatusBadge, LoadingSpinner, AnimatedCounter } from '../../components/common/MotionPrimitives';

export function AdminFinancePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exp, setExp] = useState({ title: '', category: 'KITCHEN', amount: '', notes: '' });

  const load = () => {
    setLoading(true);
    api.get('/admin/finance').then((r) => setData(r.data.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const addExpense = async (e) => {
    e.preventDefault();
    await api.post('/admin/finance/expenses', { ...exp, amount: Number(exp.amount) });
    setExp({ title: '', category: 'KITCHEN', amount: '', notes: '' });
    load();
  };

  const deleteExpense = async (id) => {
    await api.delete(`/admin/finance/expenses/${id}`);
    load();
  };

  const issueRefund = async (paymentId) => {
    const reason = window.prompt('Enter refund reason:');
    if (!reason) return;
    await api.post(`/payments/${paymentId}/refund`, { reason });
    load();
  };

  if (loading || !data) return <LoadingSpinner />;
  const { summary, payments, expenses } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-forest">Finance & Accounting</h1>
        <button onClick={() => downloadProtectedFile('/admin/finance/report/pdf', 'jaunpur-soul-financial-report.pdf')} className="btn-primary !py-2.5">
          <Download className="w-4 h-4" /> Download PDF Financial Report
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', val: summary.totalRevenue },
          { label: 'Homestay Revenue', val: summary.homestayRevenue },
          { label: 'Trekking Revenue', val: summary.trekkingRevenue },
          { label: 'Total Expenses', val: summary.totalExpenses },
          { label: 'Advance Payments', val: summary.advancePaymentsTotal },
          { label: 'Pending Payments', val: summary.pendingPaymentsTotal },
          { label: 'Total Refunds', val: summary.totalRefunds },
          { label: 'Net Surplus', val: summary.netProfit },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-2xl p-5 border border-forest/10 shadow-card">
            <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">{item.label}</p>
            <p className="text-2xl font-bold text-forest mt-1"><AnimatedCounter value={item.val} prefix="₹" /></p>
          </div>
        ))}
      </div>

      {/* Expense Entry */}
      <form onSubmit={addExpense} className="bg-white rounded-2xl p-6 border border-forest/10 grid sm:grid-cols-4 gap-3 items-end">
        <input required placeholder="Expense Title" value={exp.title} onChange={(e) => setExp({ ...exp, title: e.target.value })} className="input-field" />
        <select value={exp.category} onChange={(e) => setExp({ ...exp, category: e.target.value })} className="input-field">
          {['KITCHEN', 'HOUSEKEEPING', 'MAINTENANCE', 'TREK_OPS', 'UTILITIES', 'STAFF', 'MARKETING', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input required type="number" min={1} placeholder="Amount (INR)" value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} className="input-field" />
        <button type="submit" className="btn-primary py-3"><Plus className="w-4 h-4" /> Record Expense</button>
      </form>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
          <div className="p-4 border-b border-forest/10 font-display text-lg font-bold text-forest">Recent Payments</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory uppercase text-forest">
              <tr><th className="p-3">Booking</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Refund</th></tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {payments.slice(0, 12).map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-mono">{p.roomBooking?.bookingCode || p.trekBooking?.bookingCode}</td>
                  <td className="p-3 font-bold text-forest">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                  <td className="p-3"><StatusBadge status={p.status} /></td>
                  <td className="p-3">
                    {p.status === 'PAID' && (
                      <button onClick={() => issueRefund(p.id)} className="text-red-600 hover:underline font-semibold">Refund</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
          <div className="p-4 border-b border-forest/10 font-display text-lg font-bold text-forest">Operating Expenses</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory uppercase text-forest">
              <tr><th className="p-3">Title</th><th className="p-3">Category</th><th className="p-3">Amount</th><th className="p-3"></th></tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {expenses.map((ex) => (
                <tr key={ex.id}>
                  <td className="p-3 font-medium">{ex.title}</td>
                  <td className="p-3">{ex.category}</td>
                  <td className="p-3 font-bold text-forest">₹{Number(ex.amount).toLocaleString('en-IN')}</td>
                  <td className="p-3">
                    <button onClick={() => deleteExpense(ex.id)} className="text-red-600 hover:bg-red-50 p-1 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminInquiriesReviewsPage() {
  const { hasPermission } = useAuth();
  const canInquiries = hasPermission('bookings:manage');
  const canReviews = hasPermission('gallery:manage');
  const [inquiries, setInquiries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      canInquiries ? api.get('/inquiries').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
      canReviews ? api.get('/reviews', { params: { all: 'true' } }).catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
    ])
      .then(([i, r]) => {
        setInquiries(i.data.data || []);
        setReviews(r.data.data || []);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-forest">
        {canInquiries && canReviews ? 'Inquiries & Guest Reviews' : canInquiries ? 'Guest Inquiries' : 'Guest Reviews Moderation'}
      </h1>

      {canInquiries && (
      <div className="bg-white rounded-2xl border border-forest/10 overflow-x-auto">
        <div className="p-5 border-b border-forest/10 font-display text-xl font-bold text-forest">Quick Inquiries ({inquiries.length})</div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-ivory uppercase text-xs text-forest">
            <tr><th className="p-4">Guest</th><th className="p-4">Interest</th><th className="p-4">Message</th><th className="p-4">Status</th><th className="p-4">Quick Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {inquiries.map((inq) => {
              const cleanPhone = String(inq.phone || '').replace(/[^\d]/g, '');
              const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
              const waText = encodeURIComponent(
                `Namaste ${inq.fullName}! Thank you for your ${inq.experienceType} inquiry at JAUNPUR SOUL. How can we help confirm your dates?`
              );
              return (
              <tr key={inq.id}>
                <td className="p-4"><strong>{inq.fullName}</strong><br /><span className="text-xs text-charcoal-muted">{inq.phone} {inq.email}</span></td>
                <td className="p-4 text-xs">{inq.experienceType}</td>
                <td className="p-4 text-xs max-w-xs">{inq.message || '—'}</td>
                <td className="p-4">
                  <select
                    value={inq.status}
                    onChange={async (e) => {
                      await api.patch(`/inquiries/${inq.id}`, { status: e.target.value });
                      load();
                    }}
                    className="rounded-lg border border-forest/20 px-2 py-1 text-xs"
                  >
                    {['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {inq.phone && (
                      <a
                        href={`tel:${inq.phone}`}
                        title="Call Guest"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-forest/10 text-forest hover:bg-forest hover:text-ivory text-[11px] font-semibold transition"
                      >
                        <Phone className="w-3.5 h-3.5" /> Call
                      </a>
                    )}
                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${waText}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Chat on WhatsApp"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white text-[11px] font-semibold transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                    {inq.status !== 'CONVERTED' && (
                      <button
                        onClick={async () => {
                          await api.patch(`/inquiries/${inq.id}`, { status: 'CONVERTED' });
                          load();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-semibold transition"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                    )}
                    {inq.status !== 'CLOSED' && (
                      <button
                        onClick={async () => {
                          await api.patch(`/inquiries/${inq.id}`, { status: 'CLOSED' });
                          load();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-[11px] font-semibold transition"
                      >
                        <X className="w-3.5 h-3.5" /> Close
                      </button>
                    )}
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}

      {canReviews && (
      <div className="bg-white rounded-2xl border border-forest/10 p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-forest">Guest Reviews Moderation</h2>
        {reviews.map((rev) => (
          <div key={rev.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-3">
            <div>
              <p className="font-semibold text-sm text-forest">{rev.guestName} ({rev.rating}★) — {rev.title}</p>
              <p className="text-xs text-charcoal-muted">{rev.comment}</p>
            </div>
            <button
              onClick={async () => {
                await api.patch(`/reviews/${rev.id}/approve`, { isApproved: !rev.isApproved });
                load();
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${rev.isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
            >
              {rev.isApproved ? 'Approved (Hide)' : 'Approve Review'}
            </button>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}

export function AdminSettingsPage() {
  const { settings, reloadSettings } = useSettings();
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.put('/settings', {
      ...form,
      gstRatePercent: Number(form.gstRatePercent),
      advancePaymentPct: Number(form.advancePaymentPct),
    });
    await reloadSettings();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="font-display text-3xl font-bold text-forest">Business Settings & Policies</h1>
      {saved && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-xl">
          <CheckCircle2 className="w-4 h-4" /> Business settings updated live across the entire platform!
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-3xl p-7 border border-forest/10 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold uppercase text-forest">Business Name</label>
            <input value={form.businessName || ''} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">Tagline</label>
            <input value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">Contact Phone</label>
            <input value={form.contactPhone || ''} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">WhatsApp Number (with country code)</label>
            <input value={form.whatsappNumber || ''} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">Notification Email</label>
            <input value={form.emailAddress || ''} onChange={(e) => setForm({ ...form, emailAddress: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">GST Number</label>
            <input value={form.gstNumber || ''} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">Check-In Time</label>
            <input value={form.checkInTime || ''} onChange={(e) => setForm({ ...form, checkInTime: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">Check-Out Time</label>
            <input value={form.checkOutTime || ''} onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">GST Rate (%)</label>
            <input type="number" value={form.gstRatePercent ?? 12} onChange={(e) => setForm({ ...form, gstRatePercent: e.target.value })} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-forest">Advance Payment (%)</label>
            <input type="number" value={form.advancePaymentPct ?? 30} onChange={(e) => setForm({ ...form, advancePaymentPct: e.target.value })} className="input-field mt-1" />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase text-forest">Business Address</label>
          <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field mt-1" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-forest">Cancellation Policy</label>
          <textarea rows={2} value={form.cancellationPolicy || ''} onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })} className="input-field mt-1" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-forest">Booking Policy</label>
          <textarea rows={2} value={form.bookingPolicy || ''} onChange={(e) => setForm({ ...form, bookingPolicy: e.target.value })} className="input-field mt-1" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-forest">Payment Policy</label>
          <textarea rows={2} value={form.paymentPolicy || ''} onChange={(e) => setForm({ ...form, paymentPolicy: e.target.value })} className="input-field mt-1" />
        </div>

        <button type="submit" className="btn-primary px-8 py-3.5">Save Business Settings</button>
      </form>
    </div>
  );
}
