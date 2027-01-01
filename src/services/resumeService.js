const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { env } = require('../config/env');
const cache = require('./cache');

const DEFAULT_RESUME_FILE = 'Vaibhav_Joyashi_Full_Stack_Developer.pdf';
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const RESUME_CACHE_TTL_MS = 10 * 60_000; // 10 min (cleared on any admin save)

function isAllowedRemotePdfUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host.endsWith('.supabase.co')) return true;
    if (env.SUPABASE_URL) {
      const configuredHost = new URL(env.SUPABASE_URL).hostname.toLowerCase();
      if (host === configuredHost) return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function loadPdfBuffer(resumeUrl) {
  const staticDir = path.resolve(__dirname, '..', '..', 'static');
  const candidate = String(resumeUrl || '').trim();

  // Remote Supabase Storage PDF
  if (candidate && candidate.startsWith('https://')) {
    if (!isAllowedRemotePdfUrl(candidate)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(candidate, { signal: controller.signal });
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (arr.byteLength > MAX_PDF_BYTES) return null;
      const buf = Buffer.from(arr);
      if (buf.subarray(0, 5).toString('ascii') !== '%PDF-') return null;
      return { buf, key: candidate };
    } finally {
      clearTimeout(timer);
    }
  }

  // Local file under static/ (prevent path traversal)
  const fileName = candidate
    ? candidate.replace(/^\/+/, '').replace(/\\/g, '/')
    : DEFAULT_RESUME_FILE;
  const resolved = path.resolve(staticDir, fileName);
  if (!resolved.startsWith(staticDir + path.sep) || !resolved.toLowerCase().endsWith('.pdf')) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    const fallback = path.join(staticDir, DEFAULT_RESUME_FILE);
    if (!fs.existsSync(fallback)) return null;
    const stat = fs.statSync(fallback);
    return { buf: fs.readFileSync(fallback), key: `${fallback}:${stat.mtimeMs}` };
  }
  const stat = fs.statSync(resolved);
  if (stat.size > MAX_PDF_BYTES) return null;
  return { buf: fs.readFileSync(resolved), key: `${resolved}:${stat.mtimeMs}` };
}

async function getResumeText(resumeUrl = '') {
  try {
    const loaded = await loadPdfBuffer(resumeUrl);
    if (!loaded) return '';

    const cacheKey = `resume_text:${loaded.key}`;
    const cached = cache.get(cacheKey);
    if (cached !== null) return cached;

    const parsed = await pdfParse(loaded.buf);
    const cleaned = String(parsed.text || '')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 8000);

    cache.set(cacheKey, cleaned, RESUME_CACHE_TTL_MS);
    return cleaned;
  } catch (err) {
    console.error('[Resume PDF Error]', err.message);
    return '';
  }
}

module.exports = { getResumeText };
