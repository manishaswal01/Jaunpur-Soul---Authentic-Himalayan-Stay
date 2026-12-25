const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { isCloudinaryConfigured, uploadImageBuffer } = require('../config/cloudinary');

const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const ALLOWED_VIDEO_MIMES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, WEBP, and AVIF images up to 8MB are allowed'));
    }
  },
});

const uploadVideo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_VIDEO_MIMES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only MP4, WEBM, and MOV videos up to 50MB are allowed'));
    }
  },
});

function saveToLocalUploads(file, fallbackExt = '.jpg') {
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = path.extname(file.originalname || fallbackExt) || fallbackExt;
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const fullPath = path.join(uploadsDir, safeName);
  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/${safeName}`;
}

async function persistUploadedImage(file, folder = 'jaunpur-soul') {
  if (!file) return null;
  if (isCloudinaryConfigured) {
    return uploadImageBuffer(file.buffer, folder);
  }
  return saveToLocalUploads(file, '.jpg');
}

async function persistUploadedVideo(file) {
  if (!file) return null;
  return saveToLocalUploads(file, '.mp4');
}

module.exports = { upload, uploadVideo, persistUploadedImage, persistUploadedVideo };
