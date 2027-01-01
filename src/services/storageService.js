const crypto = require('crypto');
const path = require('path');
const { env } = require('../config/env');
const { getSupabaseAdmin } = require('../config/supabase');

const ALLOWED_UPLOADS = {
  'image/png': { ext: '.png', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'image/jpeg': { ext: '.jpg', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'image/webp': { ext: '.webp', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'image/gif': { ext: '.gif', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'application/pdf': { ext: '.pdf', maxBytes: 10 * 1024 * 1024, kind: 'document' }
};

function matchesMagicBytes(buffer, mime) {
  if (!buffer || buffer.length < 12) return false;
  if (mime === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/gif') {
    return buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38;
  }
  if (mime === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mime === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

function sanitizeFolder(folder) {
  const allowed = new Set(['profile', 'projects', 'certificates', 'resume', 'seo', 'misc']);
  const clean = String(folder || 'misc').toLowerCase().trim();
  return allowed.has(clean) ? clean : 'misc';
}

async function uploadMediaFile(file, folder = 'misc') {
  if (!file || !file.buffer) {
    const err = new Error('No file uploaded.');
    err.status = 400;
    throw err;
  }

  const rule = ALLOWED_UPLOADS[file.mimetype];
  if (!rule) {
    const err = new Error('Unsupported file type. Allowed: PNG, JPEG, WebP, GIF, and PDF.');
    err.status = 400;
    throw err;
  }

  if (file.size > rule.maxBytes) {
    const err = new Error(
      `File too large. Maximum allowed size is ${Math.round(rule.maxBytes / 1024 / 1024)} MB.`
    );
    err.status = 400;
    throw err;
  }

  if (!matchesMagicBytes(file.buffer, file.mimetype)) {
    const err = new Error('File content does not match the declared file type.');
    err.status = 400;
    throw err;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const err = new Error('Supabase Storage is not configured yet.');
    err.status = 503;
    throw err;
  }

  const safeFolder = sanitizeFolder(folder);
  const baseName = path
    .basename(file.originalname || 'file', path.extname(file.originalname || ''))
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40) || 'asset';
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${baseName}${rule.ext}`;
  const storagePath = `${safeFolder}/${uniqueName}`;

  const { error } = await supabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      cacheControl: '31536000',
      upsert: false
    });

  if (error) {
    const err = new Error(`Upload failed: ${error.message}`);
    err.status = 500;
    throw err;
  }

  const { data } = supabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  return {
    url: data.publicUrl,
    path: storagePath,
    kind: rule.kind,
    size: file.size
  };
}

module.exports = { uploadMediaFile };
