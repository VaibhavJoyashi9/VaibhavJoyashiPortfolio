(() => {
  'use strict';

  const widget = document.getElementById('chatWidget');
  const fab = document.getElementById('chatFab');
  const closeBtn = document.getElementById('chatCloseBtn');
  const clearBtn = document.getElementById('chatClearBtn');
  const messagesEl = document.getElementById('chatMessages');
  const suggestionsEl = document.getElementById('chatSuggestions');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  const botNameEl = document.getElementById('chatBotName');
  const fabIconOpen = document.getElementById('chatFabIconOpen');
  const fabIconClose = document.getElementById('chatFabIconClose');

  if (!widget || !fab || !form) return;

  const sessionId =
    sessionStorage.getItem('portfolio_chat_session') ||
    (() => {
      const id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem('portfolio_chat_session', id);
      return id;
    })();

  let welcomeMessage = 'Hi! Ask me anything about the portfolio.';
  let suggestedQuestions = [];
  let history = [];
  let isBusy = false;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Safe lightweight Markdown renderer (escapes HTML before applying formatting).
   */
  function renderSafeMarkdown(text) {
    let html = esc(text);

    // Code blocks ```...```
    html = html.replace(/```[\w-]*\n?([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
    // Inline code `...`
    html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    // Bold **...**
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Italic *...*
    html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    // Safe markdown links [label](https://...)
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // Paragraphs and unordered lists
    const lines = html.split(/\r?\n/);
    const out = [];
    let inList = false;

    for (const line of lines) {
      const trimmed = line.trim();
      const listMatch = trimmed.match(/^[-*]\s+(.*)$/);
      if (listMatch) {
        if (!inList) {
          out.push('<ul>');
          inList = true;
        }
        out.push(`<li>${listMatch[1]}</li>`);
      } else {
        if (inList) {
          out.push('</ul>');
          inList = false;
        }
        if (trimmed) {
          out.push(`<p>${line}</p>`);
        }
      }
    }
    if (inList) out.push('</ul>');

    return out.join('') || '<p></p>';
  }

  function scrollBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function appendMessage(role, text, isError = false) {
    const bubble = document.createElement('div');
    bubble.className = `chat-msg ${role === 'user' ? 'user' : 'bot'}${isError ? ' error' : ''}`;
    if (role === 'user') {
      bubble.textContent = text;
    } else {
      bubble.innerHTML = renderSafeMarkdown(text);
    }
    messagesEl.appendChild(bubble);
    scrollBottom();
    return bubble;
  }

  function appendTyping() {
    const bubble = document.createElement('div');
    bubble.className = 'chat-msg bot';
    bubble.innerHTML = '<div class="typing-dots" aria-label="Thinking"><span></span><span></span><span></span></div>';
    messagesEl.appendChild(bubble);
    scrollBottom();
    return bubble;
  }

  function renderSuggestions() {
    if (!suggestedQuestions.length || history.length > 0) {
      suggestionsEl.innerHTML = '';
      return;
    }
    suggestionsEl.innerHTML = suggestedQuestions
      .slice(0, 4)
      .map((q) => `<button type="button" class="chat-suggestion-chip">${esc(q)}</button>`)
      .join('');
  }

  function resetChat() {
    history = [];
    messagesEl.innerHTML = '';
    appendMessage('bot', welcomeMessage);
    renderSuggestions();
  }

  function toggleChat(open) {
    const isOpen = typeof open === 'boolean' ? open : !widget.classList.contains('open');
    widget.classList.toggle('open', isOpen);
    fab.setAttribute('aria-expanded', String(isOpen));
    fabIconOpen.classList.toggle('hidden', isOpen);
    fabIconClose.classList.toggle('hidden', !isOpen);
    if (isOpen) {
      setTimeout(() => input.focus(), 120);
    }
  }

  async function sendMessage(text) {
    const message = String(text || '').trim();
    if (!message || isBusy) return;

    isBusy = true;
    sendBtn.disabled = true;
    input.value = '';

    appendMessage('user', message);
    suggestionsEl.innerHTML = '';
    const typingEl = appendTyping();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: history.slice(-10),
          sessionId
        })
      });
      const json = await res.json().catch(() => ({}));
      typingEl.remove();

      if (!res.ok || !json.success) {
        appendMessage('bot', json.message || 'Sorry, I could not respond right now.', true);
        return;
      }

      const reply = json.reply || 'Sorry, no response was returned.';
      appendMessage('bot', reply);
      history.push({ role: 'user', text: message });
      history.push({ role: 'model', text: reply });
      if (history.length > 12) history = history.slice(-12);
    } catch {
      typingEl.remove();
      appendMessage('bot', 'Network error. Please try again in a moment.', true);
    } finally {
      isBusy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  fab.addEventListener('click', () => toggleChat());
  closeBtn.addEventListener('click', () => toggleChat(false));
  clearBtn.addEventListener('click', resetChat);

  suggestionsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.chat-suggestion-chip');
    if (chip) sendMessage(chip.textContent);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });

  window.addEventListener('portfolio:loaded', (e) => {
    const cfg = e.detail || {};
    if (!cfg.is_enabled) {
      widget.classList.add('hidden');
      return;
    }
    botNameEl.textContent = cfg.bot_name || 'Portfolio Assistant';
    welcomeMessage = cfg.welcome_message || welcomeMessage;
    suggestedQuestions = Array.isArray(cfg.suggested_questions) ? cfg.suggested_questions : [];
    widget.classList.remove('hidden');
    resetChat();
  });
})();
