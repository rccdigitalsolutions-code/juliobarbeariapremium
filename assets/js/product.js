/* ============================================================
   JULIO BARBEARIA PREMIUM — product.js
   Página do produto: descrição completa, compra e relacionados.
   ============================================================ */

/* ---------------- Utilitários globais (espelho do main.js) ---------------- */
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
  const drawer = document.getElementById('cartDrawer');
  if (!document.querySelector('.modal:not([hidden])') &&
      !(drawer && drawer.classList.contains('open'))) {
    document.body.classList.remove('no-scroll');
  }
}

/* ============================================================ */
const ProductPage = (function () {
  'use strict';

  let state = null;
  let product = null;

  /* ---------------- Helpers ---------------- */
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function setHref(id, value) {
    const el = document.getElementById(id);
    if (el && value) el.setAttribute('href', value);
  }

  function fmtMoney(value) {
    const n = Number(value) || 0;
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function effectivePrice(p) {
    const promo = Number(p.promoPrice);
    const price = Number(p.price);
    if (promo > 0 && promo < price) return promo;
    return price;
  }

  /* ---------------- Configurações ---------------- */
  function applySettings() {
    const s = state.settings;
    const c = state.content;

    setText('headerBrandName', s.shortName || 'JULIO BARBEARIA');
    const hl = document.getElementById('headerLogo');
    if (hl && s.logo) hl.src = s.logo;
    const fl = document.getElementById('footerLogo');
    if (fl && s.logo) fl.src = s.logo;
    setText('footerAbout', c.footerAbout);
    setText('footerAddress', s.address);
    setText('footerPhoneLink', s.phone);
    setText('footerWhatsappLink', s.whatsapp);
    setText('footerHours', s.hours || 'Consulte pelo WhatsApp.');
    setText('footerCopyright', s.companyName);
    setText('footerYear', String(new Date().getFullYear()));

    setHref('footerPhoneLink', 'tel:' + WhatsApp.normalizeNumber(s.phone));

    const waLink = WhatsApp.link(s.whatsapp, 'Olá! Vim pelo site da ' + s.companyName + ' e gostaria de mais informações.');
    setHref('footerWhatsappLink', waLink);
    setHref('fabWhatsapp', waLink);
    setHref('headerWhatsapp', waLink);
    setHref('headerInstagram', s.instagram);
    setHref('footerInstagram', s.instagram);
    setHref('footerFacebook', s.facebook);
  }

  /* ---------------- Página do produto ---------------- */
  function paragraphs(text) {
    return String(text || '')
      .split(/\n{2,}|\n/)
      .map(l => l.trim())
      .filter(Boolean)
      .map(l => `<p>${escapeHtml(l)}</p>`)
      .join('');
  }

  function renderProduct() {
    const params = new URLSearchParams(location.search);
    const id = params.get('id') || '';
    product = (state.products || []).find(p => p.id === id && p.active !== false) || null;

    const detail = document.getElementById('productDetail');
    const notFound = document.getElementById('productNotFound');

    if (!product) {
      detail.innerHTML = '';
      notFound.hidden = false;
      setText('crumbProduct', 'Produto não encontrado');
      document.title = `Produto não encontrado | ${state.settings.companyName}`;
      return;
    }
    notFound.hidden = true;

    const p = product;
    const price = Number(p.price) || 0;
    const promo = Number(p.promoPrice) || 0;
    const hasPromo = promo > 0 && promo < price;
    const stock = (p.stock === '' || p.stock === null || p.stock === undefined) ? null : Number(p.stock);
    const unavailable = (stock !== null && stock <= 0) || p.available === false;

    let stockHtml = '';
    if (stock !== null) {
      if (stock <= 0) stockHtml = `<div class="stock out">Indisponível</div>`;
      else if (stock <= 5) stockHtml = `<div class="stock low">Últimas unidades: ${stock}</div>`;
      else stockHtml = `<div class="stock">Em estoque: ${stock}</div>`;
    }

    const shortDesc = String(p.description || '').trim();
    const longDesc = String(p.longDescription || '').trim();

    detail.innerHTML = `
      <div class="pd-media">
        <div class="pd-frame">
          ${p.image
            ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">`
            : `<div class="pd-noimg"><svg><use href="#i-sparkle"></use></svg></div>`}
          ${p.featured ? '<span class="card-tag">Destaque</span>' : (p.category ? `<span class="card-tag">${escapeHtml(p.category)}</span>` : '')}
        </div>
      </div>
      <div class="pd-info">
        ${p.category ? `<span class="eyebrow">${escapeHtml(p.category.toUpperCase())}</span>` : '<span class="eyebrow">PRODUTO</span>'}
        <h1 id="pdName">${escapeHtml(p.name)}</h1>
        <div class="gold-divider" aria-hidden="true"><span></span></div>
        <div class="pd-price">
          ${hasPromo ? `<span class="price-old">${fmtMoney(price)}</span>` : ''}
          <span class="price">${fmtMoney(hasPromo ? promo : price)}</span>
        </div>
        ${stockHtml}
        ${shortDesc ? `<p class="pd-desc">${escapeHtml(shortDesc)}</p>` : ''}
        ${longDesc ? `<div class="pd-long">${paragraphs(longDesc)}</div>` : ''}
        <div class="pd-actions">
          <button type="button" class="btn btn-gold btn-lg" id="pdAddCart" ${unavailable ? 'disabled' : ''}>
            <svg class="btn-ico"><use href="#i-cart"></use></svg> ${unavailable ? 'INDISPONÍVEL' : 'ADICIONAR AO CARRINHO'}
          </button>
          <a class="btn btn-outline btn-lg" id="pdWhatsapp" href="#" target="_blank" rel="noopener">
            <svg class="btn-ico"><use href="#i-whatsapp"></use></svg> COMPRAR PELO WHATSAPP
          </a>
        </div>
        <ul class="pd-perks">
          <li><svg><use href="#i-check"></use></svg> Retirada no estabelecimento</li>
          <li><svg><use href="#i-check"></use></svg> Delivery com taxa a combinar com a empresa</li>
          <li><svg><use href="#i-check"></use></svg> PIX, dinheiro e cartões</li>
          <li><svg><use href="#i-map"></use></svg> ${escapeHtml(state.settings.address)}</li>
        </ul>
        <a class="pd-back" href="index.html#produtos"><svg><use href="#i-back"></use></svg> VOLTAR AO CATÁLOGO</a>
      </div>`;

    // Título / SEO
    document.title = `${p.name} | ${state.settings.companyName}`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content',
        (shortDesc || longDesc || p.name).slice(0, 160) +
        ` Compre na ${state.settings.companyName} em Botucatu/SP. ${state.settings.address}.`);
    }
    setText('crumbProduct', p.name);

    // Compra
    const addBtn = document.getElementById('pdAddCart');
    if (addBtn && !unavailable) {
      addBtn.addEventListener('click', () => Cart.add(p));
    }

    const wa = document.getElementById('pdWhatsapp');
    if (wa) {
      const unitLabel = fmtMoney(effectivePrice(p));
      const msg = `Olá! Tenho interesse no produto:\n\n*${p.name}*\nValor: ${unitLabel}` +
        (unavailable ? '\n\n(Verifique a disponibilidade, por favor.)' : '') +
        '\n\nPodemos combinar a retirada ou a entrega?';
      wa.setAttribute('href', WhatsApp.link(state.settings.whatsapp, msg));
    }
  }

  /* ---------------- Relacionados ---------------- */
  function renderRelated() {
    const box = document.getElementById('relatedGrid');
    const section = document.getElementById('relacionados');
    if (!box || !section) return;

    const others = (state.products || [])
      .filter(p => p.active !== false && p.id !== (product && product.id))
      .sort((a, b) => {
        const sa = product && (a.category || '') === (product.category || '') ? 1 : 0;
        const sb = product && (b.category || '') === (product.category || '') ? 1 : 0;
        return (sb - sa) || ((b.featured ? 1 : 0) - (a.featured ? 1 : 0));
      })
      .slice(0, 4);

    if (!others.length || !product) {
      section.hidden = true;
      return;
    }
    section.hidden = false;

    box.innerHTML = others.map(p => {
      const href = 'produto.html?id=' + encodeURIComponent(p.id);
      const price = Number(p.price) || 0;
      const promo = Number(p.promoPrice) || 0;
      const hasPromo = promo > 0 && promo < price;
      const stock = (p.stock === '' || p.stock === null || p.stock === undefined) ? null : Number(p.stock);
      const unavailable = (stock !== null && stock <= 0) || p.available === false;

      return `
      <article class="card">
        <a class="card-media" href="${href}" aria-label="Ver detalhes de ${escapeHtml(p.name)}">
          ${p.image
            ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">`
            : `<div class="card-icon"><svg><use href="#i-sparkle"></use></svg></div>`}
          ${p.featured ? '<span class="card-tag">Destaque</span>' : (p.category ? `<span class="card-tag">${escapeHtml(p.category)}</span>` : '')}
        </a>
        <div class="card-body">
          <h3><a href="${href}">${escapeHtml(p.name)}</a></h3>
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

    box.querySelectorAll('[data-add-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prod = (state.products || []).find(x => x.id === btn.dataset.addCart);
        if (prod) Cart.add(prod);
      });
    });
  }

  /* ---------------- Header / modais / animações ---------------- */
  function bindHeader() {
    const header = document.getElementById('siteHeader');
    const nav = document.getElementById('mainNav');
    const burger = document.getElementById('hamburgerBtn');
    if (!header || !nav || !burger) return;

    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('no-scroll', open);
    });

    nav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('no-scroll');
      });
    });
  }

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

  function startReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: .12 });
    els.forEach(el => io.observe(el));
    // Garantia: conteúdo nunca fica invisível
    setTimeout(() => els.forEach(el => el.classList.add('visible')), 1500);
  }

  /* ---------------- Inicialização ---------------- */
  async function init() {
    try {
      state = await AppDB.load();
    } catch (err) {
      console.error(err);
      document.body.insertAdjacentHTML('afterbegin',
        '<div style="background:#7a1d1d;color:#fff;padding:.7rem 1rem;font-size:.85rem;text-align:center;position:relative;z-index:9999">' +
        'Não foi possível carregar os dados do produto. Verifique sua conexão e recarregue a página.</div>');
      return;
    }

    applySettings();
    renderProduct();
    renderRelated();

    Cart.load();
    Cart.bind();
    Cart.onReady(Receipt.show);
    Receipt.bind();

    bindHeader();
    bindModals();
    startReveal();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', ProductPage.init);
