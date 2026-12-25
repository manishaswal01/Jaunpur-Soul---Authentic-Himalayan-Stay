import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon, Film, BedDouble, Compass, Sparkles, Grid,
  Upload, Trash2, Star, Plus, CheckCircle2, AlertCircle, Link2, Eye, EyeOff
} from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner } from '../../components/common/MotionPrimitives';
import { resolveMediaUrl, MEDIA, CINEMA_VIDEOS } from '../../data/media';

const TABS = [
  { key: 'banners', label: 'Home & Banners', icon: ImageIcon },
  { key: 'videos', label: '4K Videos', icon: Film },
  { key: 'rooms', label: 'Rooms Photos', icon: BedDouble },
  { key: 'treks', label: 'Treks Photos', icon: Compass },
  { key: 'experiences', label: 'Experiences', icon: Sparkles },
  { key: 'gallery', label: 'Gallery Photos', icon: Grid },
];

const DEFAULT_BANNERS = [
  { key: 'hero', label: 'Hero Banner (Top Full-Screen)', imageUrl: MEDIA.hero, caption: 'Main homepage sunrise view' },
  { key: 'homestay', label: 'Home — Virasat Heritage Photo', imageUrl: MEDIA.homestay, caption: 'Stone & deodar homestay at blue hour' },
  { key: 'pahadiThali', label: 'Home — Pure Kitchen Thali Photo', imageUrl: MEDIA.pahadiThali, caption: 'Traditional Pahadi Thali' },
  { key: 'terracedFarm', label: 'Home — Terraced Organic Farm Photo', imageUrl: MEDIA.terracedFarm, caption: 'Organic terraced fields' },
  { key: 'aboutCourtyard', label: 'About Page — Heritage Courtyard Photo', imageUrl: MEDIA.culture, caption: 'Evening diyas & marigold courtyard' },
  { key: 'bonfire', label: 'Bonfire & Evening Atmosphere', imageUrl: MEDIA.bonfire, caption: 'Twilight mountain bonfire' },
  { key: 'starlightCamp', label: 'Starlight Alpine Camp Banner', imageUrl: MEDIA.starlightCamp, caption: 'Glamping under the Milky Way' },
  { key: 'trekRidge', label: 'Trekking Ridge Banner', imageUrl: MEDIA.trekRidge, caption: 'Ridge hike above clouds' },
];

const GALLERY_CATEGORIES = ['HOMESTAY', 'ROOMS', 'MOUNTAINS', 'TREKKING', 'FOOD', 'VILLAGE_LIFE', 'CULTURE'];

async function uploadImageFile(file) {
  const fd = new FormData();
  fd.append('image', file);
  const { data } = await api.post('/media/upload-image', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.url;
}

async function uploadVideoFile(file) {
  const fd = new FormData();
  fd.append('video', file);
  const { data } = await api.post('/media/upload-video', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.url;
}

export default function AdminMediaPage() {
  const [tab, setTab] = useState('banners');
  const [toast, setToast] = useState(null);
  const [busyKey, setBusyKey] = useState('');

  // Data states
  const [banners, setBanners] = useState(DEFAULT_BANNERS);
  const [bannerUrlInputs, setBannerUrlInputs] = useState({});
  const [videos, setVideos] = useState([]);
  const [videoForm, setVideoForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    tag: 'Cinema Reel',
    duration: '04:00',
    videoType: 'YOUTUBE',
    videoUrl: '',
    posterUrl: MEDIA.hero,
    isFeatured: false,
  });
  const [rooms, setRooms] = useState([]);
  const [roomUrlInputs, setRoomUrlInputs] = useState({});
  const [treks, setTreks] = useState([]);
  const [trekUrlInputs, setTrekUrlInputs] = useState({});
  const [experiences, setExperiences] = useState([]);
  const [expUrlInputs, setExpUrlInputs] = useState({});
  const [gallery, setGallery] = useState([]);
  const [galleryForm, setGalleryForm] = useState({ title: '', category: 'MOUNTAINS', caption: '', imageUrl: '' });
  const [galleryFile, setGalleryFile] = useState(null);
  const [loading, setLoading] = useState(true);

  const notify = (msg, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [bRes, vRes, rRes, tRes, eRes, gRes] = await Promise.all([
        api.get('/media/banners').catch(() => ({ data: { data: [] } })),
        api.get('/media/videos', { params: { includeInactive: 'true' } }).catch(() => ({ data: { data: [] } })),
        api.get('/rooms', { params: { includeInactive: 'true' } }).catch(() => ({ data: { data: [] } })),
        api.get('/treks', { params: { includeInactive: 'true' } }).catch(() => ({ data: { data: [] } })),
        api.get('/experiences').catch(() => ({ data: { data: [] } })),
        api.get('/gallery').catch(() => ({ data: { data: [] } })),
      ]);

      const dbBanners = bRes.data.data || [];
      const mergedBanners = DEFAULT_BANNERS.map((def) => {
        const hit = dbBanners.find((b) => b.key === def.key);
        return hit ? { ...def, ...hit } : def;
      });
      setBanners(mergedBanners);
      setVideos(vRes.data.data || []);
      setRooms(rRes.data.data || []);
      setTreks(tRes.data.data || []);
      setExperiences(eRes.data.data || []);
      setGallery(gRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // --- BANNER HANDLERS ---
  const saveBannerUrl = async (banner) => {
    const url = (bannerUrlInputs[banner.key] || '').trim();
    if (!url) return notify('Pehle photo URL daalein ya Upload button use karein.', true);
    setBusyKey(`banner-${banner.key}`);
    try {
      await api.put(`/media/banners/${banner.key}`, { imageUrl: url, label: banner.label, caption: banner.caption });
      setBannerUrlInputs((p) => ({ ...p, [banner.key]: '' }));
      notify(`"${banner.label}" update ho gaya!`);
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Banner update failed', true);
    } finally {
      setBusyKey('');
    }
  };

  const uploadBanner = async (banner, file) => {
    if (!file) return;
    setBusyKey(`banner-${banner.key}`);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('label', banner.label);
      fd.append('caption', banner.caption || '');
      await api.put(`/media/banners/${banner.key}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify(`"${banner.label}" upload & update ho gaya!`);
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Upload failed', true);
    } finally {
      setBusyKey('');
    }
  };

  // --- VIDEO HANDLERS ---
  const handleAddVideo = async (e) => {
    e.preventDefault();
    setBusyKey('video-add');
    try {
      await api.post('/media/videos', videoForm);
      setVideoForm({
        title: '', subtitle: '', description: '', tag: 'Cinema Reel',
        duration: '04:00', videoType: 'YOUTUBE', videoUrl: '', posterUrl: MEDIA.hero, isFeatured: false,
      });
      notify('Naya video reel add ho gaya!');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not add video', true);
    } finally {
      setBusyKey('');
    }
  };

  const handleVideoPosterUpload = async (file) => {
    if (!file) return;
    setBusyKey('video-poster');
    try {
      const url = await uploadImageFile(file);
      setVideoForm((f) => ({ ...f, posterUrl: url }));
      notify('Poster photo upload ho gayi!');
    } catch (err) {
      notify(err.response?.data?.message || 'Poster upload failed', true);
    } finally {
      setBusyKey('');
    }
  };

  const handleVideoFileUpload = async (file) => {
    if (!file) return;
    setBusyKey('video-file');
    try {
      const url = await uploadVideoFile(file);
      setVideoForm((f) => ({ ...f, videoType: 'MP4', videoUrl: url }));
      notify('MP4 video upload ho gaya! Ab "Add Video Reel" dabayein.');
    } catch (err) {
      notify(err.response?.data?.message || 'Video upload failed (max 50MB MP4/WEBM)', true);
    } finally {
      setBusyKey('');
    }
  };

  const toggleVideoField = async (vid, payload, msg) => {
    try {
      await api.put(`/media/videos/${vid.id}`, payload);
      notify(msg);
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Update failed', true);
    }
  };

  const deleteVideo = async (id) => {
    if (!window.confirm('Ye video reel delete karein?')) return;
    try {
      await api.delete(`/media/videos/${id}`);
      notify('Video delete ho gaya.');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Delete failed', true);
    }
  };

  // --- ROOM PHOTO HANDLERS ---
  const uploadRoomPhoto = async (roomId, file) => {
    if (!file) return;
    setBusyKey(`room-${roomId}`);
    try {
      const fd = new FormData();
      fd.append('image', file);
      await api.post(`/rooms/${roomId}/images`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      notify('Room photo upload ho gayi!');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Room photo upload failed', true);
    } finally {
      setBusyKey('');
    }
  };

  const addRoomPhotoUrl = async (roomId) => {
    const url = (roomUrlInputs[roomId] || '').trim();
    if (!url) return notify('Room photo URL daalein.', true);
    setBusyKey(`room-${roomId}`);
    try {
      await api.post(`/rooms/${roomId}/images`, { url });
      setRoomUrlInputs((p) => ({ ...p, [roomId]: '' }));
      notify('Room photo add ho gayi!');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to add photo', true);
    } finally {
      setBusyKey('');
    }
  };

  const setPrimaryRoomPhoto = async (roomId, imageId) => {
    await api.patch(`/rooms/${roomId}/images/${imageId}/primary`);
    notify('Main room cover photo update ho gayi!');
    await loadAll();
  };

  const deleteRoomPhoto = async (roomId, imageId) => {
    if (!window.confirm('Ye room photo delete karein?')) return;
    await api.delete(`/rooms/${roomId}/images/${imageId}`);
    notify('Room photo delete ho gayi.');
    await loadAll();
  };

  // --- TREK PHOTO HANDLERS ---
  const updateTrekCover = async (trek, fileOrUrl, isFile = false) => {
    setBusyKey(`trek-${trek.id}`);
    try {
      const url = isFile ? await uploadImageFile(fileOrUrl) : String(fileOrUrl || '').trim();
      if (!url) return;
      await api.patch(`/treks/${trek.id}/media`, { coverImage: url });
      setTrekUrlInputs((p) => ({ ...p, [trek.id]: '' }));
      notify(`"${trek.name}" cover photo update ho gayi!`);
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Trek photo update failed', true);
    } finally {
      setBusyKey('');
    }
  };

  const addTrekGalleryPhoto = async (trek, file) => {
    if (!file) return;
    setBusyKey(`trek-gal-${trek.id}`);
    try {
      const url = await uploadImageFile(file);
      const next = [...(trek.galleryImages || []), url];
      await api.patch(`/treks/${trek.id}/media`, { galleryImages: next });
      notify('Extra trek gallery photo add ho gayi!');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Upload failed', true);
    } finally {
      setBusyKey('');
    }
  };

  const removeTrekGalleryPhoto = async (trek, urlToRemove) => {
    const next = (trek.galleryImages || []).filter((u) => u !== urlToRemove);
    await api.patch(`/treks/${trek.id}/media`, { galleryImages: next });
    notify('Trek gallery photo remove ho gayi.');
    await loadAll();
  };

  // --- EXPERIENCE PHOTO HANDLERS ---
  const updateExpPhoto = async (exp, fileOrUrl, isFile = false) => {
    setBusyKey(`exp-${exp.id}`);
    try {
      if (isFile) {
        const fd = new FormData();
        fd.append('image', fileOrUrl);
        await api.patch(`/experiences/${exp.id}/media`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        const url = String(fileOrUrl || '').trim();
        if (!url) return;
        await api.patch(`/experiences/${exp.id}/media`, { imageUrl: url });
      }
      setExpUrlInputs((p) => ({ ...p, [exp.id]: '' }));
      notify(`"${exp.name}" photo update ho gayi!`);
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Experience photo update failed', true);
    } finally {
      setBusyKey('');
    }
  };

  // --- GALLERY PHOTO HANDLERS ---
  const handleAddGallery = async (e) => {
    e.preventDefault();
    if (!galleryFile && !galleryForm.imageUrl.trim()) {
      return notify('File upload karein ya image URL paste karein.', true);
    }
    setBusyKey('gallery-add');
    try {
      const fd = new FormData();
      fd.append('title', galleryForm.title || 'Jaunpur Soul Moment');
      fd.append('category', galleryForm.category);
      fd.append('caption', galleryForm.caption);
      if (galleryFile) fd.append('image', galleryFile);
      else fd.append('imageUrl', galleryForm.imageUrl.trim());
      await api.post('/gallery', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setGalleryForm({ title: '', category: 'MOUNTAINS', caption: '', imageUrl: '' });
      setGalleryFile(null);
      notify('Gallery photo add ho gayi!');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Gallery upload failed', true);
    } finally {
      setBusyKey('');
    }
  };

  const deleteGalleryPhoto = async (id) => {
    if (!window.confirm('Ye gallery photo delete karein?')) return;
    await api.delete(`/gallery/${id}`);
    notify('Gallery photo delete ho gayi.');
    await loadAll();
  };

  if (loading) return <LoadingSpinner label="Loading Media & Video Studio..." />;

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-gold-dark">SUPER ADMIN ONLY</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest mt-1">Media & Video Studio</h1>
          <p className="text-xs sm:text-sm text-charcoal-muted mt-1">
            Yahan se bina code khole website ke har section ke photos & 4K videos upload, replace, add, ya delete karein.
          </p>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-2 px-5 py-3 rounded-2xl shadow-2xl text-xs font-semibold border ${
          toast.isError ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {toast.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-forest/10 shadow-card">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                active ? 'bg-gradient-to-r from-forest to-forest-light text-gold-light shadow-md' : 'text-forest hover:bg-sand/60'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HOME & PAGE BANNERS */}
      {tab === 'banners' && (
        <div className="grid md:grid-cols-2 gap-6">
          {banners.map((b) => (
            <div key={b.key} className="bg-white rounded-3xl overflow-hidden border border-forest/10 shadow-card">
              <div className="relative h-48 bg-sand">
                <img src={resolveMediaUrl(b.imageUrl, MEDIA.hero)} alt={b.label} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-forest-dark/80 text-gold-light text-[10px] font-bold uppercase tracking-wider">
                  {b.key}
                </span>
              </div>
              <div className="p-5 space-y-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-forest">{b.label}</h3>
                  <p className="text-xs text-charcoal-muted">{b.caption}</p>
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Paste image URL (/images/... or https://...)"
                    value={bannerUrlInputs[b.key] || ''}
                    onChange={(e) => setBannerUrlInputs((p) => ({ ...p, [b.key]: e.target.value }))}
                    className="input-field !py-2 !text-xs flex-1"
                  />
                  <button
                    disabled={busyKey === `banner-${b.key}`}
                    onClick={() => saveBannerUrl(b)}
                    className="btn-primary !px-4 !py-2 !text-[11px]"
                  >
                    <Link2 className="w-3.5 h-3.5" /> Save
                  </button>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold/15 text-forest text-xs font-bold cursor-pointer hover:bg-gold/30 transition w-full justify-center">
                  <Upload className="w-4 h-4 text-gold-dark" />
                  {busyKey === `banner-${b.key}` ? 'Uploading...' : 'Upload Photo from PC (JPG/PNG/WEBP)'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      uploadBanner(b, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: 4K VIDEOS (CINEMA REELS) */}
      {tab === 'videos' && (
        <div className="space-y-8">
          <form onSubmit={handleAddVideo} className="bg-white rounded-3xl p-6 border border-forest/10 shadow-card space-y-4">
            <h2 className="font-display text-2xl font-bold text-forest flex items-center gap-2">
              <Plus className="w-5 h-5 text-gold-dark" /> Add New Video Reel (YouTube ya MP4)
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <input required placeholder="Video Title *" value={videoForm.title} onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })} className="input-field" />
              <input placeholder="Subtitle (e.g. 4K Drone Aerial)" value={videoForm.subtitle} onChange={(e) => setVideoForm({ ...videoForm, subtitle: e.target.value })} className="input-field" />
              <input placeholder="Tag (e.g. Featured Film)" value={videoForm.tag} onChange={(e) => setVideoForm({ ...videoForm, tag: e.target.value })} className="input-field" />
              <select value={videoForm.videoType} onChange={(e) => setVideoForm({ ...videoForm, videoType: e.target.value })} className="input-field">
                <option value="YOUTUBE">YouTube Link / Video ID</option>
                <option value="MP4">Direct MP4 / Uploaded Video</option>
              </select>
              <input required placeholder={videoForm.videoType === 'YOUTUBE' ? 'YouTube URL ya 11-char ID *' : 'MP4 Video URL *'} value={videoForm.videoUrl} onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })} className="input-field" />
              <input placeholder="Duration (e.g. 04:12)" value={videoForm.duration} onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })} className="input-field" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="flex gap-2">
                <input required placeholder="Poster Image URL *" value={videoForm.posterUrl} onChange={(e) => setVideoForm({ ...videoForm, posterUrl: e.target.value })} className="input-field flex-1" />
                <label className="px-4 py-3 rounded-2xl bg-sand text-forest text-xs font-bold cursor-pointer hover:bg-gold/30 flex items-center gap-1.5 shrink-0">
                  <Upload className="w-4 h-4" /> Poster
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { handleVideoPosterUpload(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
              </div>
              <label className="px-4 py-3 rounded-2xl bg-forest/10 text-forest text-xs font-bold cursor-pointer hover:bg-forest/20 flex items-center justify-center gap-2">
                <Film className="w-4 h-4 text-gold-dark" />
                {busyKey === 'video-file' ? 'Uploading MP4...' : 'Or Upload MP4/WEBM Video (max 50MB)'}
                <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => { handleVideoFileUpload(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </div>

            <textarea rows={2} placeholder="Short description..." value={videoForm.description} onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })} className="input-field" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-forest cursor-pointer">
                <input type="checkbox" checked={videoForm.isFeatured} onChange={(e) => setVideoForm({ ...videoForm, isFeatured: e.target.checked })} />
                Set as Featured Top Cinema Film (also plays from Hero “Watch 4K Film” button!)
              </label>
              <button type="submit" disabled={busyKey === 'video-add'} className="btn-gold">
                {busyKey === 'video-add' ? 'Saving...' : 'Add Video Reel'}
              </button>
            </div>
          </form>

          {videos.length === 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-xs">
              Abhi DB mein koi video record nahi hai — website default fallback ({CINEMA_VIDEOS.length} 4K Himalayan reels) dikha rahi hai. Upar se naya video add karein ya `node prisma/seed.js` chalayein.
            </div>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((v) => (
              <div key={v.id} className="bg-white rounded-3xl overflow-hidden border border-forest/10 shadow-card flex flex-col justify-between">
                <div>
                  <div className="relative h-44 bg-forest-dark">
                    <img src={resolveMediaUrl(v.posterUrl, MEDIA.hero)} alt={v.title} className="w-full h-full object-cover" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-forest-dark/80 text-gold-light text-[10px] font-bold uppercase">
                      {v.videoType} • {v.duration}
                    </span>
                    {v.isFeatured && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-gold text-forest-dark text-[10px] font-extrabold uppercase">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-lg font-bold text-forest">{v.title}</h3>
                    <p className="text-xs text-charcoal-muted truncate mt-0.5">{v.videoUrl}</p>
                  </div>
                </div>
                <div className="px-4 pb-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => toggleVideoField(v, { isFeatured: true }, 'Featured film updated!')}
                    className="px-3 py-1.5 rounded-lg bg-gold/15 text-forest text-[11px] font-bold flex items-center gap-1"
                  >
                    <Star className="w-3 h-3" /> Feature
                  </button>
                  <button
                    onClick={() => toggleVideoField(v, { isActive: !v.isActive }, v.isActive ? 'Video hidden.' : 'Video visible.')}
                    className="px-3 py-1.5 rounded-lg bg-sand text-forest text-[11px] font-bold flex items-center gap-1"
                  >
                    {v.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {v.isActive ? 'Active' : 'Hidden'}
                  </button>
                  <button
                    onClick={() => deleteVideo(v.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-[11px] font-bold ml-auto flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ROOMS PHOTOS */}
      {tab === 'rooms' && (
        <div className="space-y-6">
          {rooms.map((r) => (
            <div key={r.id} className="bg-white rounded-3xl p-6 border border-forest/10 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-gold-dark">{r.roomNumber}</span>
                  <h3 className="font-display text-2xl font-bold text-forest">{r.name}</h3>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    placeholder="Add photo URL..."
                    value={roomUrlInputs[r.id] || ''}
                    onChange={(e) => setRoomUrlInputs((p) => ({ ...p, [r.id]: e.target.value }))}
                    className="input-field !py-2 !text-xs !w-56"
                  />
                  <button onClick={() => addRoomPhotoUrl(r.id)} className="btn-outline !px-4 !py-2 !text-[11px]">Add URL</button>
                  <label className="btn-primary !px-4 !py-2 !text-[11px] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> {busyKey === `room-${r.id}` ? 'Uploading...' : 'Upload Photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { uploadRoomPhoto(r.id, e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {(r.images || []).map((img) => (
                  <div key={img.id} className={`relative rounded-2xl overflow-hidden border-2 ${img.isPrimary ? 'border-gold shadow-glow' : 'border-forest/10'}`}>
                    <img src={resolveMediaUrl(img.url, MEDIA.deodarSuite)} alt={img.caption || r.name} className="w-full h-36 object-cover" />
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between gap-1">
                      <button
                        onClick={() => setPrimaryRoomPhoto(r.id, img.id)}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 ${img.isPrimary ? 'bg-gold text-forest-dark' : 'bg-white/20 text-white hover:bg-gold hover:text-forest-dark'}`}
                      >
                        <Star className="w-3 h-3" /> {img.isPrimary ? 'Main' : 'Set Main'}
                      </button>
                      <button
                        onClick={() => deleteRoomPhoto(r.id, img.id)}
                        className="p-1.5 rounded-md bg-red-600/80 text-white hover:bg-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: TREKS PHOTOS */}
      {tab === 'treks' && (
        <div className="space-y-6">
          {treks.map((t) => (
            <div key={t.id} className="bg-white rounded-3xl p-6 border border-forest/10 shadow-card space-y-4">
              <div className="grid md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-4">
                  <img src={resolveMediaUrl(t.coverImage, MEDIA.trekRidge)} alt={t.name} className="w-full h-44 rounded-2xl object-cover border border-forest/10" />
                </div>
                <div className="md:col-span-8 space-y-3">
                  <h3 className="font-display text-2xl font-bold text-forest">{t.name}</h3>
                  <div className="flex flex-wrap gap-2">
                    <input
                      placeholder="New cover image URL..."
                      value={trekUrlInputs[t.id] || ''}
                      onChange={(e) => setTrekUrlInputs((p) => ({ ...p, [t.id]: e.target.value }))}
                      className="input-field !py-2 !text-xs flex-1 min-w-[200px]"
                    />
                    <button onClick={() => updateTrekCover(t, trekUrlInputs[t.id], false)} className="btn-outline !px-4 !py-2 !text-[11px]">Set URL</button>
                    <label className="btn-primary !px-4 !py-2 !text-[11px] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> {busyKey === `trek-${t.id}` ? 'Uploading...' : 'Replace Cover'}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { updateTrekCover(t, e.target.files?.[0], true); e.target.value = ''; }} />
                    </label>
                  </div>

                  {/* Extra Trek Gallery */}
                  <div className="pt-2 border-t border-forest/10">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-forest">Extra Trek Gallery Photos</span>
                      <label className="text-xs font-bold text-terracotta cursor-pointer hover:underline flex items-center gap-1">
                        <Plus className="w-3.5 h-3.5" /> {busyKey === `trek-gal-${t.id}` ? 'Uploading...' : 'Add Extra Photo'}
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => { addTrekGalleryPhoto(t, e.target.files?.[0]); e.target.value = ''; }} />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {(t.galleryImages || []).map((gUrl) => (
                        <div key={gUrl} className="relative w-24 h-18 rounded-xl overflow-hidden border border-forest/10">
                          <img src={resolveMediaUrl(gUrl, MEDIA.trekRidge)} alt="Trek gallery" className="w-24 h-16 object-cover" />
                          <button onClick={() => removeTrekGalleryPhoto(t, gUrl)} className="absolute top-1 right-1 p-1 rounded bg-red-600/85 text-white">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: EXPERIENCES PHOTOS */}
      {tab === 'experiences' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {experiences.map((exp) => (
            <div key={exp.id} className="bg-white rounded-3xl overflow-hidden border border-forest/10 shadow-card">
              <img src={resolveMediaUrl(exp.imageUrl, MEDIA.terracedFarm)} alt={exp.name} className="w-full h-44 object-cover" />
              <div className="p-4 space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta">{exp.category}</span>
                  <h3 className="font-display text-lg font-bold text-forest">{exp.name}</h3>
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="New image URL..."
                    value={expUrlInputs[exp.id] || ''}
                    onChange={(e) => setExpUrlInputs((p) => ({ ...p, [exp.id]: e.target.value }))}
                    className="input-field !py-2 !text-xs flex-1"
                  />
                  <button onClick={() => updateExpPhoto(exp, expUrlInputs[exp.id], false)} className="btn-outline !px-3 !py-2 !text-[11px]">Save</button>
                </div>
                <label className="btn-primary w-full !py-2 !text-[11px] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> {busyKey === `exp-${exp.id}` ? 'Uploading...' : 'Upload New Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { updateExpPhoto(exp, e.target.files?.[0], true); e.target.value = ''; }} />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 6: GALLERY PHOTOS */}
      {tab === 'gallery' && (
        <div className="space-y-8">
          <form onSubmit={handleAddGallery} className="bg-white rounded-3xl p-6 border border-forest/10 shadow-card grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <input required placeholder="Photo Title *" value={galleryForm.title} onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })} className="input-field" />
            <select value={galleryForm.category} onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })} className="input-field">
              {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
            <input placeholder="Caption (optional)" value={galleryForm.caption} onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })} className="input-field" />
            <input placeholder="Or paste Image URL..." value={galleryForm.imageUrl} onChange={(e) => setGalleryForm({ ...galleryForm, imageUrl: e.target.value })} className="input-field" />
            <label className="sm:col-span-2 px-4 py-3 rounded-2xl bg-gold/15 text-forest text-xs font-bold cursor-pointer hover:bg-gold/30 flex items-center justify-center gap-2">
              <Upload className="w-4 h-4 text-gold-dark" />
              {galleryFile ? `Selected: ${galleryFile.name}` : 'Upload Photo from PC'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setGalleryFile(e.target.files?.[0] || null)} />
            </label>
            <button type="submit" disabled={busyKey === 'gallery-add'} className="btn-gold sm:col-span-2 !py-3.5">
              {busyKey === 'gallery-add' ? 'Uploading...' : 'Add Photo to Gallery'}
            </button>
          </form>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {gallery.map((g) => (
              <div key={g.id} className="bg-white rounded-2xl overflow-hidden border border-forest/10 shadow-card">
                <div className="relative h-40">
                  <img src={resolveMediaUrl(g.imageUrl, MEDIA.hero)} alt={g.title} className="w-full h-full object-cover" />
                  <button
                    onClick={() => deleteGalleryPhoto(g.id)}
                    className="absolute top-2 right-2 p-2 rounded-lg bg-red-600/90 text-white hover:bg-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3">
                  <span className="text-[10px] font-bold uppercase text-terracotta">{g.category.replace('_', ' ')}</span>
                  <h4 className="font-semibold text-xs text-forest truncate">{g.title}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
