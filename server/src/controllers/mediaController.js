const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { persistUploadedImage, persistUploadedVideo } = require('../middleware/upload');
const { logAudit } = require('../services/auditService');

function extractYoutubeId(input = '') {
  const s = String(input).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const match = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : s;
}

// ========================
// GENERIC FILE UPLOAD (images)
// ========================
async function uploadMediaImage(req, res, next) {
  try {
    if (!req.file) throw new AppError('Image file is required', 400);
    const url = await persistUploadedImage(req.file, 'jaunpur-soul/media');
    res.status(201).json({ success: true, data: { url } });
  } catch (err) {
    next(err);
  }
}

async function uploadMediaVideo(req, res, next) {
  try {
    if (!req.file) throw new AppError('Video file is required', 400);
    const url = await persistUploadedVideo(req.file);
    res.status(201).json({ success: true, data: { url } });
  } catch (err) {
    next(err);
  }
}

// ========================
// SITE BANNERS (Hero, Home, About, Kitchen, etc.)
// ========================
async function listSiteBanners(_req, res, next) {
  try {
    const banners = await prisma.siteBanner.findMany({ orderBy: { key: 'asc' } });
    res.json({ success: true, data: banners });
  } catch (err) {
    next(err);
  }
}

async function upsertSiteBanner(req, res, next) {
  try {
    const { key } = req.params;
    const uploadedUrl = req.file ? await persistUploadedImage(req.file, 'jaunpur-soul/banners') : null;
    const imageUrl = uploadedUrl || req.body.imageUrl?.trim();
    if (!imageUrl) throw new AppError('Image file or imageUrl is required', 400);

    const banner = await prisma.siteBanner.upsert({
      where: { key },
      update: {
        imageUrl,
        ...(req.body.label ? { label: req.body.label.trim() } : {}),
        ...(req.body.caption !== undefined ? { caption: req.body.caption } : {}),
      },
      create: {
        key,
        label: req.body.label?.trim() || key,
        imageUrl,
        caption: req.body.caption || '',
      },
    });
    await logAudit({ userId: req.user.id, action: 'BANNER_UPDATED', entityType: 'SiteBanner', entityId: key });
    res.json({ success: true, message: 'Banner updated successfully', data: banner });
  } catch (err) {
    next(err);
  }
}

// ========================
// SITE VIDEOS (4K Cinema Reels: YouTube or MP4)
// ========================
async function listSiteVideos(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const videos = await prisma.siteVideo.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: videos });
  } catch (err) {
    next(err);
  }
}

async function createSiteVideo(req, res, next) {
  try {
    const {
      title,
      subtitle,
      description,
      tag,
      duration,
      videoType = 'YOUTUBE',
      videoUrl,
      posterUrl,
      isFeatured,
      sortOrder,
    } = req.body;

    if (!title || !videoUrl || !posterUrl) {
      throw new AppError('title, videoUrl, and posterUrl are required', 400);
    }

    const normalizedType = videoType === 'MP4' ? 'MP4' : 'YOUTUBE';
    const normalizedUrl = normalizedType === 'YOUTUBE' ? extractYoutubeId(videoUrl) : videoUrl.trim();

    if (isFeatured) {
      await prisma.siteVideo.updateMany({ data: { isFeatured: false } });
    }

    const video = await prisma.siteVideo.create({
      data: {
        title: title.trim(),
        subtitle: subtitle?.trim() || '',
        description: description?.trim() || '',
        tag: tag?.trim() || 'Cinema Reel',
        duration: duration?.trim() || '04:00',
        videoType: normalizedType,
        videoUrl: normalizedUrl,
        posterUrl: posterUrl.trim(),
        isFeatured: Boolean(isFeatured),
        sortOrder: Number(sortOrder || 0),
        isActive: true,
      },
    });
    await logAudit({ userId: req.user.id, action: 'VIDEO_CREATED', entityType: 'SiteVideo', entityId: video.id });
    res.status(201).json({ success: true, message: 'Video reel added', data: video });
  } catch (err) {
    next(err);
  }
}

async function updateSiteVideo(req, res, next) {
  try {
    const { id } = req.params;
    const {
      title,
      subtitle,
      description,
      tag,
      duration,
      videoType,
      videoUrl,
      posterUrl,
      isFeatured,
      sortOrder,
      isActive,
    } = req.body;

    if (isFeatured === true) {
      await prisma.siteVideo.updateMany({ where: { id: { not: id } }, data: { isFeatured: false } });
    }

    const existing = await prisma.siteVideo.findUnique({ where: { id } });
    if (!existing) throw new AppError('Video not found', 404);

    const nextType = videoType ? (videoType === 'MP4' ? 'MP4' : 'YOUTUBE') : existing.videoType;
    const nextUrl = videoUrl !== undefined
      ? (nextType === 'YOUTUBE' ? extractYoutubeId(videoUrl) : videoUrl.trim())
      : undefined;

    const updated = await prisma.siteVideo.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title: title.trim() } : {}),
        ...(subtitle !== undefined ? { subtitle: subtitle.trim() } : {}),
        ...(description !== undefined ? { description: description.trim() } : {}),
        ...(tag !== undefined ? { tag: tag.trim() } : {}),
        ...(duration !== undefined ? { duration: duration.trim() } : {}),
        ...(videoType !== undefined ? { videoType: nextType } : {}),
        ...(nextUrl !== undefined ? { videoUrl: nextUrl } : {}),
        ...(posterUrl !== undefined ? { posterUrl: posterUrl.trim() } : {}),
        ...(isFeatured !== undefined ? { isFeatured: Boolean(isFeatured) } : {}),
        ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      },
    });
    res.json({ success: true, message: 'Video updated', data: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteSiteVideo(req, res, next) {
  try {
    const { id } = req.params;
    await prisma.siteVideo.delete({ where: { id } });
    await logAudit({ userId: req.user.id, action: 'VIDEO_DELETED', entityType: 'SiteVideo', entityId: id });
    res.json({ success: true, message: 'Video deleted' });
  } catch (err) {
    next(err);
  }
}

// ========================
// TREK MEDIA (Cover + Gallery)
// ========================
async function updateTrekMedia(req, res, next) {
  try {
    const { id } = req.params;
    const { coverImage, galleryImages } = req.body;
    const trek = await prisma.trek.update({
      where: { id },
      data: {
        ...(coverImage !== undefined ? { coverImage: coverImage.trim() } : {}),
        ...(Array.isArray(galleryImages) ? { galleryImages } : {}),
      },
    });
    await logAudit({ userId: req.user.id, action: 'TREK_MEDIA_UPDATED', entityType: 'Trek', entityId: id });
    res.json({ success: true, message: 'Trek photos updated', data: trek });
  } catch (err) {
    next(err);
  }
}

// ========================
// EXPERIENCE MEDIA
// ========================
async function updateExperienceMedia(req, res, next) {
  try {
    const { id } = req.params;
    const uploadedUrl = req.file ? await persistUploadedImage(req.file, 'jaunpur-soul/experiences') : null;
    const imageUrl = uploadedUrl || req.body.imageUrl?.trim();
    if (!imageUrl) throw new AppError('Image file or imageUrl is required', 400);

    const exp = await prisma.experience.update({
      where: { id },
      data: { imageUrl },
    });
    await logAudit({ userId: req.user.id, action: 'EXPERIENCE_MEDIA_UPDATED', entityType: 'Experience', entityId: id });
    res.json({ success: true, message: 'Experience photo updated', data: exp });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadMediaImage,
  uploadMediaVideo,
  listSiteBanners,
  upsertSiteBanner,
  listSiteVideos,
  createSiteVideo,
  updateSiteVideo,
  deleteSiteVideo,
  updateTrekMedia,
  updateExperienceMedia,
};
