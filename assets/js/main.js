/* ============================================================
   JULIO BARBEARIA PREMIUM — main.js
   Renderização do site, navegação, agendamento, galeria,
   avaliações e integrações.
   ============================================================ */

/* ---------------- Utilitários globais ---------------- */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function toast(message, type) {
  const box = document.getElementById('toastContainer');
  if (!box) return;
  const t = document.createElement('div');
  t.className = 'toast' + (type === 'error' ? ' error' : '');
  t.innerHTML = `<svg><use href="#${type === 'error' ? 'i-close' : 'i-check'}"></use></svg><span>${escapeHtml(message)}</span>`;
  box.appendChild(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 400);
  }, 3600);
}

function openModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.hidden = false;
  document.body.classList.add('no-scroll');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.hidden = true;
  if (!document.querySelector('.modal:not([hidden])') && !document.getElementById('cartDrawer').classList.contains('open')) {
    document.body.classList.remove('no-scroll');
  }
}

/* ============================================================ */
const Site = (function () {
  'use strict';

  let state = null;
  let heroTimer = null;
  let galleryList = [];
  let galleryIndex = 0;
  let activeCategory = 'Todos';

  /* ================= INICIALIZAÇÃO ================= */
  async function init() {
    try {
      state = await AppDB.load();
    } catch (err) {
      console.error(err);
      document.body.insertAdjacentHTML('afterbegin',
        '<div style="background:#7a1d1d;color:#fff;padding:.7rem 1rem;font-size:.85rem;text-align:center;position:relative;z-index:9999">' +
        'Não foi possível abrir o armazenamento local do navegador. Libre o armazenamento e recarregue a página.</div>');
      state = AppDB.defaults();
    }

    applySettings();
    renderHero();
    renderServices();
    renderProducts();
    renderGallery();
    renderReviews();
    renderDifferentials();
    bindHeader();
    bindHero();
    bindSchedule();
    bindModals();
    bindLightbox();
    Cart.load();
    Cart.bind();
    Cart.onReady(Receipt.show);
    Receipt.bind();
    startReveal();
    updateFooterYear();
  }

  /* ================= CONFIGURAÇÕES ================= */
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function setHref(id, value) {
    const el = document.getElementById(id);
    if (el && value) el.href = value;
  }

  function applySettings() {
    const s = state.settings;
    const c = state.content;

    // Cabeçalho / marca
    setText('headerBrandName', s.shortName || 'JULIO BARBEARIA');
    const hl = document.getElementById('headerLogo');
    if (hl && s.logo) hl.src = s.logo;
    const fl = document.getElementById('footerLogo');
    if (fl && s.logo) fl.src = s.logo;
    document.title = `${s.companyName} | Barbearia em Botucatu - SP`;

    // Sobre
    setText('aboutTitle', c.aboutTitle);
    setText('aboutP1', c.aboutP1);
    setText('aboutP2', c.aboutP2);
    setText('aboutP3', c.aboutP3);
    const aboutImg = document.getElementById('aboutImage');
    if (aboutImg && c.aboutImage) aboutImg.src = c.aboutImage;

    // Títulos de seção
    setText('galleryTitle', c.galleryTitle);
    setText('reviewsTitle', c.reviewsTitle);
    setText('ctaTitle', c.ctaTitle);
    setText('ctaText', c.ctaText);
    setText('footerAbout', c.footerAbout);

    // Contato
    setText('contactBrandName', s.companyName.toUpperCase());
    setText('contactAddress', s.address);
    setText('contactPhone', s.phone);
    setText('contactWhatsapp', s.whatsapp);
    setText('contactHours', s.hours || 'Consulte pelo WhatsApp.');
    setText('footerAddress', s.address);
    setText('footerPhoneLink', s.phone);
    setText('footerWhatsappLink', s.whatsapp);
    setText('footerHours', s.hours || 'Consulte pelo WhatsApp.');
    setText('footerCopyright', s.companyName);

    const telHref = 'tel:' + WhatsApp.normalizeNumber(s.phone);
    setHref('contactPhoneLink', telHref);
    setHref('footerPhoneLink', telHref);

    const waLink = WhatsApp.link(s.whatsapp, 'Olá! Vim pelo site da ' + s.companyName + ' e gostaria de mais informações.');
    setHref('contactWhatsappLink', waLink);
    setHref('footerWhatsappLink', waLink);
    setHref('fabWhatsapp', waLink);
    setHref('headerWhatsapp', waLink);

    setHref('headerInstagram', s.instagram);
    setHref('contactInstagram', s.instagram);
    setHref('footerInstagram', s.instagram);
    setHref('contactFacebook', s.facebook);
    setHref('footerFacebook', s.facebook);
    setHref('howToGetBtn', s.mapsLink);
    setHref('googleReviewsBtn', s.mapsLink);

    const map = document.getElementById('mapFrame');
    if (map && s.mapsEmbed) map.src = s.mapsEmbed;

    // Avaliação do Google (apenas se informada pelo administrador)
    if (s.googleRating) {
      const box = document.getElementById('googleRating');
      box.hidden = false;
      setText('googleRatingValue', String(s.googleRating).replace('.', ','));
      const starsBox = document.getElementById('googleRatingStars');
      const full = Math.round(Number(s.googleRating) || 0);
      starsBox.innerHTML = Array.from({ length: 5 }, (_, i) =>
        `<svg style="opacity:${i < full ? 1 : .28}"><use href="#i-star"></use></svg>`).join('');
      setText('googleRatingCount', s.googleReviewCount ? `• ${s.googleReviewCount} avaliações no Google` : '');
    }
  }

  /* ================= BANNER / HERO ================= */
  function renderHero() {
    const wrap = document.getElementById('heroSlider');
    const banners = (state.banners || []).filter(b => b.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    const list = banners.length ? banners : [state.banners[0]].filter(Boolean);

    if (!list.length) { wrap.innerHTML = ''; return; }

    wrap.innerHTML = list.map((b, i) => {
      const title = escapeHtml(b.title || '').replace(/\n/g, '<br>');
      const img = b.image || state.settings.logoSocial;
      const fallback = !b.image;
      return `
      <article class="hero-slide" data-index="${i}"${i > 0 ? ' hidden' : ''}>
        <div class="hero-content">
          <span class="hero-eyebrow">BARBEARIA PREMIUM · BOTUCATU - SP</span>
          <p class="hero-brand">${escapeHtml(b.brand || state.content.heroBrand)}</p>
          <h1 class="hero-title">${title}</h1>
          <p class="hero-text">${escapeHtml(b.text || '')}</p>
          <div class="hero-actions">
            <a href="${escapeHtml(b.btn1Link || '#servicos')}" class="btn btn-outline" data-hero-btn>${escapeHtml(b.btn1Label || 'CONHEÇA NOSSOS SERVIÇOS')}</a>
            <button type="button" class="btn btn-gold" data-hero-schedule>${escapeHtml(b.btn2Label || 'AGENDE SEU HORÁRIO')}</button>
          </div>
          <div class="hero-meta">
            <div><strong>R. João Passos, 79</strong><span>Centro · Botucatu/SP</span></div>
            <div><strong>${escapeHtml(state.settings.phone)}</strong><span>Agendamento WhatsApp</span></div>
          </div>
        </div>
        <div class="hero-media">
          <div class="hero-media-inner">
            <img class="hero-img${fallback ? ' hero-img--logo' : ''}" src="${escapeHtml(img)}"
                 alt="${fallback ? 'Logo Julio Barbearia Premium' : 'Julio Barbearia Premium em Botucatu'}"
                 ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
            <span class="hero-frame"></span>
            <div class="hero-badge">
              <svg><use href="#i-crown"></use></svg>
              <div><strong>${escapeHtml(b.badgeTitle || 'PREMIUM')}</strong><span>${escapeHtml(b.badgeText || 'Botucatu - SP')}</span></div>
            </div>
          </div>
        </div>
      </article>`;
    }).join('');

    // Dots do slider
    let dots = document.getElementById('heroDots');
    if (dots) dots.remove();
    if (list.length > 1) {
      dots = document.createElement('div');
      dots.className = 'hero-dots';
      dots.id = 'heroDots';
      dots.innerHTML = list.map((_, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-dot="${i}" aria-label="Banner ${i + 1}"></button>`).join('');
      document.querySelector('.hero').appendChild(dots);
      dots.addEventListener('click', (e) => {
        const b = e.target.closest('[data-dot]');
        if (b) goToSlide(Number(b.dataset.dot), true);
      });
    }
  }

  function goToSlide(index, manual) {
    const slides = document.querySelectorAll('.hero-slide');
    if (!slides.length) return;
    const i = ((index % slides.length) + slides.length) % slides.length;
    slides.forEach((s, k) => { s.hidden = k !== i; });
    const dots = document.querySelectorAll('#heroDots button');
    dots.forEach((d, k) => d.classList.toggle('active', k === i));
    if (manual) restartHeroTimer();
  }

  function restartHeroTimer() {
    clearInterval(heroTimer);
    const total = document.querySelectorAll('.hero-slide').length;
    if (total < 2) return;
    let cur = 0;
    heroTimer = setInterval(() => {
      const visible = document.querySelector('.hero-slide:not([hidden])');
      cur = visible ? Number(visible.dataset.index) + 1 : 0;
      goToSlide(cur);
    }, 7000);
  }

  function bindHero() {
    const wrap = document.getElementById('heroSlider');
    wrap.addEventListener('click', (e) => {
      const sched = e.target.closest('[data-hero-schedule]');
      if (sched) { openSchedule(); return; }
      const btn = e.target.closest('[data-hero-btn]');
      if (btn) {
        const href = btn.getAttribute('href');
        if (href && href.startsWith('#')) {
          e.preventDefault();
          const target = document.querySelector(href);
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
    restartHeroTimer();
  }

  /* ================= SERVIÇOS ================= */
  function priceBlock(item) {
    const price = Number(item.price) || 0;
    const promo = Number(item.promoPrice) || 0;
    if (promo > 0 && promo < price) {
      return `<div><span class="price-old">${fmtMoney(price)}</span><span class="price">${fmtMoney(promo)}</span></div>`;
    }
    if (price > 0) return `<span class="price">${fmtMoney(price)}</span>`;
    return `<span class="price-consulte">Consulte o valor</span>`;
  }

  function durationBlock(item) {
    if (!item.duration) return '';
    return `<span class="duration"><svg><use href="#i-clock"></use></svg> ${escapeHtml(item.duration)}</span>`;
  }

  function renderServices() {
    const grid = document.getElementById('servicesGrid');
    const list = (state.services || []).filter(s => s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    grid.innerHTML = list.map(s => `
      <article class="card reveal">
        <div class="card-media">
          ${s.image
            ? `<img src="${escapeHtml(s.image)}" alt="${escapeHtml(s.name)}" loading="lazy">`
            : `<div class="card-icon"><svg><use href="#i-${escapeHtml(s.icon || 'scissors')}"></use></svg></div>`}
          ${s.category ? `<span class="card-tag">${escapeHtml(s.category)}</span>` : ''}
        </div>
        <div class="card-body">
          <h3>${escapeHtml(s.name)}</h3>
          <p class="card-desc">${escapeHtml(s.description || '')}</p>
          <div class="card-meta">
            ${priceBlock(s)}
            ${durationBlock(s)}
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-gold" data-schedule-service="${escapeHtml(s.name)}">
              <svg class="btn-ico"><use href="#i-whatsapp"></use></svg> AGENDAR PELO WHATSAPP
            </button>
          </div>
        </div>
      </article>`).join('');

    grid.querySelectorAll('[data-schedule-service]').forEach(btn => {
      btn.addEventListener('click', () => openSchedule(btn.dataset.scheduleService));
    });
    observeReveals(grid);
  }

  /* ================= PRODUTOS ================= */
  /* Resumo curto para o cartão da página principal */
  function excerpt(text, max) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    const cut = s.slice(0, max);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:!\-–—]+$/, '') + '…';
  }

  /* A seção Produtos da home exibe apenas os produtos marcados como
     "Destaque na página inicial" no painel (e que não estejam com
     "Mostrar na página principal" desmarcado). */
  function homeProducts() {
    return (state.products || []).filter(p =>
      p.active !== false && p.featured === true && p.showOnHome !== false);
  }

  function renderProductFilter() {
    const box = document.getElementById('productsFilter');
    const cats = ['Todos'];
    homeProducts().forEach(p => {
      const c = p.category || 'Outros';
      if (!cats.includes(c)) cats.push(c);
    });
    if (cats.length <= 1) { box.innerHTML = ''; return; }
    box.innerHTML = cats.map(c =>
      `<button type="button" class="chip${c === activeCategory ? ' active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
    box.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        activeCategory = chip.dataset.cat;
        renderProducts();
      });
    });
  }

  function renderProducts() {
    renderProductFilter();
    const grid = document.getElementById('productsGrid');
    const empty = document.getElementById('productsEmpty');
    let list = homeProducts();
    if (activeCategory !== 'Todos') list = list.filter(p => (p.category || 'Outros') === activeCategory);
    list = list.sort((a, b) => (b.order || 0) - (a.order || 0));

    if (!list.length) {
      grid.innerHTML = '';
      const hasActive = (state.products || []).some(p => p.active !== false);
      empty.querySelector('p').innerHTML = hasActive
        ? 'Nenhum produto em destaque no momento.<br><small>Marque os produtos como <strong>“Destaque na página inicial”</strong> no painel administrativo para exibi-los aqui.</small>'
        : 'Nenhum produto disponível no momento.<br><small>O catálogo está preparado para o cadastro pela administração.</small>';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    grid.innerHTML = list.map(p => {
      const price = Number(p.price) || 0;
      const promo = Number(p.promoPrice) || 0;
      const hasPromo = promo > 0 && promo < price;
      const stock = (p.stock === '' || p.stock === null || p.stock === undefined) ? null : Number(p.stock);
      let stockHtml = '';
      if (stock !== null) {
        if (stock <= 0) stockHtml = `<div class="stock out">Indisponível</div>`;
        else if (stock <= 5) stockHtml = `<div class="stock low">Últimas unidades: ${stock}</div>`;
        else stockHtml = `<div class="stock">Em estoque: ${stock}</div>`;
      }
      const unavailable = (stock !== null && stock <= 0) || p.available === false;

      const href = 'produto.html?id=' + encodeURIComponent(p.id);

      return `
      <article class="card reveal">
        <a class="card-media" href="${href}" aria-label="Ver detalhes de ${escapeHtml(p.name)}">
          ${p.image
            ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">`
            : `<div class="card-icon"><svg><use href="#i-sparkle"></use></svg></div>`}
          ${p.featured ? `<span class="card-tag">Destaque</span>` : (p.category ? `<span class="card-tag">${escapeHtml(p.category)}</span>` : '')}
        </a>
        <div class="card-body">
          <h3><a href="${href}">${escapeHtml(p.name)}</a></h3>
          <p class="card-desc">${escapeHtml(excerpt(p.description, 150))}</p>
          ${stockHtml}
          <div class="card-meta">
            <div>
              ${hasPromo ? `<span class="price-old">${fmtMoney(price)}</span>` : ''}
              <span class="price">${fmtMoney(hasPromo ? promo : price)}</span>
            </div>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-gold" data-add-cart="${escapeHtml(p.id)}" ${unavailable ? 'disabled' : ''}>
              <svg class="btn-ico"><use href="#i-cart"></use></svg> ${unavailable ? 'INDISPONÍVEL' : 'ADICIONAR AO CARRINHO'}
            </button>
            <a class="card-link" href="${href}">VER DETALHES <svg><use href="#i-right"></use></svg></a>
          </div>
        </div>
      </article>`;
    }).join('');

    grid.querySelectorAll('[data-add-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prod = (state.products || []).find(x => x.id === btn.dataset.addCart);
        if (prod) Cart.add(prod);
      });
    });
    observeReveals(grid);
  }

  /* ================= GALERIA ================= */
  function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    const empty = document.getElementById('galleryEmpty');
    galleryList = (state.gallery || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));

    if (!galleryList.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    grid.innerHTML = galleryList.map((g, i) => `
      <figure class="gallery-item reveal" data-index="${i}" tabindex="0" role="button" aria-label="Ampliar fotografia: ${escapeHtml(g.caption || 'Espaço')}">
        <img src="${escapeHtml(g.image)}" alt="${escapeHtml(g.caption || 'Julio Barbearia Premium')}" loading="lazy">
        ${g.demo ? '<span class="gallery-demo">Imagem demonstrativa</span>' : ''}
        <figcaption class="gallery-cap">${escapeHtml(g.caption || 'Julio Barbearia Premium')}</figcaption>
      </figure>`).join('');

    grid.querySelectorAll('.gallery-item').forEach(item => {
      item.addEventListener('click', () => openLightbox(Number(item.dataset.index)));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(Number(item.dataset.index)); }
      });
    });
    observeReveals(grid);
  }

  function openLightbox(index) {
    if (!galleryList.length) return;
    galleryIndex = index;
    updateLightbox();
    document.getElementById('lightbox').hidden = false;
    document.body.classList.add('no-scroll');
  }

  function updateLightbox() {
    const g = galleryList[galleryIndex];
    if (!g) return;
    document.getElementById('lightboxImg').src = g.image;
    document.getElementById('lightboxImg').alt = g.caption || '';
    document.getElementById('lightboxCaption').textContent = g.caption || '';
  }

  function bindLightbox() {
    const lb = document.getElementById('lightbox');
    document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    document.getElementById('lightboxPrev').addEventListener('click', (e) => {
      e.stopPropagation();
      galleryIndex = (galleryIndex - 1 + galleryList.length) % galleryList.length;
      updateLightbox();
    });
    document.getElementById('lightboxNext').addEventListener('click', (e) => {
      e.stopPropagation();
      galleryIndex = (galleryIndex + 1) % galleryList.length;
      updateLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') { galleryIndex = (galleryIndex - 1 + galleryList.length) % galleryList.length; updateLightbox(); }
      if (e.key === 'ArrowRight') { galleryIndex = (galleryIndex + 1) % galleryList.length; updateLightbox(); }
    });
  }

  function closeLightbox() {
    document.getElementById('lightbox').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  /* ================= AVALIAÇÕES ================= */
  function renderReviews() {
    const grid = document.getElementById('reviewsGrid');
    const empty = document.getElementById('reviewsEmpty');
    const list = (state.reviews || []).filter(r => r.visible !== false);

    if (!list.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    grid.innerHTML = list.map(r => {
      const initial = escapeHtml((r.name || '?').trim().charAt(0).toUpperCase());
      const stars = Math.max(1, Math.min(5, Number(r.rating) || 5));
      return `
      <article class="card review-card reveal">
        <div class="review-head">
          ${r.photo
            ? `<img class="review-avatar" src="${escapeHtml(r.photo)}" alt="Foto de ${escapeHtml(r.name)}" loading="lazy">`
            : `<span class="review-avatar" aria-hidden="true">${initial}</span>`}
          <div>
            <strong>${escapeHtml(r.name)}</strong>
            <span>${escapeHtml(r.dateLabel || r.date || '')}</span>
          </div>
        </div>
        <div class="review-stars" aria-label="${stars} de 5 estrelas">
          ${Array.from({ length: 5 }, (_, i) => `<svg style="opacity:${i < stars ? 1 : .25}"><use href="#i-star"></use></svg>`).join('')}
        </div>
        <p class="review-text">"${escapeHtml(r.comment)}"</p>
        <div class="review-source">Avaliação de cliente</div>
      </article>`;
    }).join('');
    observeReveals(grid);
  }

  /* ================= DIFERENCIAIS ================= */
  function renderDifferentials() {
    const grid = document.getElementById('diffGrid');
    const list = state.content.differentials || [];
    grid.innerHTML = list.map(d => `
      <div class="diff-item reveal">
        <div class="diff-icon"><svg><use href="#i-${escapeHtml(d.icon || 'sparkle')}"></use></svg></div>
        <h3>${escapeHtml(d.title)}</h3>
        <p>${escapeHtml(d.text)}</p>
      </div>`).join('');
    observeReveals(grid);
  }

  /* ================= AGENDAMENTO ================= */
  function openSchedule(preService) {
    const sel = document.getElementById('scheduleService');
    const services = (state.services || []).filter(s => s.active !== false);
    sel.innerHTML = '<option value="">Selecione...</option>' +
      services.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('');
    if (preService) sel.value = preService;

    const prof = document.getElementById('scheduleProfessional');
    const pros = (state.professionals || []).filter(p => p.active !== false);
    prof.innerHTML = '<option value="">Sem preferência</option>' +
      pros.map(p => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`).join('');

    const dateInput = document.querySelector('#scheduleForm [name="date"]');
    if (dateInput) {
      const today = new Date();
      dateInput.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    }
    openModal('scheduleModal');
  }

  function bindSchedule() {
    ['headerScheduleBtn', 'ctaScheduleBtn', 'contactScheduleBtn', 'footerScheduleBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', (e) => { e.preventDefault(); openSchedule(); });
    });

    const form = document.getElementById('scheduleForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Cart.validateForm(form)) return;
      const fd = new FormData(form);
      const data = {
        name: fd.get('name'),
        phone: fd.get('phone'),
        service: fd.get('service'),
        professional: fd.get('professional'),
        date: fd.get('date'),
        time: fd.get('time'),
        notes: fd.get('notes')
      };
      const msg = WhatsApp.scheduleMessage(data, state.settings);
      WhatsApp.open(state.settings.whatsapp, msg);
      closeModal('scheduleModal');
      form.reset();
      toast('Você será direcionado ao WhatsApp. O horário será confirmado após o retorno da barbearia.');
    });
  }

  /* ================= MODAIS ================= */
  function bindModals() {
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal.id);
        const closeBtn = e.target.closest('[data-close]');
        if (closeBtn) closeModal(modal.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal:not([hidden])').forEach(m => closeModal(m.id));
      }
    });
  }

  /* ================= HEADER / NAVEGAÇÃO ================= */
  function bindHeader() {
    const header = document.getElementById('siteHeader');
    const nav = document.getElementById('mainNav');
    const burger = document.getElementById('hamburgerBtn');

    const onScroll = () => {
      // Menu estático: o destaque não acompanha a rolagem,
      // ele só muda quando o usuário clica em um item.
      header.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('no-scroll', open);
    });

    nav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        nav.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        a.classList.add('active');
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('no-scroll');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('no-scroll');
      }
    });
  }

  /* ================= ANIMAÇÕES ================= */
  let revealObserver = null;
  function startReveal() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
      return;
    }
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          revealObserver.unobserve(en.target);
        }
      });
    }, { threshold: .12, rootMargin: '0px 0px -60px 0px' });
    observeReveals(document);
  }

  function observeReveals(scope) {
    if (!revealObserver) {
      (scope || document).querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
      return;
    }
    (scope || document).querySelectorAll('.reveal:not(.visible)').forEach(el => revealObserver.observe(el));
  }

  function updateFooterYear() {
    setText('footerYear', String(new Date().getFullYear()));
  }

  return { init, openSchedule };
})();

document.addEventListener('DOMContentLoaded', Site.init);
