import { renderMarkdown } from './markdown.js';
import { initNetworkCanvas } from './network.js';

const state = {
  profile: null,
  skills: null,
  parcours: null,
  worldskills: null,
  projects: [],
};

const VALID_TONES = new Set(['blue', 'green', 'amber', 'purple', 'red', 'teal', 'orange']);

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeTone(tone, fallback = 'blue') {
  return VALID_TONES.has(tone) ? tone : fallback;
}

/**
 * Resolves asset paths so "/images/foo.jpg" works both at domain root
 * and when served from a local sub-path or preview server.
 */
function resolveAsset(path) {
  const val = String(path || '').trim();
  if (!val) return '';
  if (/^(https?:|data:|mailto:|tel:)/i.test(val)) return val;
  if (val.startsWith('/')) return `.${val}`;
  if (val.startsWith('./')) return val;
  return `./${val}`;
}

function safeExternalUrl(url) {
  const val = String(url || '').trim();
  return /^https?:/i.test(val) ? val : '#';
}

function computeYearsSince(sinceStr) {
  const match = String(sinceStr || '').trim().match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (!match) return '';
  const startYear = Number(match[1]);
  const startMonth = Number(match[2]) - 1;
  const startDay = match[3] ? Number(match[3]) : 1;
  const now = new Date();
  let years = now.getFullYear() - startYear;
  const beforeAnniversary =
    now.getMonth() < startMonth ||
    (now.getMonth() === startMonth && now.getDate() < startDay);
  if (beforeAnniversary) years -= 1;
  return `${Math.max(0, years)}+ ans`;
}

/* ---------- Theme ---------- */
function initTheme() {
  const saved = localStorage.getItem('portfolio-theme');
  const theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
  document.documentElement.setAttribute('data-theme', theme);

  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('portfolio-theme', next);
    });
  }
}

/* ---------- Toast ---------- */
let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- Lightbox ---------- */
function openLightbox(src, caption = '') {
  const box = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-img');
  const cap = document.getElementById('lightbox-caption');
  if (!box || !img) return;
  img.src = src;
  img.alt = caption;
  cap.textContent = caption;
  box.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const box = document.getElementById('lightbox');
  if (!box || box.classList.contains('hidden')) return;
  box.classList.add('hidden');
  document.body.style.overflow = '';
}

function initLightbox() {
  const box = document.getElementById('lightbox');
  const closeBtn = document.getElementById('lightbox-close');
  if (!box) return;

  closeBtn?.addEventListener('click', closeLightbox);
  box.addEventListener('click', (e) => {
    if (e.target === box) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  document.body.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    e.preventDefault();
    openLightbox(trigger.getAttribute('data-lightbox'), trigger.getAttribute('data-caption') || '');
  });
}

/* ---------- Mobile Nav ---------- */
function initMobileNav() {
  const btn = document.getElementById('mobile-menu-btn');
  const nav = document.getElementById('main-nav');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ---------- Scroll Reveal ---------- */
let revealObserver = null;
function observeReveals() {
  const items = document.querySelectorAll('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('visible'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
  }
  items.forEach((el) => revealObserver.observe(el));
}

/* ---------- Renderers ---------- */
function renderChrome(profile) {
  document.title = `Portfolio de ${profile.name} — Automatisme & Mécatronique`;
  const brand = document.getElementById('brand-name');
  if (brand) brand.textContent = profile.name;

  const favicon = document.getElementById('favicon');
  if (favicon && profile.favicon) favicon.href = resolveAsset(profile.favicon);

  const cvHref = resolveAsset(profile.cv || '/images/CV.pdf');
  const navCv = document.getElementById('nav-cv-btn');
  const floatCv = document.getElementById('floating-cv');
  if (navCv) navCv.href = cvHref;
  if (floatCv) floatCv.href = cvHref;

  const footer = document.getElementById('footer-copy');
  if (footer) footer.textContent = `© ${new Date().getFullYear()} ${profile.name} — Tous droits réservés.`;
}

function renderHero(profile) {
  const el = document.getElementById('accueil');
  const highlights = Array.isArray(profile.highlights) ? profile.highlights : [];
  el.innerHTML = `
    <div class="container">
      <div class="hero-card reveal visible">
        <div class="hero-photo-wrap">
          <div class="hero-photo-ring">
            <img class="hero-photo" src="${escapeHtml(resolveAsset(profile.photo))}" alt="Photo de ${escapeHtml(profile.name)}">
          </div>
        </div>
        <div class="hero-content">
          ${profile.badge ? `<div class="hero-badge"><span class="hero-badge-dot" aria-hidden="true"></span>${escapeHtml(profile.badge)}</div>` : ''}
          <h1 class="hero-title">${escapeHtml(profile.headline)}</h1>
          <p class="hero-bio">${escapeHtml(profile.bio)}</p>
          ${profile.subbio ? `<p class="hero-subbio">${escapeHtml(profile.subbio)}</p>` : ''}
          <div class="hero-actions">
            <a href="#projets" class="btn btn-primary">Découvrir mes projets →</a>
            <a href="${escapeHtml(resolveAsset(profile.cv))}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">📄 Télécharger mon CV</a>
            <a href="#contact" class="btn btn-secondary">Me contacter</a>
          </div>
          ${highlights.length ? `
            <div class="hero-stats">
              ${highlights.map((h) => {
                const displayVal = h.since ? (computeYearsSince(h.since) || h.value) : h.value;
                return `
                <div class="stat-item">
                  <span class="stat-value">${escapeHtml(displayVal)}</span>
                  <span class="stat-label">${escapeHtml(h.label)}</span>
                </div>
              `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderSkills(skills) {
  const el = document.getElementById('competences');
  const categories = Array.isArray(skills.categories) ? skills.categories : [];
  el.innerHTML = `
    <div class="container">
      <div class="section-header reveal">
        <span class="section-kicker">01 · Expertise</span>
        <h2 class="section-title">🛠️ Mes Compétences Techniques</h2>
        <p class="section-subtitle">${escapeHtml(skills.intro || '')}</p>
      </div>
      <div class="skills-grid">
        ${categories.map((cat) => {
          const tone = safeTone(cat.color, 'blue');
          const items = Array.isArray(cat.items) ? cat.items : [];
          return `
            <article class="skill-card tone-${tone} reveal">
              <div class="skill-card-head">
                <span class="skill-emoji" aria-hidden="true">${escapeHtml(cat.emoji || '⚙️')}</span>
                <h3 class="skill-card-title">${escapeHtml(cat.title)}</h3>
              </div>
              <div class="chip-list">
                ${items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('')}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderParcours(parcours) {
  const el = document.getElementById('parcours');
  const comp = parcours.compagnons || {};
  const formations = Array.isArray(parcours.formations) ? parcours.formations : [];
  const experiences = Array.isArray(parcours.experiences) ? parcours.experiences : [];

  el.innerHTML = `
    <div class="container">
      <div class="section-header reveal">
        <span class="section-kicker">02 · Trajectoire</span>
        <h2 class="section-title">🧭 Mon parcours</h2>
        <p class="section-subtitle">${escapeHtml(parcours.intro || '')}</p>
      </div>

      ${comp.text ? `
        <div class="compagnons-card reveal">
          ${comp.logo ? `<img class="compagnons-logo" src="${escapeHtml(resolveAsset(comp.logo))}" alt="Logo Compagnons du Devoir" loading="lazy">` : ''}
          <div>
            <p class="compagnons-text">${escapeHtml(comp.text)}</p>
            ${comp.link ? `<a class="btn btn-amber btn-sm" href="${escapeHtml(safeExternalUrl(comp.link))}" target="_blank" rel="noopener noreferrer">🔗 ${escapeHtml(comp.linkLabel || 'En savoir plus')}</a>` : ''}
          </div>
        </div>
      ` : ''}

      <div class="timeline-tabs" role="tablist" aria-label="Filtrer le parcours">
        <button type="button" class="timeline-tab active" data-tab="formations" role="tab" aria-selected="true">🎓 Formation</button>
        <button type="button" class="timeline-tab" data-tab="experiences" role="tab" aria-selected="false">🏢 Expérience</button>
      </div>

      <div class="parcours-grid">
        <div class="timeline-column tone-blue reveal" data-panel="formations">
          <div class="timeline-col-head">
            <h3 class="timeline-col-title">🎓 Formation (École)</h3>
            <p class="timeline-col-sub">Mon apprentissage théorique et mes diplômes.</p>
          </div>
          <ul class="timeline-list">
            ${formations.map((f) => `
              <li class="timeline-item">
                <span class="timeline-period">${escapeHtml(f.period)}</span>
                <h4 class="timeline-role">${escapeHtml(f.title)}</h4>
                <div class="timeline-org">
                  ${f.logo ? `<img src="${escapeHtml(resolveAsset(f.logo))}" alt="Logo ${escapeHtml(f.school)}" loading="lazy">` : ''}
                  <span>${escapeHtml(f.school)}</span>
                </div>
                ${f.mention ? `<span class="timeline-mention">${escapeHtml(f.mention)}</span>` : ''}
                ${f.location ? `<div class="timeline-meta">${escapeHtml(f.location)}</div>` : ''}
              </li>
            `).join('')}
          </ul>
        </div>

        <div class="timeline-column tone-green reveal mobile-hidden" data-panel="experiences">
          <div class="timeline-col-head">
            <h3 class="timeline-col-title">🏢 Expérience (Entreprise)</h3>
            <p class="timeline-col-sub">Mes missions et compétences industrielles.</p>
          </div>
          <ul class="timeline-list">
            ${experiences.map((exp) => `
              <li class="timeline-item">
                <span class="timeline-period">${escapeHtml(exp.period)}</span>
                <h4 class="timeline-role">${escapeHtml(exp.role)}</h4>
                <div class="timeline-org">
                  ${exp.logo ? `<img src="${escapeHtml(resolveAsset(exp.logo))}" alt="Logo ${escapeHtml(exp.company)}" loading="lazy">` : ''}
                  <span>${escapeHtml(exp.company)}</span>
                </div>
                ${exp.location ? `<div class="timeline-meta">${escapeHtml(exp.location)}</div>` : ''}
                ${Array.isArray(exp.missions) && exp.missions.length ? `
                  <ul class="timeline-missions">
                    ${exp.missions.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
                  </ul>
                ` : ''}
              </li>
            `).join('')}
          </ul>
        </div>
      </div>

      ${parcours.mapEmbedUrl ? `
        <div class="map-card reveal">
          <h3>📍 ${escapeHtml(parcours.mapTitle || 'Mes lieux de formation et de travail')}</h3>
          <iframe class="map-frame" src="${escapeHtml(safeExternalUrl(parcours.mapEmbedUrl))}" title="Carte du parcours de ${escapeHtml(state.profile?.name || '')}" loading="lazy" allowfullscreen></iframe>
        </div>
      ` : ''}
    </div>
  `;

  // Wire mobile tabs
  const tabs = el.querySelectorAll('.timeline-tab');
  const panels = el.querySelectorAll('.timeline-column');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach((p) => {
        p.classList.toggle('mobile-hidden', p.getAttribute('data-panel') !== target);
      });
    });
  });
}

function renderProjects(projects) {
  const el = document.getElementById('projets');
  el.innerHTML = `
    <div class="container">
      <div class="section-header reveal">
        <span class="section-kicker">03 · Réalisations</span>
        <h2 class="section-title">🚀 Mes Projets</h2>
        <p class="section-subtitle">Cliquez sur un projet pour consulter la fiche technique, le matériel utilisé et les photos.</p>
      </div>
      <div class="projects-grid">
        ${projects.map((p) => {
          const tone = safeTone(p.accent, 'blue');
          const isDone = String(p.status || '').toLowerCase().includes('termin');
          const tags = Array.isArray(p.tags) ? p.tags : [];
          return `
            <a href="#projet/${encodeURIComponent(p.slug)}" class="project-card tone-${tone} reveal">
              <div class="project-cover">
                ${p.cover
                  ? `<img src="${escapeHtml(resolveAsset(p.cover))}" alt="${escapeHtml(p.title)}" loading="lazy">`
                  : `<span class="project-cover-emoji" aria-hidden="true">${escapeHtml(p.emoji || '⚙️')}</span>`
                }
                ${p.status ? `<span class="status-badge ${isDone ? 'status-done' : 'status-wip'}">${escapeHtml(p.status)}</span>` : ''}
              </div>
              <div class="project-body">
                <h3 class="project-title">${escapeHtml(p.emoji ? `${p.emoji} ` : '')}${escapeHtml(p.title)}</h3>
                <p class="project-summary">${escapeHtml(p.summary || '')}</p>
                ${tags.length ? `<div class="project-tags">${tags.slice(0, 4).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                <span class="project-cta">Voir le projet →</span>
              </div>
            </a>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderWorldSkills(ws) {
  const el = document.getElementById('worldskills');
  const achievements = Array.isArray(ws.achievements) ? ws.achievements : [];
  const links = Array.isArray(ws.links) ? ws.links : [];
  const lyon = ws.lyon2024 || {};
  const breakdown = Array.isArray(lyon.breakdown) ? lyon.breakdown : [];
  const photos = Array.isArray(lyon.photos) ? lyon.photos : [];
  const engagements = Array.isArray(ws.engagements) ? ws.engagements : [];

  el.innerHTML = `
    <div class="container">
      <div class="section-header reveal">
        <span class="section-kicker">04 · Compétition Internationale</span>
        <h2 class="section-title">🌍 L'Aventure WorldSkills</h2>
      </div>

      <div class="ws-hero reveal">
        ${ws.logo ? `<div class="ws-logo-wrap"><img class="ws-logo" src="${escapeHtml(resolveAsset(ws.logo))}" alt="Logo WorldSkills" loading="lazy"></div>` : ''}
        <p class="ws-intro">${escapeHtml(ws.intro || '')}</p>

        <div class="trophy-grid">
          ${achievements.map((a) => `
            <div class="trophy-card trophy-${escapeHtml(a.accent || 'blue')}">
              <div class="trophy-icon">
                ${a.image
                  ? `<img src="${escapeHtml(resolveAsset(a.image))}" alt="${escapeHtml(a.title)}" loading="lazy">`
                  : escapeHtml(a.icon || '🏆')
                }
              </div>
              <strong class="trophy-title">${escapeHtml(a.title)}</strong>
              <span class="trophy-sub">${escapeHtml(a.subtitle || '')}</span>
            </div>
          `).join('')}
        </div>

        ${links.length ? `
          <div class="ws-links">
            ${links.map((l) => `<a class="btn btn-secondary btn-sm" href="${escapeHtml(safeExternalUrl(l.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`).join('')}
          </div>
        ` : ''}
      </div>

      ${lyon.title ? `
        <div class="reveal">
          <h3 class="sub-heading">${escapeHtml(lyon.title)}</h3>
          <p class="section-subtitle">${escapeHtml(lyon.intro || '')}</p>
          <div class="breakdown-grid">
            ${breakdown.map((b) => `
              <div class="breakdown-card">
                <span class="breakdown-icon" aria-hidden="true">${escapeHtml(b.icon || '⏱️')}</span>
                <strong class="breakdown-value">${escapeHtml(b.value)}</strong>
                <span class="breakdown-label">${escapeHtml(b.label)}</span>
              </div>
            `).join('')}
          </div>
          ${lyon.photosIntro ? `<p class="section-subtitle">${escapeHtml(lyon.photosIntro)}</p>` : ''}
          ${photos.length ? `
            <div class="ws-photos">
              ${photos.map((ph) => {
                const src = resolveAsset(ph.image);
                return `
                  <button type="button" class="ws-photo-btn" data-lightbox="${escapeHtml(src)}" data-caption="${escapeHtml(ph.caption || ph.alt || '')}">
                    <img src="${escapeHtml(src)}" alt="${escapeHtml(ph.alt || '')}" loading="lazy">
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}
          ${lyon.flickrUrl ? `
            <a class="btn btn-primary btn-sm" href="${escapeHtml(safeExternalUrl(lyon.flickrUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(lyon.flickrLabel || 'Voir les photos')}</a>
          ` : ''}
        </div>
      ` : ''}

      ${engagements.length ? `
        <div class="reveal">
          <h3 class="sub-heading">${escapeHtml(ws.engagementsTitle || 'Mon engagement post-compétition')}</h3>
          <div class="engagements-grid">
            ${engagements.map((eng) => {
              const tone = safeTone(eng.color, 'purple');
              return `
                <article class="engagement-card tone-${tone}">
                  <h4>${escapeHtml(eng.icon ? `${eng.icon} ` : '')}${escapeHtml(eng.title)}</h4>
                  <p>${escapeHtml(eng.intro || '')}</p>
                  <ul>
                    ${(eng.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
                  </ul>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderContact(profile) {
  const el = document.getElementById('contact');
  el.innerHTML = `
    <div class="container">
      <div class="section-header reveal">
        <span class="section-kicker">05 · Contact</span>
        <h2 class="section-title">📬 Me contacter</h2>
        <p class="section-subtitle">${escapeHtml(profile.contactIntro || '')}</p>
      </div>
      <div class="contact-grid">
        <a href="mailto:${escapeHtml(profile.email)}" class="contact-card reveal">
          <div class="contact-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          </div>
          <h3>Par Email</h3>
          <p>${escapeHtml(profile.email)}</p>
        </a>

        <button type="button" id="copy-email-btn" class="contact-card reveal">
          <div class="contact-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
          </div>
          <h3>Copier l'adresse</h3>
          <p>Copier l'email en un clic</p>
        </button>

        ${profile.linkedin ? `
          <a href="${escapeHtml(safeExternalUrl(profile.linkedin))}" target="_blank" rel="noopener noreferrer" class="contact-card reveal">
            <div class="contact-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
            </div>
            <h3>LinkedIn</h3>
            <p>Découvrir mon profil professionnel</p>
          </a>
        ` : ''}
      </div>
    </div>
  `;

  document.getElementById('copy-email-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      showToast('Adresse email copiée !');
    } catch {
      showToast(profile.email);
    }
  });
}

function renderProjectDetail(project) {
  const view = document.getElementById('project-view');
  const home = document.getElementById('home-view');
  home.classList.add('hidden');
  view.classList.remove('hidden');

  const isDone = String(project.status || '').toLowerCase().includes('termin');
  const tags = Array.isArray(project.tags) ? project.tags : [];
  const timeline = Array.isArray(project.timeline) ? project.timeline : [];
  const hardware = Array.isArray(project.hardware) ? project.hardware : [];
  const gallery = Array.isArray(project.gallery) ? project.gallery : [];

  view.innerHTML = `
    <div class="container">
      <a href="#projets" class="back-link">← Retour aux projets</a>

      <div class="project-detail-hero">
        <div class="project-detail-top">
          ${project.status ? `<span class="status-badge ${isDone ? 'status-done' : 'status-wip'}" style="position:static;">${escapeHtml(project.status)}</span>` : ''}
          ${project.duration ? `<span class="timeline-period" style="margin:0;">⏱️ ${escapeHtml(project.duration)}</span>` : ''}
        </div>
        <h1 class="project-detail-title">${escapeHtml(project.emoji ? `${project.emoji} ` : '')}${escapeHtml(project.title)}</h1>
        ${tags.length ? `<div class="project-tags">${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        ${project.objective ? `<div class="project-objective"><strong>🎯 Objectif du projet :</strong> ${escapeHtml(project.objective)}</div>` : ''}
      </div>

      ${(timeline.length || hardware.length) ? `
        <div class="project-meta-grid">
          ${timeline.length ? `
            <div class="meta-card">
              <h3>⏱️ Déroulement${project.duration ? ` (${escapeHtml(project.duration)})` : ''}</h3>
              <ul>${timeline.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
            </div>
          ` : ''}
          ${hardware.length ? `
            <div class="meta-card">
              <h3>🛠️ Matériel utilisé</h3>
              <ul>${hardware.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <article class="project-markdown">
        ${renderMarkdown(project.body || '', resolveAsset)}
      </article>

      ${gallery.length ? `
        <section>
          <h2 class="sub-heading">📸 Galerie photos</h2>
          <div class="gallery-grid">
            ${gallery.map((item) => {
              const src = resolveAsset(item.image);
              const caption = item.caption || '';
              return `
                <figure class="gallery-item" data-lightbox="${escapeHtml(src)}" data-caption="${escapeHtml(caption)}">
                  <img src="${escapeHtml(src)}" alt="${escapeHtml(caption || project.title)}" loading="lazy">
                  ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}
                </figure>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}
    </div>
  `;

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function handleRoute() {
  const hash = window.location.hash || '';
  const home = document.getElementById('home-view');
  const projectView = document.getElementById('project-view');

  if (hash.startsWith('#projet/')) {
    const slug = decodeURIComponent(hash.slice('#projet/'.length));
    const found = state.projects.find((p) => p.slug === slug);
    if (found) {
      renderProjectDetail(found);
      return;
    }
  }

  projectView.classList.add('hidden');
  home.classList.remove('hidden');

  if (hash && hash !== '#accueil') {
    const target = document.getElementById(hash.slice(1));
    if (target) {
      requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth' }));
    }
  }
}

/* ---------- Bootstrap ---------- */
async function loadJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${path}`);
  return res.json();
}

async function init() {
  initTheme();
  initMobileNav();
  initLightbox();
  initNetworkCanvas();

  try {
    const [profile, skills, parcours, worldskills, projects] = await Promise.all([
      loadJson('./content/profile.json'),
      loadJson('./content/skills.json'),
      loadJson('./content/parcours.json'),
      loadJson('./content/worldskills.json'),
      loadJson('./content/projects-index.json'),
    ]);

    state.profile = profile;
    state.skills = skills;
    state.parcours = parcours;
    state.worldskills = worldskills;
    state.projects = Array.isArray(projects) ? projects : [];

    renderChrome(profile);
    renderHero(profile);
    renderSkills(skills);
    renderParcours(parcours);
    renderProjects(state.projects);
    renderWorldSkills(worldskills);
    renderContact(profile);

    observeReveals();
    handleRoute();
    window.addEventListener('hashchange', handleRoute);
  } catch (err) {
    console.error('Failed to load portfolio content:', err);
    document.getElementById('home-view')?.classList.add('hidden');
    document.getElementById('error-view')?.classList.remove('hidden');
  }
}

init();
