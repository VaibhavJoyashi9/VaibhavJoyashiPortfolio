/**
 * Lightweight in-memory TTL cache.
 * Automatically invalidated whenever any admin mutation modifies portfolio data.
 */
const store = new Map();

function get(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

function set(key, value, ttlMs = 60_000) {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
}

function del(key) {
  store.delete(key);
}

function clearPortfolioCache() {
  for (const key of Array.from(store.keys())) {
    if (
      key === 'public_portfolio' ||
      key === 'chatbot_context' ||
      key === 'chatbot_settings_internal' ||
      key.startsWith('resume_text:')
    ) {
      store.delete(key);
    }
  }
}

module.exports = { get, set, del, clearPortfolioCache };
