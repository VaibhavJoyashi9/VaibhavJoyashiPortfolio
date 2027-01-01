(() => {
  'use strict';

  const state = {
    view: 'overview',
    user: null,
    items: [],
    search: '',
    filter: 'all',
    confirmCallback: null,
    modalConfig: null,
    editingId: null
  };

  const VIEW_META = {
    overview: ['Overview', 'Live portfolio summary & recent updates'],
    profile: ['Profile & Bio', 'Manage hero text, bio, avatar, resume, contact info & social links'],
    projects: ['Projects', 'Add, edit, feature, reorder, and control visibility of projects'],
    skills: ['Skills & Technologies', 'Organize skills by category, proficiency, and marquee display'],
    experiences: ['Experience', 'Manage work history, contributions, tech stack, and certificates'],
    education: ['Education', 'Manage academic qualifications, institutions, and scores'],
    publications: ['Publications', 'Manage research papers, journals, and certificates'],
    certifications: ['Certifications & Achievements', 'Manage course certificates and awards'],
    services: ['Services', 'Optional services displayed on the public portfolio'],
    faqs: ['FAQs', 'Manage frequently asked questions'],
    messages: ['Contact Messages', 'Read and manage inquiries submitted via your portfolio'],
    chatbot: ['AI Chatbot', 'Configure Gemini API key, model, behavior, and view usage stats'],
    settings: ['Website Settings', 'Manage SEO metadata, favicon, accent color, and section toggles']
  };

  const CRUD_CONFIG = {
    projects: {
      singular: 'Project',
      endpoint: '/api/admin/projects',
      uploadFolder: 'projects',
      columns: ['Project', 'Period', 'Tech Stack', 'Featured', 'Visible'],
      filterField: 'is_featured',
      filterOptions: [
        ['all', 'All'],
        ['true', 'Featured'],
        ['false', 'Standard']
      ],
      fields: [
        { name: 'title', label: 'Project Title', type: 'text', required: true, placeholder: 'e.g. Cloud' },
        { name: 'title_highlight', label: 'Highlighted Word', type: 'text', placeholder: 'e.g. Kitchen' },
        { name: 'period_label', label: 'Period', type: 'text', placeholder: 'e.g. Jun 2023 – Jul 2023' },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'summary', label: 'Description', type: 'textarea', full: true, rows: 3 },
        { name: 'image_url', label: 'Project Image', type: 'upload', accept: 'image/*', folder: 'projects', full: true },
        { name: 'image_fit', label: 'Image Fit', type: 'select', options: [['cover', 'Cover (crop to fill)'], ['contain', 'Contain (show full)']], default: 'cover' },
        { name: 'tech_stack', label: 'Technologies (comma separated)', type: 'tags', placeholder: 'HTML, CSS, React, Node.js' },
        { name: 'github_url', label: 'GitHub Repository URL', type: 'url', placeholder: 'https://github.com/...' },
        { name: 'live_url', label: 'Live Demo URL', type: 'url', placeholder: 'https://...' },
        { name: 'is_featured', label: 'Featured Project', type: 'checkbox', default: false },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    skills: {
      singular: 'Skill',
      endpoint: '/api/admin/skills',
      columns: ['Skill', 'Category', 'Proficiency', 'Marquee', 'Visible'],
      filterField: 'category',
      dynamicFilter: true,
      fields: [
        { name: 'name', label: 'Technology Name', type: 'text', required: true, placeholder: 'e.g. React.js' },
        { name: 'category', label: 'Category', type: 'text', required: true, default: 'Frontend', placeholder: 'Frontend, Backend, Database, Tools & QA' },
        { name: 'proficiency', label: 'Proficiency (0-100)', type: 'number', min: 0, max: 100, default: 80 },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'icon_url', label: 'Icon URL (optional)', type: 'url', full: true, placeholder: 'https://api.iconify.design/logos:react.svg' },
        { name: 'show_in_marquee', label: 'Show in Hero Marquee', type: 'checkbox', default: false },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    experiences: {
      singular: 'Experience',
      endpoint: '/api/admin/experiences',
      columns: ['Role', 'Company', 'Duration', 'Current', 'Visible'],
      fields: [
        { name: 'job_title', label: 'Job Title', type: 'text', required: true },
        { name: 'company', label: 'Company', type: 'text', required: true },
        { name: 'location', label: 'Location', type: 'text', placeholder: 'Ratnagiri, Maharashtra' },
        { name: 'employment_type', label: 'Type', type: 'text', placeholder: 'Internship, Full-time, Freelance' },
        { name: 'start_date', label: 'Start Date', type: 'text', placeholder: 'e.g. Dec 2025' },
        { name: 'end_date', label: 'End Date', type: 'text', placeholder: 'e.g. Jun 2026' },
        { name: 'is_current', label: 'Currently working here', type: 'checkbox', default: false },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'description', label: 'Short Summary', type: 'textarea', full: true, rows: 2 },
        { name: 'contributions', label: 'Key Contributions (one per line)', type: 'lines', full: true, rows: 4 },
        { name: 'tech_stack', label: 'Tech Stack (comma separated)', type: 'tags', full: true },
        { name: 'certificate_url', label: 'Certificate Image', type: 'upload', accept: 'image/*', folder: 'certificates', full: true },
        { name: 'certificate_title', label: 'Certificate Modal Title', type: 'text' },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    education: {
      singular: 'Education',
      endpoint: '/api/admin/education',
      columns: ['Degree', 'Institution', 'Period', 'Score', 'Visible'],
      fields: [
        { name: 'degree', label: 'Degree / Qualification', type: 'text', required: true, full: true },
        { name: 'institution', label: 'Institution / College', type: 'text', required: true },
        { name: 'university', label: 'University / Board', type: 'text' },
        { name: 'period_label', label: 'Period', type: 'text', placeholder: 'e.g. 2022 – 2025' },
        { name: 'score_label', label: 'Score / Grade', type: 'text', placeholder: 'e.g. CGPA: 8.67 / 10' },
        { name: 'description', label: 'Additional Details', type: 'textarea', full: true, rows: 2 },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    publications: {
      singular: 'Publication',
      endpoint: '/api/admin/publications',
      columns: ['Title', 'Journal', 'Date', 'Visible'],
      fields: [
        { name: 'title', label: 'Paper Title', type: 'text', required: true, full: true },
        { name: 'published_date', label: 'Published Date', type: 'text', placeholder: 'e.g. 23 May 2026' },
        { name: 'journal', label: 'Journal / Publisher', type: 'text' },
        { name: 'domain', label: 'Research Domain', type: 'text', full: true },
        { name: 'technologies', label: 'Technologies Used', type: 'text', full: true },
        { name: 'description', label: 'Summary', type: 'textarea', full: true, rows: 3 },
        { name: 'paper_url', label: 'Paper URL', type: 'url', full: true },
        { name: 'certificate_url', label: 'Certificate Image', type: 'upload', accept: 'image/*', folder: 'certificates', full: true },
        { name: 'certificate_title', label: 'Certificate Title', type: 'text' },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    certifications: {
      singular: 'Entry',
      endpoint: '/api/admin/certifications',
      columns: ['Title', 'Type', 'Issuer', 'Date', 'Visible'],
      filterField: 'entry_type',
      filterOptions: [
        ['all', 'All Types'],
        ['certification', 'Certifications'],
        ['achievement', 'Achievements']
      ],
      fields: [
        { name: 'title', label: 'Title', type: 'text', required: true, full: true },
        { name: 'entry_type', label: 'Type', type: 'select', options: [['certification', 'Certification'], ['achievement', 'Achievement']], default: 'certification' },
        { name: 'issuer', label: 'Issuer / Organization', type: 'text' },
        { name: 'issued_date', label: 'Date', type: 'text', placeholder: 'e.g. 21 Jul 2025' },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'description', label: 'Description', type: 'textarea', full: true, rows: 2 },
        { name: 'image_url', label: 'Certificate Image', type: 'upload', accept: 'image/*', folder: 'certificates', full: true },
        { name: 'credential_url', label: 'Verification URL (optional)', type: 'url', full: true },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    services: {
      singular: 'Service',
      endpoint: '/api/admin/services',
      columns: ['Service', 'Icon', 'Order', 'Visible'],
      fields: [
        { name: 'title', label: 'Service Title', type: 'text', required: true },
        { name: 'icon_name', label: 'Font Awesome Icon Name', type: 'text', default: 'code', placeholder: 'e.g. code, laptop-code, database, mobile' },
        { name: 'description', label: 'Description', type: 'textarea', full: true, rows: 3 },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    },
    faqs: {
      singular: 'FAQ',
      endpoint: '/api/admin/faqs',
      columns: ['Question', 'Order', 'Visible'],
      fields: [
        { name: 'question', label: 'Question', type: 'text', required: true, full: true },
        { name: 'answer', label: 'Answer', type: 'textarea', required: true, full: true, rows: 4 },
        { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
        { name: 'is_visible', label: 'Visible on website', type: 'checkbox', default: true }
      ]
    }
  };

  const contentArea = document.getElementById('contentArea');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  function toast(msg, isError = false) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast${isError ? ' error' : ''}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: 'include',
      headers: opts.body instanceof FormData ? undefined : { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401 && !url.includes('/api/auth/login')) {
      showLogin();
      throw new Error(json.message || 'Session expired.');
    }
    if (!res.ok || json.success === false) {
      throw new Error(json.message || `Request failed (${res.status})`);
    }
    return json;
  }

  function showLogin(msg = '') {
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginView').classList.remove('hidden');
    const alert = document.getElementById('loginAlert');
    if (msg) {
      alert.textContent = msg;
      alert.classList.remove('hidden');
    } else {
      alert.classList.add('hidden');
    }
  }

  function showApp(user) {
    state.user = user;
    document.getElementById('adminEmailLabel').textContent = user.email || 'admin';
    document.getElementById('loginView').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
    navigate(state.view);
  }

  function openConfirm(title, text, onConfirm) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmText').textContent = text;
    state.confirmCallback = onConfirm;
    document.getElementById('confirmModal').classList.remove('hidden');
  }

  function closeConfirm() {
    document.getElementById('confirmModal').classList.add('hidden');
    state.confirmCallback = null;
  }

  function renderFieldInput(f, value) {
    const id = `f_${f.name}`;
    const fullCls = f.full ? ' full' : '';

    if (f.type === 'checkbox') {
      const checked = Boolean(value ?? f.default);
      return `<div class="field${fullCls}" style="justify-content:center;">
        <label class="checkbox-row"><input type="checkbox" id="${id}" name="${f.name}" ${checked ? 'checked' : ''}><span>${esc(f.label)}</span></label>
      </div>`;
    }

    if (f.type === 'textarea' || f.type === 'lines') {
      const txt = Array.isArray(value) ? value.join('\n') : (value ?? '');
      return `<div class="field${fullCls}">
        <label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>
        <textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" ${f.required ? 'required' : ''} placeholder="${esc(f.placeholder || '')}">${esc(txt)}</textarea>
      </div>`;
    }

    if (f.type === 'tags') {
      const txt = Array.isArray(value) ? value.join(', ') : (value ?? '');
      return `<div class="field${fullCls}">
        <label for="${id}">${esc(f.label)}</label>
        <input type="text" id="${id}" name="${f.name}" value="${esc(txt)}" placeholder="${esc(f.placeholder || 'Item 1, Item 2')}">
      </div>`;
    }

    if (f.type === 'select') {
      const val = value ?? f.default ?? '';
      return `<div class="field${fullCls}">
        <label for="${id}">${esc(f.label)}</label>
        <select id="${id}" name="${f.name}">${f.options.map(([ov, ol]) => `<option value="${esc(ov)}"${String(val) === String(ov) ? ' selected' : ''}>${esc(ol)}</option>`).join('')}</select>
      </div>`;
    }

    if (f.type === 'upload') {
      const val = value ?? '';
      const isPdf = (f.accept || '').includes('pdf');
      const preview = !isPdf && val ? `<img src="${esc(val)}" alt="Preview" class="upload-preview" id="${id}_preview">` : `<img src="" alt="Preview" class="upload-preview hidden" id="${id}_preview">`;
      return `<div class="field${fullCls}">
        <label for="${id}">${esc(f.label)}</label>
        <div class="upload-row">
          <input type="text" id="${id}" name="${f.name}" value="${esc(val)}" placeholder="Paste URL or upload a file">
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            <i class="fa-solid fa-cloud-arrow-up"></i> Upload
            <input type="file" class="hidden js-file-upload" data-target="${id}" data-folder="${esc(f.folder || 'misc')}" accept="${esc(f.accept || 'image/*')}">
          </label>
        </div>
        ${isPdf ? (val ? `<a href="${esc(val)}" target="_blank" rel="noopener" class="field-hint" style="color:var(--accent);">Open current PDF</a>` : '') : preview}
      </div>`;
    }

    const inputType = f.type === 'number' ? 'number' : f.type === 'url' ? 'url' : f.type === 'color' ? 'color' : f.type === 'email' ? 'email' : f.type === 'password' ? 'password' : 'text';
    const val = value ?? f.default ?? '';
    return `<div class="field${fullCls}">
      <label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>
      <input type="${inputType}" id="${id}" name="${f.name}" value="${esc(val)}" ${f.required ? 'required' : ''} ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} placeholder="${esc(f.placeholder || '')}">
      ${f.hint ? `<span class="field-hint">${esc(f.hint)}</span>` : ''}
    </div>`;
  }

  function readFormValues(formEl, fields) {
    const out = {};
    for (const f of fields) {
      const el = formEl.elements[f.name];
      if (!el) continue;
      if (f.type === 'checkbox') {
        out[f.name] = Boolean(el.checked);
      } else if (f.type === 'number') {
        out[f.name] = el.value === '' ? 0 : Number(el.value);
      } else if (f.type === 'tags') {
        out[f.name] = el.value.split(',').map((s) => s.trim()).filter(Boolean);
      } else if (f.type === 'lines') {
        out[f.name] = el.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      } else {
        out[f.name] = el.value.trim();
      }
    }
    return out;
  }

  function bindFileUploads(container) {
    container.querySelectorAll('.js-file-upload').forEach((input) => {
      input.addEventListener('change', async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const targetId = input.dataset.target;
        const folder = input.dataset.folder || 'misc';
        const label = input.closest('label');
        const oldHtml = label.innerHTML;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', folder);

        try {
          toast('Uploading file to Supabase Storage...');
          const res = await api('/api/admin/upload', { method: 'POST', body: formData });
          const targetInput = document.getElementById(targetId);
          targetInput.value = res.data.url;
          const preview = document.getElementById(`${targetId}_preview`);
          if (preview && res.data.kind === 'image') {
            preview.src = res.data.url;
            preview.classList.remove('hidden');
          }
          toast('Upload complete!');
        } catch (err) {
          toast(err.message || 'Upload failed.', true);
        } finally {
          input.value = '';
          if (label && !label.querySelector('input')) label.innerHTML = oldHtml;
        }
      });
    });
  }

  // ---------------- Views ----------------
  async function renderOverview() {
    const res = await api('/api/admin/overview');
    const { counts, experiences, recent_updates } = res.data;

    const badge = document.getElementById('unreadBadge');
    badge.textContent = String(counts.unread_messages || 0);
    badge.classList.toggle('hidden', !counts.unread_messages);

    contentArea.innerHTML = `
      <div class="stats-row">
        <div class="kpi-card"><div class="kpi-label"><span>Projects</span><i class="fa-solid fa-rocket"></i></div><div class="kpi-value">${counts.projects}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Skills</span><i class="fa-solid fa-layer-group"></i></div><div class="kpi-value">${counts.skills}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Certifications</span><i class="fa-solid fa-certificate"></i></div><div class="kpi-value">${counts.certifications}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Unread Messages</span><i class="fa-regular fa-envelope"></i></div><div class="kpi-value">${counts.unread_messages}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>AI Chat Queries</span><i class="fa-solid fa-robot"></i></div><div class="kpi-value">${counts.chatbot_queries}</div></div>
      </div>

      <div class="overview-grid">
        <div class="panel">
          <div class="panel-head"><h2>Recent Content Updates</h2></div>
          <div class="activity-list">
            ${recent_updates.length
              ? recent_updates.map((a) => `
                <div class="activity-item">
                  <div>
                    <strong>${esc(a.summary)}</strong>
                    <div class="muted small">${esc(a.admin_email)} • <span class="chip">${esc(a.action)}</span></div>
                  </div>
                  <span class="muted small" style="white-space:nowrap;">${esc(formatDate(a.created_at))}</span>
                </div>`).join('')
              : '<p class="muted small">No updates recorded yet.</p>'}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:1.25rem;">
          <div class="panel">
            <div class="panel-head"><h2>Quick Shortcuts</h2></div>
            <div class="quick-grid">
              <button type="button" class="btn btn-secondary js-nav" data-view="projects"><i class="fa-solid fa-plus"></i> Manage Projects</button>
              <button type="button" class="btn btn-secondary js-nav" data-view="skills"><i class="fa-solid fa-layer-group"></i> Manage Skills</button>
              <button type="button" class="btn btn-secondary js-nav" data-view="profile"><i class="fa-regular fa-user"></i> Edit Profile</button>
              <button type="button" class="btn btn-secondary js-nav" data-view="chatbot"><i class="fa-solid fa-robot"></i> AI Chatbot</button>
              <button type="button" class="btn btn-secondary js-nav" data-view="messages"><i class="fa-regular fa-envelope"></i> View Messages</button>
              <button type="button" class="btn btn-secondary js-nav" data-view="settings"><i class="fa-solid fa-gear"></i> Site Settings</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head"><h2>Experience Snapshot</h2></div>
            <div class="activity-list">
              ${experiences.length
                ? experiences.map((e) => `
                  <div class="activity-item">
                    <div>
                      <strong>${esc(e.job_title)}</strong>
                      <div class="muted small">${esc(e.company)}</div>
                    </div>
                    <span class="chip${e.is_current ? ' green' : ''}">${esc(e.is_current ? 'Current' : `${e.start_date} – ${e.end_date}`)}</span>
                  </div>`).join('')
                : '<p class="muted small">No experience added yet.</p>'}
            </div>
          </div>
        </div>
      </div>
    `;

    contentArea.querySelectorAll('.js-nav').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.view));
    });
  }

  async function renderProfile() {
    const res = await api('/api/admin/profile');
    const p = res.data || {};
    const fields = [
      { name: 'full_name', label: 'Full Name', type: 'text', required: true },
      { name: 'brand_initials', label: 'Navbar Logo Text / Initials', type: 'text', default: 'V.J' },
      { name: 'professional_title', label: 'Professional Title', type: 'text', full: true },
      { name: 'hero_headline_prefix', label: 'Hero Greeting Prefix', type: 'text', default: 'Hi, I Am' },
      { name: 'hero_subheadline_prefix', label: 'Hero Subtitle Prefix', type: 'text', default: 'A' },
      { name: 'hero_subheadline_highlight', label: 'Hero Subtitle Highlight', type: 'text' },
      { name: 'hero_subheadline_suffix', label: 'Hero Subtitle Suffix', type: 'text' },
      { name: 'introduction', label: 'Hero Introduction', type: 'textarea', full: true, rows: 3 },
      { name: 'about_heading', label: 'About Section Heading', type: 'text', full: true },
      { name: 'about_description', label: 'About Me Description', type: 'textarea', full: true, rows: 4 },
      { name: 'contact_intro', label: 'Contact Card Message', type: 'textarea', full: true, rows: 3 },
      { name: 'profile_image_url', label: 'Profile Photo', type: 'upload', accept: 'image/*', folder: 'profile', full: true },
      { name: 'resume_url', label: 'Resume / CV (PDF)', type: 'upload', accept: 'application/pdf', folder: 'resume', full: true },
      { name: 'email', label: 'Public Contact Email', type: 'email' },
      { name: 'phone', label: 'Phone Number', type: 'text' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'availability_text', label: 'Availability Badge Text', type: 'text', default: 'Available for work' },
      { name: 'is_available', label: 'Show as Available for Work', type: 'checkbox', default: true },
      { name: 'languages', label: 'Spoken Languages (comma separated)', type: 'tags' },
      { name: 'linkedin_url', label: 'LinkedIn URL', type: 'url' },
      { name: 'github_url', label: 'GitHub URL', type: 'url' },
      { name: 'twitter_url', label: 'Twitter / X URL', type: 'url' },
      { name: 'website_url', label: 'Personal Website URL', type: 'url' }
    ];

    contentArea.innerHTML = `
      <form id="profileForm" class="panel">
        <div class="form-grid">${fields.map((f) => renderFieldInput(f, p[f.name])).join('')}</div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" id="saveProfileBtn"><i class="fa-solid fa-floppy-disk"></i> Save Profile</button>
        </div>
      </form>
    `;

    bindFileUploads(contentArea);
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveProfileBtn');
      btn.disabled = true;
      try {
        const body = readFormValues(e.target, fields);
        await api('/api/admin/profile', { method: 'PUT', body: JSON.stringify(body) });
        toast('Profile saved! Live site & AI assistant updated.');
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function renderSettings() {
    const res = await api('/api/admin/settings');
    const s = res.data || {};
    const fields = [
      { name: 'site_title', label: 'Website Title (SEO)', type: 'text', required: true, full: true },
      { name: 'meta_description', label: 'Meta Description', type: 'textarea', full: true, rows: 3 },
      { name: 'meta_keywords', label: 'SEO Keywords (comma separated)', type: 'text', full: true },
      { name: 'favicon_url', label: 'Favicon Image', type: 'upload', accept: 'image/*', folder: 'seo', full: true },
      { name: 'og_image_url', label: 'Social Share / OG Image', type: 'upload', accept: 'image/*', folder: 'seo', full: true },
      { name: 'accent_color', label: 'Theme Accent Color', type: 'color', default: '#9AD85D' },
      { name: 'theme_mode', label: 'Theme Mode', type: 'select', options: [['dark', 'Obsidian Dark'], ['midnight', 'Midnight'], ['emerald', 'Emerald']], default: 'dark' },
      { name: 'cta_heading', label: 'Bottom CTA Heading', type: 'textarea', full: true, rows: 2 },
      { name: 'footer_note', label: 'Footer Copyright Name', type: 'text', full: true },
      { name: 'show_services', label: 'Show Services section (when items exist)', type: 'checkbox', default: false },
      { name: 'show_publications', label: 'Show Publications section', type: 'checkbox', default: true },
      { name: 'show_faqs', label: 'Show FAQ section', type: 'checkbox', default: true }
    ];

    contentArea.innerHTML = `
      <form id="settingsForm" class="panel">
        <div class="form-grid">${fields.map((f) => renderFieldInput(f, s[f.name])).join('')}</div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" id="saveSettingsBtn"><i class="fa-solid fa-floppy-disk"></i> Save Website Settings</button>
        </div>
      </form>
    `;

    bindFileUploads(contentArea);
    document.getElementById('settingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveSettingsBtn');
      btn.disabled = true;
      try {
        const body = readFormValues(e.target, fields);
        await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
        toast('Website settings saved!');
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function renderChatbot() {
    const [cfgRes, statsRes] = await Promise.all([
      api('/api/admin/chatbot'),
      api('/api/admin/chatbot/stats')
    ]);
    const c = cfgRes.data || {};
    const stats = statsRes.data || {};

    const keyStatusHtml = c.has_api_key
      ? `<span class="chip green"><i class="fa-solid fa-key"></i> Configured (${esc(c.key_source)}) ••••${esc(c.api_key_last4 || '')}</span>`
      : `<span class="chip red">No API key configured</span>`;

    contentArea.innerHTML = `
      <div class="stats-row">
        <div class="kpi-card"><div class="kpi-label"><span>Recent Queries</span><i class="fa-solid fa-comments"></i></div><div class="kpi-value">${stats.recent_total || 0}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Successful</span><i class="fa-solid fa-circle-check"></i></div><div class="kpi-value">${stats.ok_count || 0}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Errors</span><i class="fa-solid fa-triangle-exclamation"></i></div><div class="kpi-value">${stats.error_count || 0}</div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Avg Latency</span><i class="fa-solid fa-gauge-high"></i></div><div class="kpi-value">${stats.avg_latency_ms || 0}<span class="muted small"> ms</span></div></div>
        <div class="kpi-card"><div class="kpi-label"><span>Total Tokens</span><i class="fa-solid fa-coins"></i></div><div class="kpi-value">${stats.total_tokens || 0}</div></div>
      </div>

      <form id="chatbotForm" class="panel">
        <div class="panel-head">
          <h2>Gemini AI Configuration</h2>
          ${keyStatusHtml}
        </div>
        <div class="alert alert-info">
          <i class="fa-solid fa-shield-halved"></i> The Gemini API key is encrypted with AES-256-GCM before storage and is <strong>never</strong> returned to the browser or public APIs. Any portfolio edit in this dashboard is automatically synced to the chatbot.
        </div>

        <div class="form-grid">
          <div class="field full">
            <label class="checkbox-row"><input type="checkbox" name="is_enabled" ${c.is_enabled ? 'checked' : ''}><span>Enable AI Chatbot on public portfolio</span></label>
          </div>
          <div class="field">
            <label for="cbName">Chatbot Name</label>
            <input type="text" id="cbName" name="bot_name" value="${esc(c.bot_name || 'Portfolio Assistant')}" required>
          </div>
          <div class="field">
            <label for="cbModel">Gemini Model</label>
            <input type="text" id="cbModel" name="model" value="${esc(c.model || 'gemini-3.5-flash-lite')}" list="geminiModels" required>
            <datalist id="geminiModels">
              <option value="gemini-3.5-flash-lite">
              <option value="gemini-2.5-flash">
              <option value="gemini-2.5-pro">
              <option value="gemini-2.0-flash">
            </datalist>
          </div>
          <div class="field full">
            <label for="cbKey">New Gemini API Key (leave blank to keep current)</label>
            <input type="password" id="cbKey" name="api_key" placeholder="Enter new Gemini API key to replace saved key" autocomplete="new-password">
            <label class="checkbox-row" style="margin-top:0.35rem;"><input type="checkbox" name="clear_api_key"><span class="muted small">Clear saved database key (falls back to .env GEMINI_API_KEY)</span></label>
          </div>
          <div class="field full">
            <label for="cbWelcome">Welcome Message</label>
            <textarea id="cbWelcome" name="welcome_message" rows="2">${esc(c.welcome_message || '')}</textarea>
          </div>
          <div class="field full">
            <label for="cbInstructions">Custom Instructions (Grounding Rules)</label>
            <textarea id="cbInstructions" name="system_instructions" rows="4">${esc(c.system_instructions || '')}</textarea>
          </div>
          <div class="field full">
            <label for="cbSuggestions">Suggested Questions (one per line)</label>
            <textarea id="cbSuggestions" name="suggested_questions" rows="3">${esc((c.suggested_questions || []).join('\n'))}</textarea>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" id="saveChatbotBtn"><i class="fa-solid fa-floppy-disk"></i> Save Chatbot Settings</button>
        </div>
      </form>

      <div class="panel">
        <div class="panel-head"><h2>Recent Chat Activity</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Question Preview</th><th>Model</th><th>Tokens</th><th>Latency</th><th>Status</th><th>Time</th></tr></thead>
            <tbody>
              ${(stats.logs || []).length
                ? stats.logs.map((l) => `
                  <tr>
                    <td>${esc(l.question_preview)}</td>
                    <td><span class="chip">${esc(l.model_used)}</span></td>
                    <td>${l.tokens_used || 0}</td>
                    <td>${l.latency_ms || 0} ms</td>
                    <td><span class="chip ${l.status === 'ok' ? 'green' : 'red'}">${esc(l.status)}</span></td>
                    <td class="muted small">${esc(formatDate(l.created_at))}</td>
                  </tr>`).join('')
                : '<tr><td colspan="6" class="empty-cell">No chat logs yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('chatbotForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveChatbotBtn');
      btn.disabled = true;
      try {
        const f = e.target;
        const body = {
          is_enabled: f.is_enabled.checked,
          bot_name: f.bot_name.value.trim(),
          model: f.model.value.trim(),
          welcome_message: f.welcome_message.value.trim(),
          system_instructions: f.system_instructions.value.trim(),
          suggested_questions: f.suggested_questions.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
          clear_api_key: f.clear_api_key.checked
        };
        if (f.api_key.value.trim()) {
          body.api_key = f.api_key.value.trim();
        }
        await api('/api/admin/chatbot', { method: 'PUT', body: JSON.stringify(body) });
        toast('Chatbot settings saved!');
        renderChatbot();
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function renderMessages() {
    const res = await api('/api/admin/messages');
    const list = res.data || [];
    const unreadCount = list.filter((m) => !m.is_read).length;
    const badge = document.getElementById('unreadBadge');
    badge.textContent = String(unreadCount);
    badge.classList.toggle('hidden', !unreadCount);

    contentArea.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h2>Inbox (${list.length})</h2>
          <span class="chip ${unreadCount ? 'amber' : 'green'}">${unreadCount} unread</span>
        </div>
        <div class="msg-list">
          ${list.length
            ? list.map((m) => `
              <article class="msg-card${m.is_read ? '' : ' unread'}">
                <div class="msg-head">
                  <div>
                    <strong>${esc(m.name)}</strong>
                    <a href="mailto:${esc(m.email)}" class="muted small" style="margin-left:0.5rem;">${esc(m.email)}</a>
                    ${m.is_read ? '' : '<span class="chip green" style="margin-left:0.5rem;">New</span>'}
                  </div>
                  <span class="muted small">${esc(formatDate(m.created_at))}</span>
                </div>
                <p style="font-size:0.9rem;white-space:pre-wrap;">${esc(m.message)}</p>
                <div class="row-actions">
                  <a href="mailto:${encodeURIComponent(m.email)}" class="btn btn-primary btn-sm"><i class="fa-solid fa-reply"></i> Reply</a>
                  <button type="button" class="btn btn-secondary btn-sm js-msg-read" data-id="${esc(m.id)}" data-read="${m.is_read ? 'false' : 'true'}">${m.is_read ? 'Mark Unread' : 'Mark Read'}</button>
                  <button type="button" class="btn btn-danger btn-sm js-msg-del" data-id="${esc(m.id)}"><i class="fa-regular fa-trash-can"></i> Delete</button>
                </div>
              </article>`).join('')
            : '<p class="muted" style="text-align:center;padding:2rem;">No contact messages yet.</p>'}
        </div>
      </div>
    `;

    contentArea.querySelectorAll('.js-msg-read').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/admin/messages/${btn.dataset.id}/read`, {
            method: 'PATCH',
            body: JSON.stringify({ is_read: btn.dataset.read === 'true' })
          });
          renderMessages();
        } catch (err) {
          toast(err.message, true);
        }
      });
    });

    contentArea.querySelectorAll('.js-msg-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        openConfirm('Delete Message', 'Permanently delete this contact message?', async () => {
          await api(`/api/admin/messages/${btn.dataset.id}`, { method: 'DELETE' });
          toast('Message deleted.');
          renderMessages();
        });
      });
    });
  }

  function rowCellsHtml(view, item) {
    const visBtn = `<button type="button" class="vis-btn${item.is_visible ? ' on' : ''} js-toggle-vis" data-id="${esc(item.id)}" data-vis="${item.is_visible ? 'false' : 'true'}">${item.is_visible ? 'Visible' : 'Hidden'}</button>`;
    if (view === 'projects') {
      const thumb = item.image_url ? `<img src="${esc(item.image_url)}" class="thumb" alt="">` : `<div class="thumb" style="display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:0.7rem;">N/A</div>`;
      return `
        <td><div style="display:flex;align-items:center;gap:0.7rem;">${thumb}<div><strong>${esc(item.title)} ${esc(item.title_highlight || '')}</strong><div class="muted small">${esc((item.summary || '').slice(0, 55))}${(item.summary || '').length > 55 ? '…' : ''}</div></div></div></td>
        <td class="muted small">${esc(item.period_label || '—')}</td>
        <td class="small">${(item.tech_stack || []).slice(0, 3).map((t) => `<span class="chip">${esc(t)}</span>`).join(' ')}</td>
        <td>${item.is_featured ? '<span class="chip green">Featured</span>' : '<span class="chip">Standard</span>'}</td>
        <td>${visBtn}</td>`;
    }
    if (view === 'skills') {
      return `
        <td><strong>${esc(item.name)}</strong></td>
        <td><span class="chip">${esc(item.category)}</span></td>
        <td>${item.proficiency || 0}%</td>
        <td>${item.show_in_marquee ? '<span class="chip green">Yes</span>' : '<span class="chip">No</span>'}</td>
        <td>${visBtn}</td>`;
    }
    if (view === 'experiences') {
      return `
        <td><strong>${esc(item.job_title)}</strong></td>
        <td>${esc(item.company)}</td>
        <td class="muted small">${esc(item.start_date)} – ${esc(item.is_current ? 'Present' : item.end_date)}</td>
        <td>${item.is_current ? '<span class="chip green">Current</span>' : '<span class="chip">Past</span>'}</td>
        <td>${visBtn}</td>`;
    }
    if (view === 'education') {
      return `
        <td><strong>${esc(item.degree)}</strong></td>
        <td class="muted small">${esc(item.institution)}</td>
        <td class="muted small">${esc(item.period_label)}</td>
        <td><span class="chip">${esc(item.score_label || '—')}</span></td>
        <td>${visBtn}</td>`;
    }
    if (view === 'publications') {
      return `
        <td><strong>${esc(item.title)}</strong></td>
        <td class="muted small">${esc(item.journal || '—')}</td>
        <td class="muted small">${esc(item.published_date || '—')}</td>
        <td>${visBtn}</td>`;
    }
    if (view === 'certifications') {
      return `
        <td><strong>${esc(item.title)}</strong></td>
        <td><span class="chip ${item.entry_type === 'achievement' ? 'amber' : 'green'}">${esc(item.entry_type)}</span></td>
        <td class="muted small">${esc(item.issuer || '—')}</td>
        <td class="muted small">${esc(item.issued_date || '—')}</td>
        <td>${visBtn}</td>`;
    }
    if (view === 'services') {
      return `
        <td><strong>${esc(item.title)}</strong><div class="muted small">${esc((item.description || '').slice(0, 65))}</div></td>
        <td><span class="chip">${esc(item.icon_name || 'code')}</span></td>
        <td>${item.sort_order ?? 0}</td>
        <td>${visBtn}</td>`;
    }
    // faqs
    return `
      <td><strong>${esc(item.question)}</strong><div class="muted small">${esc((item.answer || '').slice(0, 75))}…</div></td>
      <td>${item.sort_order ?? 0}</td>
      <td>${visBtn}</td>`;
  }

  function openCrudModal(view, item = null) {
    const cfg = CRUD_CONFIG[view];
    state.modalConfig = cfg;
    state.editingId = item ? item.id : null;
    document.getElementById('formModalTitle').textContent = item ? `Edit ${cfg.singular}` : `Add ${cfg.singular}`;

    const form = document.getElementById('dynamicModalForm');
    form.innerHTML = `
      <div class="form-grid">
        ${cfg.fields.map((f) => renderFieldInput(f, item ? item[f.name] : undefined)).join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="modalCancelBtn">Cancel</button>
        <button type="submit" class="btn btn-primary" id="modalSaveBtn"><i class="fa-solid fa-floppy-disk"></i> ${item ? 'Save Changes' : `Create ${cfg.singular}`}</button>
      </div>
    `;
    bindFileUploads(form);
    document.getElementById('modalCancelBtn').addEventListener('click', () => {
      document.getElementById('formModal').classList.add('hidden');
    });
    document.getElementById('formModal').classList.remove('hidden');
  }

  function renderCrudTable(view) {
    const cfg = CRUD_CONFIG[view];
    const query = state.search.toLowerCase().trim();
    const filtered = state.items.filter((item) => {
      if (state.filter !== 'all' && cfg.filterField) {
        if (String(item[cfg.filterField]) !== state.filter) return false;
      }
      if (!query) return true;
      return JSON.stringify(item).toLowerCase().includes(query);
    });

    const tbody = document.getElementById('crudTbody');
    if (!tbody) return;

    tbody.innerHTML = filtered.length
      ? filtered.map((item) => `
        <tr>
          ${rowCellsHtml(view, item)}
          <td>
            <div class="row-actions">
              <button type="button" class="icon-btn js-edit" data-id="${esc(item.id)}" title="Edit"><i class="fa-regular fa-pen-to-square"></i></button>
              <button type="button" class="icon-btn danger js-delete" data-id="${esc(item.id)}" title="Delete"><i class="fa-regular fa-trash-can"></i></button>
            </div>
          </td>
        </tr>`).join('')
      : `<tr><td colspan="${cfg.columns.length + 1}" class="empty-cell">No matching records found.</td></tr>`;

    tbody.querySelectorAll('.js-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.items.find((x) => x.id === btn.dataset.id);
        if (item) openCrudModal(view, item);
      });
    });

    tbody.querySelectorAll('.js-delete').forEach((btn) => {
      btn.addEventListener('click', () => {
        openConfirm(`Delete ${cfg.singular}`, `Are you sure you want to delete this ${cfg.singular.toLowerCase()}? This cannot be undone.`, async () => {
          await api(`${cfg.endpoint}/${btn.dataset.id}`, { method: 'DELETE' });
          toast(`${cfg.singular} deleted.`);
          await loadCrudView(view);
        });
      });
    });

    tbody.querySelectorAll('.js-toggle-vis').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const isVisible = btn.dataset.vis === 'true';
          await api(`${cfg.endpoint}/${btn.dataset.id}/visibility`, {
            method: 'PATCH',
            body: JSON.stringify({ is_visible: isVisible })
          });
          toast(`Visibility updated (${isVisible ? 'Visible' : 'Hidden'}).`);
          await loadCrudView(view);
        } catch (err) {
          toast(err.message, true);
        }
      });
    });
  }

  async function loadCrudView(view) {
    const cfg = CRUD_CONFIG[view];
    const res = await api(cfg.endpoint);
    state.items = res.data || [];

    let filterHtml = '';
    if (cfg.filterOptions) {
      filterHtml = `<select class="filter-select" id="crudFilter">${cfg.filterOptions.map(([v, l]) => `<option value="${esc(v)}"${state.filter === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    } else if (cfg.dynamicFilter && cfg.filterField) {
      const vals = Array.from(new Set(state.items.map((x) => x[cfg.filterField]).filter(Boolean)));
      filterHtml = `<select class="filter-select" id="crudFilter"><option value="all">All Categories</option>${vals.map((v) => `<option value="${esc(v)}"${state.filter === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
    }

    contentArea.innerHTML = `
      <div class="panel">
        <div class="toolbar">
          <div class="toolbar-left">
            <input type="search" class="search-input" id="crudSearch" value="${esc(state.search)}" placeholder="Search ${esc(view)}...">
            ${filterHtml}
          </div>
          <button type="button" class="btn btn-primary" id="crudAddBtn"><i class="fa-solid fa-plus"></i> Add ${esc(cfg.singular)}</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr>${cfg.columns.map((c) => `<th>${esc(c)}</th>`).join('')}<th>Actions</th></tr></thead>
            <tbody id="crudTbody"></tbody>
          </table>
        </div>
      </div>
    `;

    renderCrudTable(view);

    document.getElementById('crudSearch').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderCrudTable(view);
    });
    const filterEl = document.getElementById('crudFilter');
    if (filterEl) {
      filterEl.addEventListener('change', (e) => {
        state.filter = e.target.value;
        renderCrudTable(view);
      });
    }
    document.getElementById('crudAddBtn').addEventListener('click', () => openCrudModal(view, null));
  }

  async function navigate(view) {
    state.view = view;
    state.search = '';
    state.filter = 'all';

    document.querySelectorAll('.side-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    const [title, subtitle] = VIEW_META[view] || [view, ''];
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSubtitle').textContent = subtitle;

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('active');

    contentArea.innerHTML = '<div class="loading-box"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</div>';

    try {
      if (view === 'overview') await renderOverview();
      else if (view === 'profile') await renderProfile();
      else if (view === 'settings') await renderSettings();
      else if (view === 'chatbot') await renderChatbot();
      else if (view === 'messages') await renderMessages();
      else if (CRUD_CONFIG[view]) await loadCrudView(view);
    } catch (err) {
      contentArea.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
    }
  }

  function initEvents() {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('loginBtn');
      const alert = document.getElementById('loginAlert');
      alert.classList.add('hidden');
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';

      try {
        const res = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: document.getElementById('loginEmail').value.trim(),
            password: document.getElementById('loginPassword').value
          })
        });
        showApp(res.user);
      } catch (err) {
        alert.textContent = err.message;
        alert.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In to Dashboard';
      }
    });

    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      showLogin();
    });

    document.getElementById('sidebarNav').addEventListener('click', (e) => {
      const btn = e.target.closest('.side-link');
      if (btn && btn.dataset.view) navigate(btn.dataset.view);
    });

    document.getElementById('sidebarToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebarBackdrop').classList.add('active');
    });
    document.getElementById('sidebarClose').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('active');
    });
    document.getElementById('sidebarBackdrop').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('active');
    });

    // CRUD Modal save
    document.getElementById('formModalClose').addEventListener('click', () => {
      document.getElementById('formModal').classList.add('hidden');
    });
    document.getElementById('dynamicModalForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.modalConfig) return;
      const btn = document.getElementById('modalSaveBtn');
      btn.disabled = true;
      try {
        const body = readFormValues(e.target, state.modalConfig.fields);
        const url = state.editingId
          ? `${state.modalConfig.endpoint}/${state.editingId}`
          : state.modalConfig.endpoint;
        const method = state.editingId ? 'PUT' : 'POST';
        await api(url, { method, body: JSON.stringify(body) });
        document.getElementById('formModal').classList.add('hidden');
        toast(state.editingId ? `${state.modalConfig.singular} updated!` : `${state.modalConfig.singular} created!`);
        await loadCrudView(state.view);
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });

    // Confirm Modal
    document.getElementById('confirmClose').addEventListener('click', closeConfirm);
    document.getElementById('confirmCancel').addEventListener('click', closeConfirm);
    document.getElementById('confirmOk').addEventListener('click', async () => {
      const cb = state.confirmCallback;
      closeConfirm();
      if (cb) {
        try {
          await cb();
        } catch (err) {
          toast(err.message, true);
        }
      }
    });
  }

  async function boot() {
    initEvents();
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        showLogin(json.code === 'SUPABASE_NOT_CONFIGURED' ? json.message : '');
        return;
      }
      const json = await res.json();
      showApp(json.user);
    } catch {
      showLogin();
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
