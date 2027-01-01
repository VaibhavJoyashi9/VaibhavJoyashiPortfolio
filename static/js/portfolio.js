(() => {
  'use strict';

  const state = {
    data: null,
    projectFilter: 'featured',
    showAllProjects: false,
    cerIndex: 0,
    cerTimer: null,
    certZoom: 100
  };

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
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return raw;
      if (allowMailtoTel && (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:')) return raw;
      return '';
    } catch {
      return '';
    }
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '154, 216, 93';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }

  function showToast(message, isSuccess = true) {
    const overlay = document.getElementById('OverlyScreen');
    const img = document.getElementById('AlertMsgEmailImg');
    const text = document.getElementById('AlertMsgEmail');
    if (!overlay || !img || !text) return;
    img.src = isSuccess ? '/success.png' : '/fail.png';
    text.textContent = message;
    overlay.classList.add('active');
    setTimeout(() => overlay.classList.remove('active'), 2600);
  }

  function openCertModal(src, title) {
    const url = safeUrl(src);
    if (!url) return;
    const modal = document.getElementById('certModal');
    const img = document.getElementById('certImage');
    const heading = document.getElementById('certTitle');
    img.src = url;
    heading.textContent = title || 'Certificate';
    state.certZoom = 100;
    updateCertZoom();
    modal.classList.add('active');
    document.body.classList.add('modal-lock');
  }

  function closeCertModal() {
    document.getElementById('certModal').classList.remove('active');
    document.body.classList.remove('modal-lock');
  }

  function updateCertZoom() {
    document.getElementById('zoomLevel').textContent = `${state.certZoom}%`;
    document.getElementById('certImage').style.transform = `scale(${state.certZoom / 100})`;
  }

  function applySettings(settings, profile) {
    if (settings) {
      if (settings.site_title) {
        document.title = settings.site_title;
        document.getElementById('ogTitle').content = settings.site_title;
      }
      if (settings.meta_description) {
        document.getElementById('metaDesc').content = settings.meta_description;
        document.getElementById('ogDesc').content = settings.meta_description;
      }
      if (settings.meta_keywords) {
        document.getElementById('metaKeywords').content = settings.meta_keywords;
      }
      const fav = safeUrl(settings.favicon_url);
      if (fav) document.getElementById('siteFavicon').href = fav;
      const og = safeUrl(settings.og_image_url);
      if (og) document.getElementById('ogImage').content = og;

      if (settings.accent_color && /^#[0-9a-fA-F]{6}$/.test(settings.accent_color)) {
        document.documentElement.style.setProperty('--accent', settings.accent_color);
        document.documentElement.style.setProperty('--accent-rgb', hexToRgb(settings.accent_color));
      }
      if (settings.cta_heading) {
        document.getElementById('ctaHeading').textContent = settings.cta_heading;
      }
    }

    const ownerName = (settings && settings.footer_note) || (profile && profile.full_name) || 'Portfolio';
    const year = new Date().getFullYear();
    document.getElementById('footerCopy').textContent = `© ${year} ${ownerName}. All rights reserved.`;
  }

  function buildSocialButtons(profile) {
    if (!profile) return '';
    const items = [];
    if (profile.linkedin_url) items.push({ label: 'LinkedIn', url: profile.linkedin_url, icon: 'fa-brands fa-linkedin-in' });
    if (profile.github_url) items.push({ label: 'GitHub', url: profile.github_url, icon: 'fa-brands fa-github' });
    if (profile.twitter_url) items.push({ label: 'Twitter / X', url: profile.twitter_url, icon: 'fa-brands fa-x-twitter' });
    if (profile.website_url) items.push({ label: 'Website', url: profile.website_url, icon: 'fa-solid fa-globe' });
    if (profile.email) items.push({ label: 'Email', url: `mailto:${profile.email}`, icon: 'fa-regular fa-envelope' });
    if (Array.isArray(profile.extra_social_links)) {
      for (const extra of profile.extra_social_links) {
        if (extra && extra.url) {
          items.push({ label: extra.label || 'Link', url: extra.url, icon: extra.icon || 'fa-solid fa-link' });
        }
      }
    }

    return items
      .map((item) => {
        const href = safeUrl(item.url, true);
        if (!href) return '';
        const isMail = href.startsWith('mailto:') || href.startsWith('tel:');
        return `<a href="${esc(href)}" class="social-chip" aria-label="${esc(item.label)}" title="${esc(item.label)}"${isMail ? '' : ' target="_blank" rel="noopener noreferrer"'}><i class="${esc(item.icon)}"></i></a>`;
      })
      .join('');
  }

  function renderProfile(profile) {
    if (!profile) {
      document.getElementById('heroTitle').textContent = 'Welcome to My Portfolio';
      document.getElementById('heroSubtitle').textContent = 'Content will appear once database setup is complete.';
      document.getElementById('heroIntro').textContent = '';
      document.getElementById('heroAvailabilityText').textContent = 'Setup Pending';
      return;
    }

    document.getElementById('brandText').textContent = profile.brand_initials || profile.full_name || 'Portfolio';

    const availText = profile.availability_text || (profile.is_available ? 'Available for work' : 'Currently busy');
    ['heroAvailabilityText', 'contactAvailabilityText', 'ctaAvailabilityText'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = availText;
    });

    const heroTitle = document.getElementById('heroTitle');
    heroTitle.innerHTML = `${esc(profile.hero_headline_prefix || 'Hi, I Am')} <span class="accent-text">${esc(profile.full_name || '')}</span>`;

    const sub = document.getElementById('heroSubtitle');
    sub.innerHTML = `${esc(profile.hero_subheadline_prefix || '')} <span class="accent-text">${esc(profile.hero_subheadline_highlight || profile.professional_title || '')}</span> ${esc(profile.hero_subheadline_suffix || '')}`.trim();

    document.getElementById('heroIntro').textContent = profile.introduction || '';

    const resumeUrl = safeUrl(profile.resume_url);
    const resumeBtn = document.getElementById('heroResumeBtn');
    if (resumeUrl) {
      resumeBtn.href = resumeUrl;
      resumeBtn.classList.remove('hidden');
    } else {
      resumeBtn.classList.add('hidden');
    }

    const socialHtml = buildSocialButtons(profile);
    document.getElementById('heroSocials').innerHTML = socialHtml;
    document.getElementById('aboutSocials').innerHTML = socialHtml;

    document.getElementById('aboutHeading').textContent = profile.about_heading || `About ${profile.full_name}`;
    document.getElementById('aboutDescription').textContent = profile.about_description || profile.introduction || '';

    const metaBits = [];
    if (profile.location) metaBits.push(`<span><i class="fa-solid fa-location-dot"></i> ${esc(profile.location)}</span>`);
    if (Array.isArray(profile.languages) && profile.languages.length) {
      metaBits.push(`<span><i class="fa-solid fa-language"></i> ${esc(profile.languages.join(', '))}</span>`);
    }
    document.getElementById('aboutMeta').innerHTML = metaBits.join('');

    const avatarUrl = safeUrl(profile.profile_image_url) || '/avtar.png';
    document.getElementById('contactAvatar').src = avatarUrl;
    document.getElementById('contactNameHeading').textContent = profile.full_name || '';
    document.getElementById('contactTitleSub').textContent = profile.professional_title || '';
    document.getElementById('contactIntro').textContent = profile.contact_intro || '';

    const quick = [];
    if (profile.phone) quick.push(`<a href="tel:${esc(profile.phone.replace(/\s+/g, ''))}" class="quick-link"><i class="fa-solid fa-phone"></i> ${esc(profile.phone)}</a>`);
    if (profile.email) quick.push(`<a href="mailto:${esc(profile.email)}" class="quick-link"><i class="fa-solid fa-envelope"></i> ${esc(profile.email)}</a>`);
    if (profile.location) quick.push(`<span class="quick-link"><i class="fa-solid fa-location-dot"></i> ${esc(profile.location)}</span>`);
    document.getElementById('contactQuickLinks').innerHTML = quick.join('');

    const footerLinks = [];
    if (profile.phone) footerLinks.push(`<a href="tel:${esc(profile.phone.replace(/\s+/g, ''))}" class="cta-pill"><i class="fa-solid fa-phone"></i> ${esc(profile.phone)}</a>`);
    if (profile.email) footerLinks.push(`<a href="mailto:${esc(profile.email)}" class="cta-pill"><i class="fa-solid fa-envelope"></i> ${esc(profile.email)}</a>`);
    if (profile.linkedin_url) footerLinks.push(`<a href="${esc(safeUrl(profile.linkedin_url))}" target="_blank" rel="noopener noreferrer" class="cta-pill"><i class="fa-brands fa-linkedin"></i> LinkedIn</a>`);
    if (profile.github_url) footerLinks.push(`<a href="${esc(safeUrl(profile.github_url))}" target="_blank" rel="noopener noreferrer" class="cta-pill"><i class="fa-brands fa-github"></i> GitHub</a>`);
    if (resumeUrl) footerLinks.push(`<a href="${esc(resumeUrl)}" target="_blank" rel="noopener" class="cta-pill"><i class="fa-solid fa-download"></i> Resume</a>`);
    document.getElementById('footerLinks').innerHTML = footerLinks.join('');
  }

  function renderStats(data) {
    document.getElementById('statProjects').textContent = `${data.projects.length}`;
    document.getElementById('statCerts').textContent = `${data.certifications.length}`;
    document.getElementById('statExp').textContent = `${data.experiences.length}`;
    document.getElementById('statPubs').textContent = `${data.publications.length}`;
  }

  function renderSkills(skills) {
    const marqueeSection = document.getElementById('marqueeSection');
    const marqueeTrack = document.getElementById('marqueeTrack');
    const marqueeItems = skills.filter((s) => s.show_in_marquee);
    const sourceMarquee = marqueeItems.length ? marqueeItems : skills.slice(0, 14);

    if (sourceMarquee.length) {
      const groupHtml = sourceMarquee
        .map((s) => {
          const icon = safeUrl(s.icon_url);
          return `<span class="tech-pill">${icon ? `<img src="${esc(icon)}" alt="" loading="lazy" width="18" height="18">` : ''}${esc(s.name)}</span>`;
        })
        .join('');
      marqueeTrack.innerHTML = `<div class="marquee-group">${groupHtml}</div><div class="marquee-group" aria-hidden="true">${groupHtml}</div>`;
      marqueeSection.classList.remove('hidden');
    } else {
      marqueeSection.classList.add('hidden');
    }

    const container = document.getElementById('skillsContainer');
    if (!skills.length) {
      container.innerHTML = '<div class="empty-state">No skills added yet.</div>';
      return;
    }

    const groups = new Map();
    for (const s of skills) {
      const cat = s.category || 'General';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(s);
    }

    container.innerHTML = Array.from(groups.entries())
      .map(([cat, list]) => {
        const itemsHtml = list
          .map((s) => {
            const pct = Math.max(0, Math.min(100, Number(s.proficiency) || 0));
            const icon = safeUrl(s.icon_url);
            return `
              <div class="skill-item">
                <div class="skill-row-top">
                  <span class="skill-name">${icon ? `<img src="${esc(icon)}" alt="" loading="lazy" width="18" height="18">` : ''}${esc(s.name)}</span>
                  ${pct ? `<span class="skill-pct">${pct}%</span>` : ''}
                </div>
                ${pct ? `<div class="skill-bar"><div class="skill-bar-fill" style="width:${pct}%"></div></div>` : ''}
              </div>`;
          })
          .join('');
        return `
          <div class="skill-group-card reveal visible">
            <div class="skill-group-title">
              <span>${esc(cat)}</span>
              <span class="skill-group-count">${list.length}</span>
            </div>
            <div class="skill-list">${itemsHtml}</div>
          </div>`;
      })
      .join('');
  }

  function renderExperiences(experiences) {
    const container = document.getElementById('experienceContainer');
    if (!experiences.length) {
      container.innerHTML = '<div class="empty-state">No experience entries added yet.</div>';
      return;
    }

    container.innerHTML = experiences
      .map((exp) => {
        const dateLabel = exp.is_current
          ? `${exp.start_date || ''} — Present`
          : [exp.start_date, exp.end_date].filter(Boolean).join(' — ');
        const contribs = Array.isArray(exp.contributions) && exp.contributions.length
          ? `<div class="exp-label">Key Contributions</div><ul class="exp-list">${exp.contributions.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`
          : '';
        const tags = Array.isArray(exp.tech_stack) && exp.tech_stack.length
          ? `<div class="exp-label">Tech Stack</div><div class="tag-row">${exp.tech_stack.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`
          : '';
        const certBtn = safeUrl(exp.certificate_url)
          ? `<div style="margin-top:1.25rem;"><button type="button" class="btn btn-secondary btn-sm js-cert-open" data-src="${esc(safeUrl(exp.certificate_url))}" data-title="${esc(exp.certificate_title || `${exp.company} Certificate`)}"><i class="fa-regular fa-file-image"></i> View Certificate</button></div>`
          : '';

        return `
          <article class="exp-card reveal visible">
            <div class="exp-top">
              <h3 class="exp-role">${esc(exp.job_title)}</h3>
              ${dateLabel ? `<span class="exp-meta-badge${exp.is_current ? ' current' : ''}"><i class="fa-regular fa-calendar"></i> ${esc(dateLabel)}</span>` : ''}
            </div>
            <p class="exp-company">${esc(exp.company)}${exp.location ? ` <span>• ${esc(exp.location)}</span>` : ''}${exp.employment_type ? ` <span>• ${esc(exp.employment_type)}</span>` : ''}</p>
            ${exp.description ? `<p class="exp-desc">${esc(exp.description)}</p>` : ''}
            ${contribs}
            ${tags}
            ${certBtn}
          </article>`;
      })
      .join('');
  }

  function renderProjects() {
    const projects = (state.data && state.data.projects) || [];
    const container = document.getElementById('projectsContainer');
    const showMoreWrap = document.getElementById('showMoreWrapper');
    const showMoreBtn = document.getElementById('showMoreBtn');

    if (!projects.length) {
      container.innerHTML = '<div class="empty-state">No projects added yet.</div>';
      showMoreWrap.classList.add('hidden');
      return;
    }

    const featured = projects.filter((p) => p.is_featured);
    let list = projects;

    if (state.projectFilter === 'featured' && featured.length && !state.showAllProjects) {
      list = featured;
      if (projects.length > featured.length) {
        showMoreWrap.classList.remove('hidden');
        showMoreBtn.textContent = `Show All Projects (${projects.length})`;
      } else {
        showMoreWrap.classList.add('hidden');
      }
    } else if (state.projectFilter === 'featured' && state.showAllProjects) {
      showMoreWrap.classList.remove('hidden');
      showMoreBtn.textContent = 'Show Featured Only';
    } else {
      showMoreWrap.classList.add('hidden');
    }

    container.innerHTML = list
      .map((p) => {
        const imgUrl = safeUrl(p.image_url);
        const fitClass = p.image_fit === 'contain' ? 'fit-contain' : 'fit-cover';
        const gh = safeUrl(p.github_url);
        const live = safeUrl(p.live_url);
        const mediaHtml = imgUrl
          ? `<img src="${esc(imgUrl)}" alt="${esc(`${p.title} ${p.title_highlight || ''}`.trim())}" class="${fitClass}" loading="lazy">`
          : `<div class="project-placeholder"><i class="fa-solid fa-code"></i><span>${esc(p.title)}</span></div>`;

        return `
          <article class="project-card reveal visible">
            <div class="project-media">
              ${mediaHtml}
              ${p.is_featured ? '<span class="project-badge"><i class="fa-solid fa-star"></i> Featured</span>' : ''}
            </div>
            <div class="project-body">
              <div class="project-title-row">
                <h3 class="project-title">${esc(p.title)} <span class="accent-text">${esc(p.title_highlight || '')}</span></h3>
                ${p.period_label ? `<span class="project-period">${esc(p.period_label)}</span>` : ''}
              </div>
              ${p.summary ? `<p class="project-summary">${esc(p.summary)}</p>` : ''}
              ${Array.isArray(p.tech_stack) && p.tech_stack.length ? `<div class="tag-row">${p.tech_stack.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
              <div class="project-actions">
                ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><i class="fa-brands fa-github"></i> Source Code</a>` : ''}
                ${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm"><i class="fa-solid fa-arrow-up-right-from-square"></i> Live Demo</a>` : ''}
              </div>
            </div>
          </article>`;
      })
      .join('');
  }

  function renderEducation(education) {
    const container = document.getElementById('educationContainer');
    if (!education.length) {
      container.innerHTML = '<div class="empty-state">No education records added yet.</div>';
      return;
    }

    container.innerHTML = education
      .map((ed) => `
        <article class="edu-card reveal visible">
          <div class="edu-top">
            <div class="card-icon"><i class="fa-solid fa-graduation-cap"></i></div>
            ${ed.period_label ? `<span class="pill-muted">${esc(ed.period_label)}</span>` : ''}
          </div>
          <h3 class="edu-degree">${esc(ed.degree)}</h3>
          <p class="edu-inst">${esc(ed.institution)}</p>
          ${ed.university ? `<p class="edu-univ">${esc(ed.university)}</p>` : ''}
          ${ed.description ? `<p class="edu-univ">${esc(ed.description)}</p>` : ''}
          ${ed.score_label ? `<span class="pill-muted edu-score">${esc(ed.score_label)}</span>` : ''}
        </article>`)
      .join('');
  }

  function renderPublications(publications, settings) {
    const section = document.getElementById('publications');
    const navLink = document.getElementById('navPublications');
    const visible = (!settings || settings.show_publications !== false) && publications.length > 0;
    section.classList.toggle('hidden', !visible);
    navLink.classList.toggle('hidden', !visible);
    if (!visible) return;

    document.getElementById('publicationsContainer').innerHTML = publications
      .map((pub) => {
        const paperUrl = safeUrl(pub.paper_url);
        const certUrl = safeUrl(pub.certificate_url);
        return `
          <article class="pub-card reveal visible">
            <div class="edu-top">
              <div class="card-icon"><i class="fa-solid fa-book-open"></i></div>
              ${pub.published_date ? `<span class="pill-muted">${esc(pub.published_date)}</span>` : ''}
            </div>
            <h3 class="pub-title">${esc(pub.title)}</h3>
            <div class="pub-details">
              ${pub.journal ? `<p><strong>Journal:</strong> ${esc(pub.journal)}</p>` : ''}
              ${pub.domain ? `<p><strong>Domain:</strong> ${esc(pub.domain)}</p>` : ''}
              ${pub.technologies ? `<p><strong>Technologies:</strong> ${esc(pub.technologies)}</p>` : ''}
              ${pub.description ? `<p>${esc(pub.description)}</p>` : ''}
            </div>
            <div class="project-actions">
              ${paperUrl ? `<a href="${esc(paperUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm"><i class="fa-solid fa-arrow-up-right-from-square"></i> Read Paper</a>` : ''}
              ${certUrl ? `<button type="button" class="btn btn-secondary btn-sm js-cert-open" data-src="${esc(certUrl)}" data-title="${esc(pub.certificate_title || pub.title)}"><i class="fa-regular fa-file-image"></i> Certificate</button>` : ''}
            </div>
          </article>`;
      })
      .join('');
  }

  function getCerVisibleCount() {
    return window.innerWidth <= 1024 ? 1 : 2;
  }

  function updateCerSlider() {
    const track = document.getElementById('cerTrack');
    const cards = track.querySelectorAll('.cer-card');
    const prevBtn = document.getElementById('cerPrevBtn');
    const nextBtn = document.getElementById('cerNextBtn');
    if (!cards.length) return;

    const visible = getCerVisibleCount();
    const maxIndex = Math.max(0, cards.length - visible);
    if (state.cerIndex > maxIndex) state.cerIndex = maxIndex;

    const cardWidth = cards[0].getBoundingClientRect().width;
    const gap = parseFloat(window.getComputedStyle(track).gap) || 20;
    track.style.transform = `translateX(-${state.cerIndex * (cardWidth + gap)}px)`;
    prevBtn.disabled = state.cerIndex === 0;
    nextBtn.disabled = state.cerIndex >= maxIndex;
  }

  function startCerAutoSlide() {
    stopCerAutoSlide();
    const track = document.getElementById('cerTrack');
    const total = track.querySelectorAll('.cer-card').length;
    if (total <= getCerVisibleCount()) return;
    state.cerTimer = setInterval(() => {
      const maxIndex = Math.max(0, total - getCerVisibleCount());
      state.cerIndex = state.cerIndex < maxIndex ? state.cerIndex + 1 : 0;
      updateCerSlider();
    }, 3500);
  }

  function stopCerAutoSlide() {
    if (state.cerTimer) {
      clearInterval(state.cerTimer);
      state.cerTimer = null;
    }
  }

  function renderCertifications(certs, achievements) {
    const track = document.getElementById('cerTrack');
    const controls = document.getElementById('cerSliderControls');

    if (!certs.length) {
      track.innerHTML = '<div class="empty-state" style="width:100%;">No certifications added yet.</div>';
      controls.classList.add('hidden');
    } else {
      track.innerHTML = certs
        .map((c) => {
          const imgUrl = safeUrl(c.image_url);
          const credUrl = safeUrl(c.credential_url);
          return `
            <article class="cer-card">
              <div class="edu-top">
                <div class="card-icon"><i class="fa-solid fa-certificate"></i></div>
                ${c.issued_date ? `<span class="pill-muted">${esc(c.issued_date)}</span>` : ''}
              </div>
              <h3 class="cer-title">${esc(c.title)}</h3>
              ${c.issuer ? `<p class="cer-issuer"><strong>Issued by:</strong> ${esc(c.issuer)}</p>` : ''}
              ${c.description ? `<p class="muted-text">${esc(c.description)}</p>` : ''}
              <div class="cer-card-actions">
                ${imgUrl ? `<button type="button" class="btn btn-secondary btn-sm js-cert-open" data-src="${esc(imgUrl)}" data-title="${esc(c.title)}"><i class="fa-regular fa-eye"></i> View Certificate</button>` : ''}
                ${credUrl ? `<a href="${esc(credUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm"><i class="fa-solid fa-arrow-up-right-from-square"></i> Verify</a>` : ''}
              </div>
            </article>`;
        })
        .join('');
      controls.classList.toggle('hidden', certs.length <= getCerVisibleCount());
      state.cerIndex = 0;
      requestAnimationFrame(() => {
        updateCerSlider();
        startCerAutoSlide();
      });
    }

    const achWrap = document.getElementById('achievementsWrap');
    const achContainer = document.getElementById('achievementsContainer');
    if (achievements.length) {
      achWrap.classList.remove('hidden');
      achContainer.innerHTML = achievements
        .map((a) => `
          <div class="achievement-card reveal visible">
            <div class="card-icon"><i class="fa-solid fa-trophy"></i></div>
            <div>
              <h4>${esc(a.title)}</h4>
              <p>${esc([a.issuer, a.issued_date].filter(Boolean).join(' • '))}</p>
              ${a.description ? `<p style="margin-top:0.25rem;">${esc(a.description)}</p>` : ''}
            </div>
          </div>`)
        .join('');
    } else {
      achWrap.classList.add('hidden');
    }
  }

  function renderServices(services, settings) {
    const section = document.getElementById('services');
    const navLink = document.getElementById('navServices');
    const visible = (!settings || settings.show_services !== false) && services.length > 0;
    section.classList.toggle('hidden', !visible);
    navLink.classList.toggle('hidden', !visible);
    if (!visible) return;

    document.getElementById('servicesContainer').innerHTML = services
      .map((s) => `
        <article class="service-card reveal visible">
          <div class="card-icon"><i class="fa-solid fa-${esc(s.icon_name || 'code')}"></i></div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description)}</p>
        </article>`)
      .join('');
  }

  function renderFaqs(faqs, settings) {
    const section = document.getElementById('faqs');
    const navLink = document.getElementById('navFaqs');
    const visible = (!settings || settings.show_faqs !== false) && faqs.length > 0;
    section.classList.toggle('hidden', !visible);
    navLink.classList.toggle('hidden', !visible);
    if (!visible) return;

    const container = document.getElementById('faqContainer');
    container.innerHTML = faqs
      .map((f) => `
        <div class="faq-item">
          <button type="button" class="faq-question" aria-expanded="false">
            <span>${esc(f.question)}</span>
            <i class="fa-solid fa-chevron-down"></i>
          </button>
          <div class="faq-answer">
            <p>${esc(f.answer)}</p>
          </div>
        </div>`)
      .join('');
  }

  function initInteractions() {
    // Sticky header & scrollspy
    const header = document.getElementById('siteHeader');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    window.addEventListener(
      'scroll',
      () => {
        header.classList.toggle('scrolled', window.scrollY > 20);
        const y = window.scrollY + 140;
        let currentId = 'top';
        for (const sec of sections) {
          if (!sec.classList.contains('hidden') && sec.offsetTop <= y) {
            currentId = sec.id || 'top';
          }
        }
        navLinks.forEach((a) => {
          a.classList.toggle('active', a.getAttribute('href') === `#${currentId}`);
        });
      },
      { passive: true }
    );

    // Mobile drawer
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    const navBackdrop = document.getElementById('navBackdrop');
    const setMenuOpen = (open) => {
      navToggle.classList.toggle('active', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navMenu.classList.toggle('open', open);
      navBackdrop.classList.toggle('active', open);
      document.body.classList.toggle('nav-lock', open);
    };
    navToggle.addEventListener('click', () => setMenuOpen(!navMenu.classList.contains('open')));
    navBackdrop.addEventListener('click', () => setMenuOpen(false));
    navMenu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenuOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024) setMenuOpen(false);
      updateCerSlider();
    });

    // Project filter pills & show more
    document.getElementById('projectFilters').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      document.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.projectFilter = btn.dataset.filter;
      state.showAllProjects = false;
      renderProjects();
    });

    document.getElementById('showMoreBtn').addEventListener('click', () => {
      state.showAllProjects = !state.showAllProjects;
      renderProjects();
    });

    // Certificate slider controls
    document.getElementById('cerPrevBtn').addEventListener('click', () => {
      if (state.cerIndex > 0) {
        state.cerIndex--;
        updateCerSlider();
      }
      startCerAutoSlide();
    });
    document.getElementById('cerNextBtn').addEventListener('click', () => {
      const total = document.getElementById('cerTrack').querySelectorAll('.cer-card').length;
      const maxIndex = Math.max(0, total - getCerVisibleCount());
      if (state.cerIndex < maxIndex) {
        state.cerIndex++;
        updateCerSlider();
      }
      startCerAutoSlide();
    });

    const viewport = document.getElementById('cerSliderViewport');
    viewport.addEventListener('mouseenter', stopCerAutoSlide);
    viewport.addEventListener('mouseleave', startCerAutoSlide);
    viewport.addEventListener('touchstart', stopCerAutoSlide, { passive: true });
    viewport.addEventListener('touchend', () => setTimeout(startCerAutoSlide, 1200), { passive: true });

    // Delegate cert modal open
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.js-cert-open');
      if (btn) {
        openCertModal(btn.dataset.src, btn.dataset.title);
      }
    });

    document.getElementById('certCloseBtn').addEventListener('click', closeCertModal);
    document.getElementById('certZoomIn').addEventListener('click', () => {
      state.certZoom = Math.min(300, state.certZoom + 15);
      updateCertZoom();
    });
    document.getElementById('certZoomOut').addEventListener('click', () => {
      state.certZoom = Math.max(40, state.certZoom - 15);
      updateCertZoom();
    });
    document.getElementById('certModal').addEventListener('click', (e) => {
      if (e.target.id === 'certModal' || e.target.id === 'certModalBody') closeCertModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCertModal();
    });

    // FAQ accordion (delegated)
    document.getElementById('faqContainer').addEventListener('click', (e) => {
      const btn = e.target.closest('.faq-question');
      if (!btn) return;
      const item = btn.parentElement;
      const wasActive = item.classList.contains('active');
      document.querySelectorAll('.faq-item').forEach((el) => {
        el.classList.remove('active');
        el.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        el.querySelector('.faq-answer').style.maxHeight = null;
      });
      if (!wasActive) {
        item.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
        const answer = item.querySelector('.faq-answer');
        answer.style.maxHeight = `${answer.scrollHeight}px`;
      }
    });

    // Contact Form (with fixed validation using &&)
    document.getElementById('contactForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('contactName');
      const emailEl = document.getElementById('contactEmail');
      const msgEl = document.getElementById('contactMessage');
      const submitBtn = document.getElementById('contactSubmitBtn');

      const name = nameEl.value.trim();
      const email = emailEl.value.trim();
      const msg = msgEl.value.trim();

      let valid = true;
      nameEl.classList.toggle('invalid', !name);
      emailEl.classList.toggle('invalid', !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
      msgEl.classList.toggle('invalid', msg.length < 3);

      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || msg.length < 3) {
        valid = false;
      }
      if (!valid) {
        showToast('Please fill out all fields with a valid email.', false);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, msg })
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Message delivery failed.');
        }
        showToast(json.message || 'Message delivered successfully!', true);
        e.target.reset();
      } catch (err) {
        showToast(err.message || 'Message delivery failed.', false);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-regular fa-paper-plane"></i> Send Message';
      }
    });

    // Lightweight IntersectionObserver reveal
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  }

  async function loadPortfolio() {
    try {
      const res = await fetch('/api/portfolio', { headers: { Accept: 'application/json' } });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load portfolio');

      const data = json.data;
      state.data = data;

      document.getElementById('setupBanner').classList.toggle('hidden', Boolean(data.configured));

      applySettings(data.settings, data.profile);
      renderProfile(data.profile);
      renderStats(data);
      renderSkills(data.skills || []);
      renderExperiences(data.experiences || []);
      renderProjects();
      renderEducation(data.education || []);
      renderPublications(data.publications || [], data.settings);
      renderCertifications(data.certifications || [], data.achievements || []);
      renderServices(data.services || [], data.settings);
      renderFaqs(data.faqs || [], data.settings);

      // Hand safe chatbot configuration to chatbot.js
      window.dispatchEvent(new CustomEvent('portfolio:loaded', { detail: data.chatbot || {} }));
    } catch (err) {
      console.error('Portfolio load error:', err);
      document.getElementById('setupBanner').classList.remove('hidden');
      renderProfile(null);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('footerYear').textContent = String(new Date().getFullYear());
    initInteractions();
    loadPortfolio();
  });
})();
