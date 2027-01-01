(() => {
  'use strict';

  const widget = document.getElementById('chatWidget');
  const fab = document.getElementById('chatFab');
  const closeBtn = document.getElementById('chatCloseBtn');
  const expandBtn = document.getElementById('chatExpandBtn');
  const expandIcon = document.getElementById('chatExpandIcon');
  const clearBtn = document.getElementById('chatClearBtn');
  const messagesEl = document.getElementById('chatMessages');
  const suggestionsEl = document.getElementById('chatSuggestions');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  const botNameEl = document.getElementById('chatBotName');

  if (!widget || !fab || !form) return;

  const ZOZO_MINI_SVG = `<svg width="20" height="20" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <line x1="32" y1="7" x2="32" y2="16" stroke="#9AD85D" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="6" r="4" fill="#9AD85D"/>
    <rect x="11" y="20" width="42" height="32" rx="14" fill="#232833" stroke="#9AD85D" stroke-width="2.5"/>
    <rect x="18" y="27" width="28" height="16" rx="8" fill="#0b0d12"/>
    <circle cx="26" cy="35" r="3.4" fill="#9AD85D"/>
    <circle cx="38" cy="35" r="3.4" fill="#9AD85D"/>
    <path d="M27 46 Q32 49.5 37 46" fill="none" stroke="#9AD85D" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

  const sessionId =
    sessionStorage.getItem('zozo_chat_session') ||
    (() => {
      const id = `zozo_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem('zozo_chat_session', id);
      return id;
    })();

  let welcomeMessage =
    "Hi! I'm **ZOZO**, Vaibhav's cute AI robot guide. Ask me anything about his skills, projects, experience, education, publication, or certifications!";
  let suggestedQuestions = [
    'What technologies does Vaibhav know?',
    'Tell me about his best projects',
    'What is his work experience?',
    'How can I contact Vaibhav?'
  ];
  let history = [];
  let isBusy = false;
  let initialized = false;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderSafeMarkdown(text) {
    let html = esc(text);
    html = html.replace(/```[\w-]*\n?([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
    html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    html = html.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|tel:[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );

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
        if (trimmed) out.push(`<p>${line}</p>`);
      }
    }
    if (inList) out.push('</ul>');
    return out.join('') || '<p></p>';
  }

  function scrollBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function appendMessage(role, text, isError = false) {
    const row = document.createElement('div');
    row.className = `zozo-row ${role === 'user' ? 'user' : 'bot'}`;

    if (role !== 'user') {
      const avatar = document.createElement('div');
      avatar.className = 'zozo-msg-avatar';
      avatar.innerHTML = ZOZO_MINI_SVG;
      row.appendChild(avatar);
    }

    const bubble = document.createElement('div');
    bubble.className = `zozo-msg ${role === 'user' ? 'user' : 'bot'}${isError ? ' error' : ''}`;
    if (role === 'user') {
      bubble.textContent = text;
    } else {
      bubble.innerHTML = renderSafeMarkdown(text);
    }
    row.appendChild(bubble);

    messagesEl.appendChild(row);
    scrollBottom();
    return row;
  }

  function appendTyping() {
    const row = document.createElement('div');
    row.className = 'zozo-row bot';
    row.innerHTML = `
      <div class="zozo-msg-avatar">${ZOZO_MINI_SVG}</div>
      <div class="zozo-msg bot">
        <div class="zozo-typing" aria-label="ZOZO is typing"><span></span><span></span><span></span></div>
      </div>`;
    messagesEl.appendChild(row);
    scrollBottom();
    return row;
  }

  function renderSuggestions() {
    if (!suggestedQuestions.length || history.length > 0) {
      suggestionsEl.innerHTML = '';
      return;
    }
    suggestionsEl.innerHTML = suggestedQuestions
      .slice(0, 4)
      .map((q) => `<button type="button" class="zozo-chip">${esc(q)}</button>`)
      .join('');
  }

  function resetChat() {
    history = [];
    messagesEl.innerHTML = '';
    appendMessage('bot', welcomeMessage);
    renderSuggestions();
    initialized = true;
  }

  function toggleExpand() {
    const isExpanded = widget.classList.toggle('expanded');
    if (expandIcon) {
      expandIcon.className = isExpanded
        ? 'fa-solid fa-down-left-and-up-right-to-center'
        : 'fa-solid fa-up-right-and-down-left-from-center';
    }
    if (expandBtn) {
      expandBtn.title = isExpanded ? 'Restore window size' : 'Expand window';
      expandBtn.setAttribute('aria-label', expandBtn.title);
    }
  }

  function toggleChat(open) {
    const isOpen = typeof open === 'boolean' ? open : !widget.classList.contains('open');
    widget.classList.toggle('open', isOpen);
    if (!isOpen) {
      widget.classList.remove('expanded');
      if (expandIcon) expandIcon.className = 'fa-solid fa-up-right-and-down-left-from-center';
    }
    fab.setAttribute('aria-expanded', String(isOpen));
    if (window.innerWidth <= 640) {
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }
    if (isOpen) {
      if (!initialized) resetChat();
      setTimeout(() => input.focus(), 200);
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
        appendMessage('bot', json.message || 'Sorry, ZOZO could not respond right now.', true);
        return;
      }

      const reply = json.reply || 'I could not find an answer on the website right now.';
      appendMessage('bot', reply);
      history.push({ role: 'user', text: message });
      history.push({ role: 'model', text: reply });
      if (history.length > 12) history = history.slice(-12);
    } catch {
      typingEl.remove();
      appendMessage('bot', 'Network error — please try again in a moment!', true);
    } finally {
      isBusy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  fab.addEventListener('click', () => toggleChat());
  if (expandBtn) expandBtn.addEventListener('click', toggleExpand);
  closeBtn.addEventListener('click', () => toggleChat(false));
  clearBtn.addEventListener('click', resetChat);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && widget.classList.contains('open')) {
      toggleChat(false);
    }
  });

  suggestionsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.zozo-chip');
    if (chip) sendMessage(chip.textContent);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });

  // Always show ZOZO immediately so visitors see the cute robot right away
  resetChat();

  // Sync live chatbot settings when Supabase portfolio loads
  window.addEventListener('portfolio:loaded', (e) => {
    const cfg = e.detail || {};
    if (cfg && cfg.is_enabled === false) {
      widget.classList.add('hidden');
      return;
    }
    widget.classList.remove('hidden');
    if (cfg.bot_name) botNameEl.textContent = cfg.bot_name;
    if (cfg.welcome_message) welcomeMessage = cfg.welcome_message;
    if (Array.isArray(cfg.suggested_questions) && cfg.suggested_questions.length) {
      suggestedQuestions = cfg.suggested_questions;
    }
    if (history.length === 0) resetChat();
  });
})();
