/**
 * Non-destructive dynamic sync for the ORIGINAL Home.html design.
 * - Preserves the exact original design, layout, CSS classes, and content out of the box.
 * - Once Supabase is configured and returns data from /api/portfolio, updates the
 *   existing DOM elements in-place using the exact original HTML structure & classes.
 * - Also configures the floating AI chatbot widget.
 */
(() => {
  'use strict';

  const SPARKLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" style="color:#9AD85D;background-color:transparent;" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sparkle" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"></path></svg>`;
  const GITHUB_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" style="color:#fff" class="bi bi-github" viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>`;
  const CAP_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3L1 8L12 13L21 10.09V17H23V8L12 3Z" fill="#9AD85D"/><path d="M5 10.18V15.09C5 15.09 5 19 12 19C19 19 19 15.09 19 15.09V10.18L12 13.36L5 10.18Z" fill="#9AD85D" fill-opacity="0.6"/></svg>`;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url, allowMailtoTel = false) {
    const raw = String(url ?? '').trim();
    if (!raw) return '';
    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
    try {
      const p = new URL(raw);
      if (p.protocol === 'http:' || p.protocol === 'https:') return raw;
      if (allowMailtoTel && (p.protocol === 'mailto:' || p.protocol === 'tel:')) return raw;
      return '';
    } catch {
      return '';
    }
  }

  function syncSettings(s) {
    if (!s) return;
    if (s.site_title) document.title = s.site_title;
    if (s.meta_description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) {
        m = document.createElement('meta');
        m.name = 'description';
        document.head.appendChild(m);
      }
      m.content = s.meta_description;
    }
    if (s.accent_color && /^#[0-9a-fA-F]{6}$/.test(s.accent_color)) {
      document.documentElement.style.setProperty('--Dark-Green-Shade', s.accent_color);
    }
    const finalHead = document.querySelector('.FinalHead');
    if (finalHead && s.cta_heading) finalHead.textContent = s.cta_heading;
  }

  function syncProfile(p) {
    if (!p) return;
    if (p.brand_initials) {
      document.querySelectorAll('.Logo, .nav-logo-mobile').forEach((el) => {
        el.textContent = p.brand_initials;
      });
    }
    const headTitle = document.querySelector('.headtitle');
    if (headTitle && p.full_name) {
      headTitle.innerHTML = `${esc(p.hero_headline_prefix || 'Hi, I Am')} <span class="HeadSpanTitle">${esc(p.full_name)}</span>`;
    }
    const headPara = document.querySelector('.headpara');
    if (headPara && (p.hero_subheadline_highlight || p.professional_title)) {
      headPara.innerHTML = `${esc(p.hero_subheadline_prefix || 'A')} <span class="HeadSpanTitle">${esc(p.hero_subheadline_highlight || p.professional_title)}</span> ${esc(p.hero_subheadline_suffix || '')}`;
    }
    const headTag = document.querySelector('.HeadTag');
    if (headTag && p.introduction) headTag.textContent = p.introduction;

    const resumeUrl = safeUrl(p.resume_url);
    if (resumeUrl) {
      const heroResumeLink = document.querySelector('.ButtonHead a[href$=".pdf"]');
      if (heroResumeLink) heroResumeLink.href = resumeUrl;
      const footerResumeLink = document.querySelector('.Links a[href$=".pdf"]');
      if (footerResumeLink) footerResumeLink.href = resumeUrl;
    }

    const aboutHead = document.querySelector('.AboutRightHead');
    if (aboutHead && p.about_heading) aboutHead.textContent = p.about_heading;
    const aboutPara = document.querySelector('.AboutPara');
    if (aboutPara && p.about_description) aboutPara.textContent = p.about_description;

    const avatarImg = document.querySelector('.avatar img');
    const avatarUrl = safeUrl(p.profile_image_url);
    if (avatarImg && avatarUrl) avatarImg.src = avatarUrl;

    const introText = document.querySelector('.intro-text');
    if (introText && p.contact_intro) introText.textContent = p.contact_intro;

    if (p.availability_text) {
      document.querySelectorAll('.status-badge').forEach((badge) => {
        badge.innerHTML = `<span class="dot"></span> ${esc(p.availability_text)}`;
      });
    }
  }

  function syncSkills(skills) {
    if (!Array.isArray(skills) || !skills.length) return;
    const track = document.getElementById('track');
    if (!track) return;
    const marquee = skills.filter((s) => s.show_in_marquee);
    const items = marquee.length ? marquee : skills;
    const pills = items
      .map((s) => {
        const icon = safeUrl(s.icon_url);
        return `<span class="pill">${icon ? `<img src="${esc(icon)}" alt="" /> ` : ''}${esc(s.name)}</span>`;
      })
      .join('');
    track.innerHTML = `<div class="logo-group">${pills}</div><div class="logo-group" aria-hidden="true">${pills}</div>`;
  }

  function syncExperiences(exps) {
    if (!Array.isArray(exps) || !exps.length) return;
    const box = document.querySelector('#ExperienceBox .ExpBox');
    if (!box) return;
    const oldCards = box.querySelectorAll('.ExpCompnay');
    oldCards.forEach((c) => c.remove());

    for (const e of exps) {
      const dateStr = e.is_current ? `${e.start_date} — Present` : [e.start_date, e.end_date].filter(Boolean).join(' — ');
      const certUrl = safeUrl(e.certificate_url);
      const card = document.createElement('div');
      card.className = 'ExpCompnay';
      card.setAttribute('data-aos', 'zoom-in');
      card.innerHTML = `
        <div class="exp-header">
          <h2 class="exp-title">${esc(e.job_title)}</h2>
          <span class="exp-date">${esc(dateStr)}</span>
        </div>
        <p class="exp-subtitle">${esc([e.company, e.location].filter(Boolean).join(' , '))}</p>
        ${(e.contributions || []).length ? `<h4 class="exp-label">Key Contributions</h4><ul class="exp-list">${e.contributions.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        ${(e.tech_stack || []).length ? `<h4 class="exp-label">Tech Stack</h4><div class="exp-tags">${e.tech_stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        ${certUrl ? `<button class="InternCertifiacte" type="button" data-cert-src="${esc(certUrl)}" data-cert-title="${esc(e.certificate_title || e.company)}">Certificate</button>` : ''}
      `;
      const certBtn = card.querySelector('[data-cert-src]');
      if (certBtn && typeof window.openCertModal === 'function') {
        certBtn.addEventListener('click', () => window.openCertModal(certBtn.dataset.certSrc, certBtn.dataset.certTitle));
      }
      box.appendChild(card);
    }
  }

  function renderProjectCard(p) {
    const imgUrl = safeUrl(p.image_url);
    const gh = safeUrl(p.github_url);
    const live = safeUrl(p.live_url);
    const bgStyle = imgUrl
      ? `background:url('${esc(imgUrl)}') center/${p.image_fit === 'contain' ? 'contain' : 'cover'} no-repeat !important;`
      : '';
    return `
      <div class="projectDesc" data-aos="zoom-in">
        <div class="Desc">
          <h1 class="Project-Title">${SPARKLE_SVG} ${esc(p.title)} <span style="color:#fff">${esc(p.title_highlight || '')}</span></h1>
          <div class="tech-stack">${(p.tech_stack || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;background:transparent;">
            ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer"><button class="projectLink" type="button">${GITHUB_SVG} Git Hub</button></a>` : ''}
            ${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer"><button class="projectLink" type="button">Live Demo</button></a>` : ''}
          </div>
        </div>
        <div class="Img" style="${bgStyle}"></div>
      </div>`;
  }

  function syncProjects(projects) {
    if (!Array.isArray(projects) || !projects.length) return;
    const container = document.querySelector('#ProjectBox .ProjectBox');
    const showMoreBtn = document.getElementById('showMoreBtn');
    if (!container) return;

    const featured = projects.filter((p) => p.is_featured);
    const top = featured.length ? featured : projects.slice(0, 2);
    const topIds = new Set(top.map((p) => p.id));
    const extra = projects.filter((p) => !topIds.has(p.id));

    container.innerHTML =
      top.map(renderProjectCard).join('') +
      `<div class="extra-projects" id="extraProjects">${extra.map(renderProjectCard).join('')}</div>`;

    if (showMoreBtn) {
      showMoreBtn.parentElement.style.display = extra.length ? 'flex' : 'none';
      const newExtra = document.getElementById('extraProjects');
      const cloned = showMoreBtn.cloneNode(true);
      cloned.textContent = 'Show More';
      showMoreBtn.replaceWith(cloned);
      cloned.addEventListener('click', () => {
        const isActive = newExtra.classList.toggle('active');
        cloned.textContent = isActive ? 'Show Less' : 'Show More';
        setTimeout(() => { if (window.AOS) window.AOS.refresh(); }, 650);
      });
    }
  }

  function syncEducation(education) {
    if (!Array.isArray(education) || !education.length) return;
    const grid = document.querySelector('#EduBox .ScoreCard');
    if (!grid) return;
    grid.innerHTML = education
      .slice(0, 2)
      .map((ed, idx) => `
        <div class="${idx === 0 ? 'BSC' : 'MCA'}" data-aos="${idx === 0 ? 'fade-right' : 'fade-left'}">
          <div class="edu-top">
            <div class="edu-icon">${CAP_SVG}</div>
            <span class="edu-pill">${esc(ed.period_label)}</span>
          </div>
          <h3 class="edu-title">${esc(ed.degree)}</h3>
          <p class="edu-subtitle">${esc(ed.institution)}</p>
          ${ed.university ? `<p class="edu-subtitle">${esc(ed.university)}</p>` : ''}
          ${ed.score_label ? `<span class="edu-pill edu-pill-bottom">${esc(ed.score_label)}</span>` : ''}
        </div>`)
      .join('');
  }

  function syncPublications(pubs) {
    if (!Array.isArray(pubs) || !pubs.length) return;
    const cardWrap = document.querySelector('#PublicationBox .resCard');
    if (!cardWrap) return;
    cardWrap.innerHTML = pubs
      .map((pub) => {
        const paperUrl = safeUrl(pub.paper_url);
        const certUrl = safeUrl(pub.certificate_url);
        return `
          <div class="reaesrchBoxData" data-aos="zoom-in">
            <div class="res-top">
              <div class="res-icon">${CAP_SVG}</div>
              <span class="res-pill">${esc(pub.published_date)}</span>
            </div>
            <h3 class="res-title">${esc(pub.title)}</h3>
            <div class="ResInfo">
              ${pub.journal ? `<h2 class="res-subtitle"><span style="color:#9AD85D;background-color:transparent;">Journal : </span>${esc(pub.journal)}</h2>` : ''}
              ${pub.domain ? `<h2 class="res-subtitle"><span style="color:#9AD85D;background-color:transparent;">Domain : </span>${esc(pub.domain)}</h2>` : ''}
              ${pub.technologies ? `<h2 class="res-subtitle"><span style="color:#9AD85D;background-color:transparent;">Technologies Used : </span>${esc(pub.technologies)}</h2>` : ''}
            </div>
            <div class="buttonRes">
              ${paperUrl ? `<a href="${esc(paperUrl)}" target="_blank" rel="noopener noreferrer"><button class="InternCertifiacte" type="button">Read Paper</button></a>` : ''}
              ${certUrl ? `<button class="InternCertifiacte js-dyn-cert" type="button" data-cert-src="${esc(certUrl)}" data-cert-title="${esc(pub.certificate_title || pub.title)}">Certificate</button>` : ''}
            </div>
          </div>`;
      })
      .join('');

    cardWrap.querySelectorAll('.js-dyn-cert').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof window.openCertModal === 'function') {
          window.openCertModal(btn.dataset.certSrc, btn.dataset.certTitle);
        }
      });
    });
  }

  function syncCertifications(certs) {
    if (!Array.isArray(certs) || !certs.length) return;
    const track = document.getElementById('cerTrack');
    if (!track) return;
    track.innerHTML = certs
      .map((c) => {
        const imgUrl = safeUrl(c.image_url);
        return `
          <div class="extraCertificate">
            <div class="cer-top">
              <div class="cer-icon">${CAP_SVG}</div>
              <span class="cer-pill">${esc(c.issued_date)}</span>
            </div>
            <h3 class="cer-title">${esc(c.title)}</h3>
            <p class="cer-subtitle"><span style="color:#9AD85D;background-color:transparent;">Course From :</span> ${esc(c.issuer)}</p>
            ${imgUrl ? `<button class="InternCertifiacte js-dyn-cert" type="button" data-cert-src="${esc(imgUrl)}" data-cert-title="${esc(c.issuer || c.title)}">Certificate</button>` : ''}
          </div>`;
      })
      .join('');

    track.querySelectorAll('.js-dyn-cert').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof window.openCertModal === 'function') {
          window.openCertModal(btn.dataset.certSrc, btn.dataset.certTitle);
        }
      });
    });
  }

  function syncFaqs(faqs) {
    if (!Array.isArray(faqs) || !faqs.length) return;
    const wrap = document.querySelector('#FAQBox .FAQQuestion');
    if (!wrap) return;
    wrap.innerHTML = faqs
      .map((f) => `
        <div class="faq-item">
          <button class="faq-question" type="button">
            <span style="background-color:#191920;">${esc(f.question)}</span>
            <span class="faq-icon">
              <svg width="14" height="8" viewBox="0 0 14 8" fill="none" style="background-color:#191920;">
                <path d="M1 1L7 7L13 1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>
          <div class="faq-answer"><p>${esc(f.answer)}</p></div>
        </div>`)
      .join('');

    wrap.querySelectorAll('.faq-question').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.parentElement;
        const isActive = item.classList.contains('active');
        wrap.querySelectorAll('.faq-item').forEach((i) => i.classList.remove('active'));
        if (!isActive) item.classList.add('active');
      });
    });
  }

  async function init() {
    try {
      const res = await fetch('/api/portfolio', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const json = await res.json();
      if (!json.success || !json.data) return;

      const data = json.data;
      if (data.configured) {
        syncSettings(data.settings);
        syncProfile(data.profile);
        syncSkills(data.skills);
        syncExperiences(data.experiences);
        syncProjects(data.projects);
        syncEducation(data.education);
        syncPublications(data.publications);
        syncCertifications(data.certifications);
        syncFaqs(data.faqs);
        if (window.AOS) window.AOS.refresh();
      }

      window.dispatchEvent(new CustomEvent('portfolio:loaded', { detail: data.chatbot || { is_enabled: false } }));
    } catch {
      // Fail silently — original Home.html design & content stay 100% intact
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
