/* ============================================================
   JULIO BARBEARIA PREMIUM — admin.js
   Painel administrativo: login, dashboard, banners, imagens,
   serviços, produtos, galeria, avaliações, configurações e
   integração com o sistema de backup.
   ============================================================ */

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtMoney(v) {
  const n = Number(v) || 0;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function toast(message, type) {
  const box = document.getElementById('toastContainer');
  if (!box) return;
  const t = document.createElement('div');
  t.className = 'toast' + (type === 'error' ? ' error' : '');
  t.innerHTML = `<svg><use href="#${type === 'error' ? 'i-close' : 'i-check'}"></use></svg><span>${escapeHtml(message)}</span>`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, 3800);
}

function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.hidden = false; document.body.style.overflow = 'hidden'; }
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.hidden = true;
  if (id === 'confirmModal') settleConfirm(false);
  if (!document.querySelector('.modal:not([hidden])')) document.body.style.overflow = '';
}

let confirmResolve = null;

function settleConfirm(value) {
  if (!confirmResolve) return;
  const resolve = confirmResolve;
  confirmResolve = null;
  resolve(value);
}

function confirmAction(title, text) {
  return new Promise(resolve => {
    settleConfirm(false); // garante que apenas uma confirmação fique pendente
    confirmResolve = resolve;
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmText').textContent = text;
    openModal('confirmModal');
  });
}

/* ============================================================ */
const Admin = (function () {
  'use strict';

  let state = null;
  const pickerMap = new Map();

  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

  /* ================= UTIL ================= */
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  async function save() {
    try {
      await AppDB.save();
      return true;
    } catch (err) {
      console.error(err);
      toast('Erro ao salvar. O armazenamento do navegador pode estar cheio.', 'error');
      return false;
    }
  }

  function imageCount() {
    let n = 0;
    const s = state;
    if (s.settings.logo) n++;
    if (s.content.aboutImage && !String(s.content.aboutImage).startsWith('assets/')) n++;
    s.banners.forEach(b => b.image && n++);
    s.services.forEach(i => i.image && n++);
    s.products.forEach(i => i.image && n++);
    n += s.gallery.filter(g => g.image).length;
    n += s.media.length;
    s.reviews.forEach(r => r.photo && n++);
    return n;
  }

  /* ================= LOGIN ================= */
  function checkSession() {
    try {
      const raw = localStorage.getItem(AppDB.LS_SESSION);
      if (!raw) return false;
      const s = JSON.parse(raw);
      return !!(s && s.user && s.at && (Date.now() - s.at < 1000 * 60 * 60 * 12));
    } catch (e) { return false; }
  }

  function startSession(user) {
    localStorage.setItem(AppDB.LS_SESSION, JSON.stringify({ user, at: Date.now() }));
  }

  function endSession() {
    localStorage.removeItem(AppDB.LS_SESSION);
    location.reload();
  }

  function showShell(show) {
    document.getElementById('loginScreen').style.display = show ? 'none' : 'grid';
    document.getElementById('adminShell').hidden = !show;
  }

  /* ================= PICKER DE IMAGENS ================= */
  const pickerTpl = `
    <div class="picker-tabs">
      <button type="button" class="picker-tab active" data-tab="upload">Upload</button>
      <button type="button" class="picker-tab" data-tab="url">URL da imagem</button>
      <button type="button" class="picker-tab" data-tab="library">Biblioteca</button>
    </div>
    <div class="picker-pane active" data-pane="upload">
      <label class="file-label">
        <input type="file" accept="image/*" data-file>
        <svg><use href="#i-upload"></use></svg> Selecionar imagem do computador
      </label>
    </div>
    <div class="picker-pane" data-pane="url">
      <div class="field"><input type="url" data-url placeholder="https://exemplo.com/imagem.jpg"></div>
      <button type="button" class="btn btn-outline btn-sm" data-url-apply style="margin-top:.6rem">Usar esta URL</button>
    </div>
    <div class="picker-pane" data-pane="library">
      <div class="media-grid" data-library></div>
    </div>
    <div class="preview-box">
      <div class="preview-empty" data-empty><svg><use href="#i-image"></use></svg></div>
      <img data-preview alt="Pré-visualização" hidden>
      <button type="button" class="btn btn-ghost btn-sm" data-clear>Remover imagem</button>
    </div>
    <input type="hidden" data-value>`;

  function processImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('Selecione um arquivo de imagem.'));
      if (file.size > 12 * 1024 * 1024) return reject(new Error('Imagem muito grande (máx. 12 MB).'));

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
      reader.onload = () => {
        const dataUrl = reader.result;
        // PNG/WEBP pequenos são preservados (mantêm transparência)
        if ((file.type === 'image/png' || file.type === 'image/webp') && file.size < 900 * 1024) {
          return resolve(dataUrl);
        }
        const img = new Image();
        img.onload = () => {
          const MAX = 1600;
          let { width, height } = img;
          if (width > MAX || height > MAX) {
            const ratio = Math.min(MAX / width, MAX / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          try {
            const c = document.createElement('canvas');
            c.width = width; c.height = height;
            const ctx = c.getContext('2d');
            if (file.type === 'image/png') {
              ctx.drawImage(img, 0, 0, width, height);
              resolve(c.toDataURL('image/png'));
            } else {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
              resolve(c.toDataURL('image/jpeg', 0.85));
            }
          } catch (e) {
            resolve(dataUrl);
          }
        };
        img.onerror = () => reject(new Error('Não foi possível carregar a imagem.'));
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function initPicker(root) {
    if (pickerMap.has(root)) return pickerMap.get(root);
    root.innerHTML = pickerTpl;

    const ref = {
      root,
      value: '',
      file: root.querySelector('[data-file]'),
      url: root.querySelector('[data-url]'),
      library: root.querySelector('[data-library]'),
      preview: root.querySelector('[data-preview]'),
      empty: root.querySelector('[data-empty]'),
      hidden: root.querySelector('[data-value]')
    };

    // Abas
    root.querySelectorAll('.picker-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        root.querySelectorAll('.picker-tab').forEach(t => t.classList.toggle('active', t === tab));
        root.querySelectorAll('.picker-pane').forEach(p => {
          p.classList.toggle('active', p.dataset.pane === tab.dataset.tab);
        });
        if (tab.dataset.tab === 'library') renderLibrary(ref);
      });
    });

    // Upload
    ref.file.addEventListener('change', async () => {
      const f = ref.file.files[0];
      if (!f) return;
      try {
        const dataUrl = await processImageFile(f);
        setValue(ref, dataUrl);
        toast('Imagem carregada. Clique em salvar para aplicar.');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        ref.file.value = '';
      }
    });

    // URL
    root.querySelector('[data-url-apply]').addEventListener('click', () => {
      const v = ref.url.value.trim();
      if (!/^https?:\/\//i.test(v) && !v.startsWith('assets/')) {
        return toast('Informe uma URL válida (começando com http:// ou https://).', 'error');
      }
      setValue(ref, v);
      toast('URL aplicada. Clique em salvar para confirmar.');
    });

    // Biblioteca
    ref.library.addEventListener('click', (e) => {
      const card = e.target.closest('[data-media-img]');
      if (!card) return;
      setValue(ref, card.dataset.mediaImg);
      toast('Imagem selecionada da biblioteca.');
    });

    // Limpar
    root.querySelector('[data-clear]').addEventListener('click', () => {
      setValue(ref, '');
      ref.url.value = '';
    });

    pickerMap.set(root, ref);
    return ref;
  }

  function setValue(ref, value) {
    ref.value = value || '';
    ref.hidden.value = ref.value;
    if (ref.value) {
      ref.preview.src = ref.value;
      ref.preview.hidden = false;
      ref.empty.classList.add('hidden');
    } else {
      ref.preview.removeAttribute('src');
      ref.preview.hidden = true;
      ref.empty.classList.remove('hidden');
    }
  }

  function setPicker(key, value) {
    const root = document.querySelector(`[data-picker="${key}"]`);
    if (!root) return;
    const ref = initPicker(root);
    setValue(ref, value || '');
  }

  function getPicker(key) {
    const root = document.querySelector(`[data-picker="${key}"]`);
    if (!root) return '';
    const ref = initPicker(root);
    return ref.value;
  }

  function renderLibrary(ref) {
    const list = state.media || [];
    if (!list.length) {
      ref.library.innerHTML = '<p class="muted" style="grid-column:1/-1">Nenhuma imagem na biblioteca. Envie imagens na área “Imagens”.</p>';
      return;
    }
    ref.library.innerHTML = list.map(m => `
      <div class="media-card" data-media-img="${escapeHtml(m.data)}" style="cursor:pointer">
        <div class="mc-img"><img src="${escapeHtml(m.data)}" alt="${escapeHtml(m.caption || '')}" loading="lazy"></div>
        <div class="mc-body"><strong>${escapeHtml(m.caption || 'Sem legenda')}</strong></div>
      </div>`).join('');
  }

  function initAllPickers() {
    document.querySelectorAll('[data-picker]').forEach(initPicker);
  }

  /* ================= NAVEGAÇÃO ================= */
  const titles = {
    dashboard: 'Dashboard', orders: 'Pedidos', banners: 'Banners', images: 'Imagens',
    services: 'Serviços', products: 'Produtos', gallery: 'Galeria', reviews: 'Avaliações',
    settings: 'Configurações', backup: 'Backup e Restauração'
  };

  function navigate(view) {
    document.querySelectorAll('.view').forEach(v => { v.hidden = v.dataset.view !== view; });
    document.querySelectorAll('.side-link[data-view]').forEach(b => {
      b.classList.toggle('active', b.dataset.view === view);
    });
    document.getElementById('viewTitle').textContent = titles[view] || view;
    document.getElementById('crumb').textContent = 'Julio Barbearia Premium · Admin';
    document.getElementById('sidebar').classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderView(view);
  }

  function renderView(view) {
    switch (view) {
      case 'dashboard': renderDashboard(); break;
      case 'orders': renderOrders(); break;
      case 'banners': renderBanners(); break;
      case 'images': renderMedia(); break;
      case 'services': renderServices(); break;
      case 'products': renderProducts(); break;
      case 'gallery': renderGallery(); break;
      case 'reviews': renderReviews(); break;
      case 'settings': renderSettings(); break;
      case 'backup': break;
    }
  }

  /* ================= DASHBOARD ================= */
  function renderDashboard() {
    const stats = [
      { label: 'Produtos', value: state.products.length, hint: 'cadastrados no catálogo', view: 'products' },
      { label: 'Serviços', value: state.services.length, hint: 'serviços ativos e inativos', view: 'services' },
      { label: 'Imagens', value: imageCount(), hint: 'biblioteca, galeria e itens', view: 'images' },
      { label: 'Avaliações', value: state.reviews.length, hint: 'avaliações cadastradas', view: 'reviews' },
      { label: 'Banners', value: state.banners.length, hint: 'banners da página inicial', view: 'banners' },
      { label: 'Fotos da galeria', value: state.gallery.length, hint: 'espaco da barbearia', view: 'gallery' }
    ];

    document.getElementById('statsBox').innerHTML = stats.map(s => `
      <div class="stat">
        <div class="label">${escapeHtml(s.label)}</div>
        <div class="value">${s.value}</div>
        <div class="hint">${escapeHtml(s.hint)}</div>
      </div>`).join('');

    const shortcuts = [
      ['banners', 'sparkle', 'Gerenciar banners'],
      ['images', 'image', 'Biblioteca de imagens'],
      ['services', 'scissors', 'Gerenciar serviços'],
      ['products', 'cart', 'Gerenciar produtos'],
      ['gallery', 'star', 'Fotos do espaço'],
      ['reviews', 'star', 'Avaliações'],
      ['settings', 'user', 'Configurações gerais'],
      ['backup', 'lock', 'Backup e restauração']
    ];
    document.getElementById('shortcutsBox').innerHTML = shortcuts.map(s => `
      <button class="shortcut" data-goto="${s[0]}"><svg><use href="#i-${s[1]}"></use></svg> ${escapeHtml(s[2])}</button>`).join('');

    AppDB.getOrders().then(list => {
      const box = document.getElementById('dashboardOrders');
      if (!list.length) {
        box.innerHTML = '<div class="empty"><svg><use href="#i-cart"></use></svg><br>Nenhum pedido registrado até o momento.</div>';
        return;
      }
      box.innerHTML = list.slice(0, 5).map(orderCard).join('');
      bindOrderCards(box);
    });
  }

  /* ================= PEDIDOS ================= */
  function orderCard(o) {
    const items = (o.items || []).map(i => `${i.qty}x ${escapeHtml(i.name)}`).join(' · ');
    return `
      <div class="order-card" data-order="${escapeHtml(o.id)}">
        <div class="oc-head">
          <strong>${escapeHtml(o.number)}</strong>
          <span class="badge ${o.deliveryType === 'delivery' ? '' : 'on'}">${o.deliveryType === 'delivery' ? 'Delivery' : 'Retirada'}</span>
        </div>
        <div class="oc-meta">${escapeHtml(o.customerName)} · ${escapeHtml(o.customerPhone)} · ${escapeHtml(o.dateLabel)} · <strong>${escapeHtml(o.payment)}</strong></div>
        <div class="oc-items">${items}</div>
        <div class="oc-meta">Total dos produtos: <strong class="num">${escapeHtml(o.totalLabel)}</strong>${o.deliveryType === 'delivery' ? ' · Taxa de entrega: a combinar com a empresa' : ''}</div>
        <div class="oc-foot">
          <span class="muted">${escapeHtml((o.notes || '').slice(0, 90))}</span>
          <span class="row-actions">
            <button class="btn btn-outline btn-sm" data-order-wa>Reenviar no WhatsApp</button>
            <button class="btn btn-danger btn-sm" data-order-del>Excluir</button>
          </span>
        </div>
      </div>`;
  }

  function bindOrderCards(container) {
    container.querySelectorAll('[data-order]').forEach(card => {
      const id = card.dataset.order;
      const wa = card.querySelector('[data-order-wa]');
      const del = card.querySelector('[data-order-del]');
      if (wa) wa.addEventListener('click', async () => {
        const list = await AppDB.getOrders();
        const o = list.find(x => x.id === id);
        if (!o) return;
        WhatsApp.open(state.settings.whatsapp, WhatsApp.orderMessage(o));
      });
      if (del) del.addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR PEDIDO', 'Deseja excluir este pedido do histórico?');
        if (!ok) return;
        await AppDB.deleteOrder(id);
        toast('Pedido excluído.');
        renderView(currentView());
      });
    });
  }

  function currentView() {
    const el = document.querySelector('.view:not([hidden])');
    return el ? el.dataset.view : 'dashboard';
  }

  async function renderOrders() {
    const list = await AppDB.getOrders();
    const box = document.getElementById('ordersList');
    if (!list.length) {
      box.innerHTML = '<div class="empty"><svg><use href="#i-calendar"></use></svg><br>Nenhum pedido registrado.</div>';
      return;
    }
    box.innerHTML = list.map(orderCard).join('');
    bindOrderCards(box);
  }

  /* ================= BANNERS ================= */
  function renderBanners() {
    const box = document.getElementById('bannersList');
    const list = state.banners.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    if (!list.length) {
      box.innerHTML = '<div class="empty">Nenhum banner cadastrado.</div>';
      return;
    }
    box.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Imagem</th><th>Título</th><th>Ordem</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>${list.map(b => `
        <tr data-id="${escapeHtml(b.id)}">
          <td>${b.image ? `<img class="thumb" src="${escapeHtml(b.image)}" alt="">` : `<div class="thumb-empty"><svg><use href="#i-image"></use></svg></div>`}</td>
          <td><strong>${escapeHtml((b.title || '').split('\n')[0])}</strong><div class="muted">${escapeHtml(b.brand || '')}</div></td>
          <td class="num">${b.order || 0}</td>
          <td><span class="badge ${b.active !== false ? 'on' : 'off'}">${b.active !== false ? 'Ativo' : 'Inativo'}</span></td>
          <td><div class="row-actions">
            <button class="btn btn-outline btn-sm" data-act="edit" title="Editar" aria-label="Editar"><svg><use href="#i-edit"></use></svg></button>
            <button class="btn btn-ghost btn-sm" data-act="up" title="Subir" aria-label="Subir"><svg><use href="#i-up"></use></svg></button>
            <button class="btn btn-ghost btn-sm" data-act="down" title="Descer" aria-label="Descer"><svg><use href="#i-down"></use></svg></button>
            <button class="btn btn-danger btn-sm" data-act="del" title="Excluir" aria-label="Excluir"><svg><use href="#i-trash"></use></svg></button>
          </div></td>
        </tr>`).join('')}
      </tbody></table></div>`;

    box.querySelectorAll('tr[data-id]').forEach(tr => {
      const id = tr.dataset.id;
      tr.querySelector('[data-act="edit"]').addEventListener('click', () => openBanner(id));
      tr.querySelector('[data-act="up"]').addEventListener('click', () => moveItem(state.banners, id, -1));
      tr.querySelector('[data-act="down"]').addEventListener('click', () => moveItem(state.banners, id, 1));
      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR BANNER', 'Este banner será removido do site.');
        if (!ok) return;
        state.banners = state.banners.filter(b => b.id !== id);
        await save(); renderBanners(); toast('Banner excluído.');
      });
    });
  }

  async function moveItem(list, id, dir) {
    const sorted = list.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const i = sorted.findIndex(x => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= sorted.length) return;
    const tmp = sorted[i].order;
    sorted[i].order = sorted[j].order;
    sorted[j].order = tmp;
    if (sorted[i].order === sorted[j].order) {
      sorted[i].order = j;
      sorted[j].order = i;
    }
    await save();
    renderView(currentView());
    toast('Ordem atualizada.');
  }

  function openBanner(id) {
    const form = document.getElementById('bannerForm');
    form.reset();
    const b = id ? state.banners.find(x => x.id === id) : null;
    document.getElementById('bannerModalTitle').textContent = b ? 'EDITAR BANNER' : 'NOVO BANNER';
    form.elements.id.value = b ? b.id : '';
    form.elements.brand.value = b ? (b.brand || '') : '';
    form.elements.title.value = b ? (b.title || '') : '';
    form.elements.text.value = b ? (b.text || '') : '';
    form.elements.btn1Label.value = b ? (b.btn1Label || '') : '';
    form.elements.btn1Link.value = b ? (b.btn1Link || '#servicos') : '#servicos';
    form.elements.btn2Label.value = b ? (b.btn2Label || '') : '';
    form.elements.btn2Link.value = b ? (b.btn2Link || 'schedule') : 'schedule';
    form.elements.badgeTitle.value = b ? (b.badgeTitle || '') : 'PREMIUM';
    form.elements.badgeText.value = b ? (b.badgeText || '') : 'Botucatu - SP';
    form.elements.order.value = b ? (b.order || 0) : state.banners.length;
    form.elements.active.checked = b ? b.active !== false : true;
    setPicker('banner', b ? b.image : '');
    openModal('bannerModal');
  }

  /* ================= IMAGENS (biblioteca) ================= */
  function renderMedia() {
    const grid = document.getElementById('mediaGrid');
    document.getElementById('mediaCount').textContent = `${state.media.length} imagem(ns)`;
    if (!state.media.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1">Nenhuma imagem na biblioteca ainda.</div>';
      return;
    }
    grid.innerHTML = state.media.map(m => `
      <div class="media-card" data-id="${escapeHtml(m.id)}">
        <div class="mc-img"><img src="${escapeHtml(m.data)}" alt="${escapeHtml(m.caption || '')}" loading="lazy"></div>
        <div class="mc-body"><strong>${escapeHtml(m.caption || 'Sem legenda')}</strong><span>${escapeHtml(m.createdAtLabel || '')}</span></div>
        <div class="mc-actions">
          <button class="btn btn-outline btn-sm" data-act="edit" title="Editar" aria-label="Editar"><svg><use href="#i-edit"></use></svg> Editar</button>
          <button class="btn btn-danger btn-sm" data-act="del" title="Excluir" aria-label="Excluir"><svg><use href="#i-trash"></use></svg></button>
        </div>
      </div>`).join('');

    grid.querySelectorAll('[data-id]').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-act="edit"]').addEventListener('click', () => {
        const m = state.media.find(x => x.id === id);
        if (!m) return;
        const form = document.getElementById('mediaForm');
        form.elements.id.value = id;
        form.elements.caption.value = m.caption || '';
        setPicker('mediaEdit', m.data);
        openModal('mediaModal');
      });
      card.querySelector('[data-act="del"]').addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR IMAGEM', 'A imagem será removida da biblioteca. Itens que já a utilizam permanecem com uma cópia.');
        if (!ok) return;
        state.media = state.media.filter(x => x.id !== id);
        await save(); renderMedia(); toast('Imagem excluída.');
      });
    });
  }

  /* ================= SERVIÇOS ================= */
  function renderServices() {
    const box = document.getElementById('servicesList');
    const list = state.services.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    if (!list.length) {
      box.innerHTML = '<div class="empty">Nenhum serviço cadastrado.</div>';
    } else {
      box.innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>Imagem</th><th>Serviço</th><th>Categoria</th><th>Preço</th><th>Duração</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>${list.map(s => `
          <tr data-id="${escapeHtml(s.id)}">
            <td>${s.image ? `<img class="thumb" src="${escapeHtml(s.image)}" alt="">` : `<div class="thumb-empty"><svg><use href="#i-${escapeHtml(s.icon || 'scissors')}"></use></svg></div>`}</td>
            <td><strong>${escapeHtml(s.name)}</strong><div class="muted">${escapeHtml((s.description || '').slice(0, 60))}</div></td>
            <td>${escapeHtml(s.category || '-')}</td>
            <td class="num">${s.price ? fmtMoney(s.price) : 'Consulte'}</td>
            <td>${escapeHtml(s.duration || '-')}</td>
            <td><span class="badge ${s.active !== false ? 'on' : 'off'}">${s.active !== false ? 'Ativo' : 'Inativo'}</span></td>
            <td><div class="row-actions">
              <button class="btn btn-outline btn-sm" data-act="edit" title="Editar" aria-label="Editar"><svg><use href="#i-edit"></use></svg></button>
              <button class="btn btn-ghost btn-sm" data-act="up" title="Subir" aria-label="Subir"><svg><use href="#i-up"></use></svg></button>
              <button class="btn btn-ghost btn-sm" data-act="down" title="Descer" aria-label="Descer"><svg><use href="#i-down"></use></svg></button>
              <button class="btn btn-danger btn-sm" data-act="del" title="Excluir" aria-label="Excluir"><svg><use href="#i-trash"></use></svg></button>
            </div></td>
          </tr>`).join('')}
        </tbody></table></div>`;

      box.querySelectorAll('tr[data-id]').forEach(tr => {
        const id = tr.dataset.id;
        tr.querySelector('[data-act="edit"]').addEventListener('click', () => openService(id));
        tr.querySelector('[data-act="up"]').addEventListener('click', () => moveItem(state.services, id, -1));
        tr.querySelector('[data-act="down"]').addEventListener('click', () => moveItem(state.services, id, 1));
        tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
          const ok = await confirmAction('EXCLUIR SERVIÇO', 'O serviço será removido do site.');
          if (!ok) return;
          state.services = state.services.filter(x => x.id !== id);
          await save(); renderServices(); toast('Serviço excluído.');
        });
      });
    }
    renderProfessionals();
  }

  function renderProfessionals() {
    const box = document.getElementById('proList');
    const list = state.professionals || [];
    if (!list.length) {
      box.innerHTML = '<p class="muted">Nenhum profissional cadastrado. O campo “Profissional” fica opcional no agendamento.</p>';
      return;
    }
    box.innerHTML = list.map(p => `
      <div class="order-card" data-id="${escapeHtml(p.id)}" style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">
        <div><strong>${escapeHtml(p.name)}</strong> <span class="badge ${p.active !== false ? 'on' : 'off'}">${p.active !== false ? 'Ativo' : 'Inativo'}</span></div>
        <div class="row-actions">
          <button class="btn btn-outline btn-sm" data-act="toggle">${p.active !== false ? 'Desativar' : 'Ativar'}</button>
          <button class="btn btn-danger btn-sm" data-act="del">Excluir</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('[data-id]').forEach(row => {
      const id = row.dataset.id;
      row.querySelector('[data-act="toggle"]').addEventListener('click', async () => {
        const p = state.professionals.find(x => x.id === id);
        p.active = p.active === false;
        await save(); renderProfessionals();
      });
      row.querySelector('[data-act="del"]').addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR PROFISSIONAL', 'Remover este profissional do agendamento?');
        if (!ok) return;
        state.professionals = state.professionals.filter(x => x.id !== id);
        await save(); renderProfessionals();
      });
    });
  }

  function openService(id) {
    const form = document.getElementById('serviceForm');
    form.reset();
    const s = id ? state.services.find(x => x.id === id) : null;
    document.getElementById('serviceModalTitle').textContent = s ? 'EDITAR SERVIÇO' : 'NOVO SERVIÇO';
    form.elements.id.value = s ? s.id : '';
    form.elements.name.value = s ? s.name : '';
    form.elements.category.value = s ? (s.category || '') : '';
    form.elements.price.value = s && s.price !== '' ? s.price : '';
    form.elements.promoPrice.value = s && s.promoPrice ? s.promoPrice : '';
    form.elements.duration.value = s ? (s.duration || '') : '';
    form.elements.icon.value = s ? (s.icon || 'scissors') : 'scissors';
    form.elements.order.value = s ? (s.order || 0) : state.services.length;
    form.elements.active.checked = s ? s.active !== false : true;
    form.elements.description.value = s ? (s.description || '') : '';
    setPicker('service', s ? s.image : '');
    openModal('serviceModal');
  }

  /* ================= PRODUTOS ================= */
  function renderProducts() {
    const box = document.getElementById('productsList');
    const dl = document.getElementById('categoryList');
    dl.innerHTML = (state.categories || []).map(c => `<option value="${escapeHtml(c)}">`).join('');

    const list = state.products.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    if (!list.length) {
      box.innerHTML = '<div class="empty">Nenhum produto cadastrado. O catálogo está vazio e pronto para o cadastro.</div>';
      return;
    }
    box.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Imagem</th><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>${list.map(p => `
        <tr data-id="${escapeHtml(p.id)}">
          <td>${p.image ? `<img class="thumb" src="${escapeHtml(p.image)}" alt="">` : `<div class="thumb-empty"><svg><use href="#i-image"></use></svg></div>`}</td>
          <td><strong>${escapeHtml(p.name)}</strong>${p.featured ? ' <span class="badge">Destaque</span>' : ''}<div class="muted">${escapeHtml((p.description || '').slice(0, 55))}</div></td>
          <td>${escapeHtml(p.category || '-')}</td>
          <td class="num">${fmtMoney(p.price)}${p.promoPrice ? ` <span class="muted">(${fmtMoney(p.promoPrice)})</span>` : ''}</td>
          <td>${p.stock === '' || p.stock === null || p.stock === undefined ? '-' : p.stock}</td>
          <td><span class="badge ${p.active !== false && p.available !== false ? 'on' : 'off'}">${p.active === false ? 'Inativo' : (p.available === false ? 'Indisponível' : 'Ativo')}</span></td>
          <td><div class="row-actions">
            <button class="btn btn-outline btn-sm" data-act="edit" title="Editar" aria-label="Editar"><svg><use href="#i-edit"></use></svg></button>
            <button class="btn btn-ghost btn-sm" data-act="up" title="Subir" aria-label="Subir"><svg><use href="#i-up"></use></svg></button>
            <button class="btn btn-ghost btn-sm" data-act="down" title="Descer" aria-label="Descer"><svg><use href="#i-down"></use></svg></button>
            <button class="btn btn-danger btn-sm" data-act="del" title="Excluir" aria-label="Excluir"><svg><use href="#i-trash"></use></svg></button>
          </div></td>
        </tr>`).join('')}
      </tbody></table></div>`;

    box.querySelectorAll('tr[data-id]').forEach(tr => {
      const id = tr.dataset.id;
      tr.querySelector('[data-act="edit"]').addEventListener('click', () => openProduct(id));
      tr.querySelector('[data-act="up"]').addEventListener('click', () => moveItem(state.products, id, -1));
      tr.querySelector('[data-act="down"]').addEventListener('click', () => moveItem(state.products, id, 1));
      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR PRODUTO', 'O produto será removido do catálogo.');
        if (!ok) return;
        state.products = state.products.filter(x => x.id !== id);
        await save(); renderProducts(); toast('Produto excluído.');
      });
    });
  }

  function openProduct(id) {
    const form = document.getElementById('productForm');
    form.reset();
    const p = id ? state.products.find(x => x.id === id) : null;
    document.getElementById('productModalTitle').textContent = p ? 'EDITAR PRODUTO' : 'NOVO PRODUTO';
    form.elements.id.value = p ? p.id : '';
    form.elements.name.value = p ? p.name : '';
    form.elements.category.value = p ? (p.category || '') : '';
    form.elements.price.value = p ? p.price : '';
    form.elements.promoPrice.value = p && p.promoPrice ? p.promoPrice : '';
    form.elements.stock.value = p && p.stock !== '' && p.stock !== null && p.stock !== undefined ? p.stock : '';
    form.elements.order.value = p ? (p.order || 0) : state.products.length;
    form.elements.available.checked = p ? p.available !== false : true;
    form.elements.featured.checked = p ? !!p.featured : false;
    form.elements.showOnHome.checked = p ? p.showOnHome !== false : true;
    form.elements.active.checked = p ? p.active !== false : true;
    form.elements.description.value = p ? (p.description || '') : '';
    form.elements.longDescription.value = p ? (p.longDescription || '') : '';
    setPicker('product', p ? p.image : '');
    openModal('productModal');
  }

  /* ================= GALERIA ================= */
  function renderGallery() {
    const box = document.getElementById('galleryList');
    const list = state.gallery.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    if (!list.length) {
      box.innerHTML = '<div class="empty"><svg><use href="#i-image"></use></svg><br>Nenhuma fotografia no espaço ainda. Adicione fotos reais da barbearia.</div>';
      return;
    }
    box.innerHTML = `<div class="media-grid">${list.map(g => `
      <div class="media-card" data-id="${escapeHtml(g.id)}">
        <div class="mc-img">
          <img src="${escapeHtml(g.image)}" alt="${escapeHtml(g.caption || '')}" loading="lazy">
          ${g.demo ? '<span class="badge" style="position:absolute;top:8px;left:8px;background:rgba(5,5,5,.9)">Demonstrativa</span>' : ''}
        </div>
        <div class="mc-body"><strong>${escapeHtml(g.caption)}</strong><span>Ordem: ${g.order || 0}</span></div>
        <div class="mc-actions">
          <button class="btn btn-ghost btn-sm" data-act="up" title="Subir" aria-label="Subir"><svg><use href="#i-up"></use></svg></button>
          <button class="btn btn-ghost btn-sm" data-act="down" title="Descer" aria-label="Descer"><svg><use href="#i-down"></use></svg></button>
          <button class="btn btn-outline btn-sm" data-act="edit" title="Editar" aria-label="Editar"><svg><use href="#i-edit"></use></svg></button>
          <button class="btn btn-danger btn-sm" data-act="del" title="Excluir" aria-label="Excluir"><svg><use href="#i-trash"></use></svg></button>
        </div>
      </div>`).join('')}</div>`;

    box.querySelectorAll('[data-id]').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-act="edit"]').addEventListener('click', () => openGallery(id));
      card.querySelector('[data-act="up"]').addEventListener('click', () => moveItem(state.gallery, id, -1));
      card.querySelector('[data-act="down"]').addEventListener('click', () => moveItem(state.gallery, id, 1));
      card.querySelector('[data-act="del"]').addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR FOTO', 'A fotografia será removida da galeria.');
        if (!ok) return;
        state.gallery = state.gallery.filter(x => x.id !== id);
        await save(); renderGallery(); toast('Foto excluída.');
      });
    });
  }

  function openGallery(id) {
    const form = document.getElementById('galleryForm');
    form.reset();
    const g = id ? state.gallery.find(x => x.id === id) : null;
    document.getElementById('galleryModalTitle').textContent = g ? 'EDITAR FOTO' : 'ADICIONAR FOTO';
    form.elements.id.value = g ? g.id : '';
    form.elements.caption.value = g ? (g.caption || '') : '';
    form.elements.order.value = g ? (g.order || 0) : state.gallery.length;
    form.elements.demo.checked = g ? !!g.demo : false;
    setPicker('gallery', g ? g.image : '');
    openModal('galleryModal');
  }

  /* ================= AVALIAÇÕES ================= */
  function renderReviews() {
    const box = document.getElementById('reviewsList');
    const list = state.reviews.slice();
    if (!list.length) {
      box.innerHTML = '<div class="empty"><svg><use href="#i-star"></use></svg><br>Nenhuma avaliação cadastrada. Publique apenas avaliações reais e verificadas.</div>';
      return;
    }
    box.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Cliente</th><th>Nota</th><th>Comentário</th><th>Data</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>${list.map(r => `
        <tr data-id="${escapeHtml(r.id)}">
          <td><strong>${escapeHtml(r.name)}</strong></td>
          <td class="num">${'★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}</td>
          <td>${escapeHtml((r.comment || '').slice(0, 70))}</td>
          <td>${escapeHtml(r.dateLabel || r.date || '-')}</td>
          <td><span class="badge ${r.visible !== false ? 'on' : 'off'}">${r.visible !== false ? 'Exibindo' : 'Oculta'}</span></td>
          <td><div class="row-actions">
            <button class="btn btn-outline btn-sm" data-act="edit" title="Editar" aria-label="Editar"><svg><use href="#i-edit"></use></svg></button>
            <button class="btn btn-danger btn-sm" data-act="del" title="Excluir" aria-label="Excluir"><svg><use href="#i-trash"></use></svg></button>
          </div></td>
        </tr>`).join('')}
      </tbody></table></div>`;

    box.querySelectorAll('tr[data-id]').forEach(tr => {
      const id = tr.dataset.id;
      tr.querySelector('[data-act="edit"]').addEventListener('click', () => openReview(id));
      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        const ok = await confirmAction('EXCLUIR AVALIAÇÃO', 'Esta avaliação será removida do site.');
        if (!ok) return;
        state.reviews = state.reviews.filter(x => x.id !== id);
        await save(); renderReviews(); toast('Avaliação excluída.');
      });
    });
  }

  function openReview(id) {
    const form = document.getElementById('reviewForm');
    form.reset();
    const r = id ? state.reviews.find(x => x.id === id) : null;
    document.getElementById('reviewModalTitle').textContent = r ? 'EDITAR AVALIAÇÃO' : 'NOVA AVALIAÇÃO';
    form.elements.id.value = r ? r.id : '';
    form.elements.name.value = r ? r.name : '';
    form.elements.date.value = r ? (r.date || '') : '';
    form.elements.rating.value = r ? String(r.rating || 5) : '5';
    form.elements.visible.checked = r ? r.visible !== false : true;
    form.elements.comment.value = r ? (r.comment || '') : '';
    setPicker('review', r ? r.photo : '');
    openModal('reviewModal');
  }

  /* ================= CONFIGURAÇÕES ================= */
  function renderSettings() {
    const f = document.getElementById('settingsForm');
    const s = state.settings;
    const c = state.content;

    f.elements.companyName.value = s.companyName || '';
    f.elements.shortName.value = s.shortName || '';
    f.elements.phone.value = s.phone || '';
    f.elements.whatsapp.value = s.whatsapp || '';
    f.elements.address.value = s.address || '';
    f.elements.hours.value = s.hours || '';
    f.elements.instagram.value = s.instagram || '';
    f.elements.facebook.value = s.facebook || '';
    f.elements.mapsLink.value = s.mapsLink || '';
    f.elements.mapsEmbed.value = s.mapsEmbed || '';
    f.elements.googleRating.value = s.googleRating || '';
    f.elements.googleReviewCount.value = s.googleReviewCount || '';
    f.elements.pixHolder.value = s.pix.holder || '';
    f.elements.pixKey.value = s.pix.key || '';
    f.elements.pixInstructions.value = s.pix.instructions || '';

    f.elements.aboutTitle.value = c.aboutTitle || '';
    f.elements.aboutP1.value = c.aboutP1 || '';
    f.elements.aboutP2.value = c.aboutP2 || '';
    f.elements.aboutP3.value = c.aboutP3 || '';
    f.elements.galleryTitle.value = c.galleryTitle || '';
    f.elements.reviewsTitle.value = c.reviewsTitle || '';
    f.elements.ctaTitle.value = c.ctaTitle || '';
    f.elements.ctaText.value = c.ctaText || '';
    f.elements.footerAbout.value = c.footerAbout || '';
    f.elements.receiptFooter.value = c.receiptFooter || '';

    f.elements.adminUser.value = state.credentials.user || '';
    f.elements.adminPassword.value = state.credentials.password || '';

    setPicker('logo', s.logo);
    setPicker('about', c.aboutImage);

    // Diferenciais
    const diffBox = document.getElementById('diffFields');
    diffBox.innerHTML = (c.differentials || []).map((d, i) => `
      <label class="field"><span>Diferencial ${i + 1} — título</span>
        <input type="text" data-diff="${i}" data-part="title" value="${escapeHtml(d.title)}">
      </label>
      <label class="field"><span>Diferencial ${i + 1} — descrição</span>
        <input type="text" data-diff="${i}" data-part="text" value="${escapeHtml(d.text)}">
      </label>`).join('');
  }

  /* ================= BACKUP ================= */
  async function doExport() {
    try {
      const text = await Backup.exportFile();
      document.getElementById('backupJson').value = text;
      document.getElementById('backupStatus').textContent =
        `Backup exportado com sucesso em ${new Date().toLocaleString('pt-BR')} (${(text.length / 1024).toFixed(1)} KB).`;
      toast('Backup completo exportado (.JSON).');
    } catch (err) {
      console.error(err);
      toast('Erro ao exportar o backup.', 'error');
    }
  }

  function bindBackup() {
    document.getElementById('exportBackupBtn').addEventListener('click', doExport);
    document.getElementById('quickBackup').addEventListener('click', doExport);

    const fileInput = document.getElementById('importBackupFile');
    document.getElementById('importBackupBtn').addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      try {
        const parsed = await Backup.parseFile(file);
        const ok = await confirmAction(
          'IMPORTAR BACKUP',
          `Arquivo válido: "${file.name}". Os dados atuais serão substituídos pelos do backup. Deseja continuar?`
        );
        if (!ok) { fileInput.value = ''; return; }
        const preserve = document.getElementById('preserveCurrent').checked;
        await Backup.apply(parsed, { preserve, restoreOrders: true });
        document.getElementById('backupJson').value = JSON.stringify(parsed.data, null, 2);
        document.getElementById('backupStatus').textContent = 'Backup importado com sucesso. Recarregando...';
        toast('Backup restaurado com sucesso!');
        setTimeout(() => location.reload(), 900);
      } catch (err) {
        toast(err.message, 'error');
        document.getElementById('backupStatus').textContent = 'Erro: ' + err.message;
      } finally {
        fileInput.value = '';
      }
    });

    document.getElementById('validateJsonBtn').addEventListener('click', () => {
      const txt = document.getElementById('backupJson').value.trim();
      const status = document.getElementById('backupStatus');
      if (!txt) return toast('Cole ou exporte um conteúdo JSON primeiro.', 'error');
      let data;
      try { data = JSON.parse(txt); }
      catch (e) { status.textContent = 'Erro: JSON inválido — ' + e.message; return toast('JSON inválido.', 'error'); }
      const check = Backup.validate(data);
      if (check.ok) {
        status.textContent = `Backup válido · Schema ${data.schema || 'desconhecido'} · exportado em ${data.exportedAt || 'desconhecido'}.`;
        toast('Estrutura do backup válida.');
      } else {
        status.textContent = 'Backup inválido: ' + check.errors.join(' | ');
        toast('Estrutura inválida.', 'error');
      }
    });

    document.getElementById('applyJsonBtn').addEventListener('click', async () => {
      const txt = document.getElementById('backupJson').value.trim();
      if (!txt) return toast('Nenhum conteúdo para aplicar.', 'error');
      let data;
      try { data = JSON.parse(txt); }
      catch (e) { return toast('JSON inválido.', 'error'); }
      const check = Backup.validate(data);
      if (!check.ok) return toast('Backup inválido: ' + check.errors[0], 'error');
      const ok = await confirmAction('APLICAR BACKUP', 'Os dados atuais serão substituídos pelos dados do conteúdo acima. Continuar?');
      if (!ok) return;
      try {
        await Backup.apply({ data, state: check.state }, {
          preserve: document.getElementById('preserveCurrent').checked,
          restoreOrders: Array.isArray(data.orders)
        });
        toast('Backup aplicado com sucesso!');
        setTimeout(() => location.reload(), 800);
      } catch (err) {
        toast('Erro ao aplicar: ' + err.message, 'error');
      }
    });

    document.getElementById('clearJsonBtn').addEventListener('click', () => {
      document.getElementById('backupJson').value = '';
      document.getElementById('backupStatus').textContent = 'Nenhum backup carregado.';
    });
  }

  /* ================= FORMULÁRIOS ================= */
  function bindForms() {
    /* -- Login -- */
    document.getElementById('loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const u = String(fd.get('user') || '').trim();
      const p = String(fd.get('password') || '');
      if (u === state.credentials.user && p === state.credentials.password) {
        startSession(u);
        showShell(true);
        navigate('dashboard');
        toast('Bem-vindo ao painel administrativo.');
      } else {
        document.getElementById('loginError').textContent = 'Usuário ou senha incorretos.';
      }
    });

    /* -- Logout -- */
    document.getElementById('logoutBtn').addEventListener('click', async () => {
      const ok = await confirmAction('SAIR DO PAINEL', 'Deseja encerrar a sessão administrativa?');
      if (ok) endSession();
    });

    /* -- Banner -- */
    document.getElementById('newBannerBtn').addEventListener('click', () => openBanner(null));
    document.getElementById('bannerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const id = f.elements.id.value;
      const rec = {
        id: id || uid('banner'),
        brand: f.elements.brand.value.trim(),
        title: f.elements.title.value.trim(),
        text: f.elements.text.value.trim(),
        btn1Label: f.elements.btn1Label.value.trim(),
        btn1Link: f.elements.btn1Link.value.trim(),
        btn2Label: f.elements.btn2Label.value.trim(),
        btn2Link: f.elements.btn2Link.value.trim(),
        badgeTitle: f.elements.badgeTitle.value.trim(),
        badgeText: f.elements.badgeText.value.trim(),
        order: Number(f.elements.order.value) || 0,
        active: f.elements.active.checked,
        image: getPicker('banner')
      };
      if (!rec.title) return toast('Informe o título do banner.', 'error');
      if (id) {
        const i = state.banners.findIndex(b => b.id === id);
        state.banners[i] = Object.assign({}, state.banners[i], rec);
      } else {
        state.banners.push(rec);
      }
      if (await save()) { closeModal('bannerModal'); renderBanners(); toast('Banner salvo.'); }
    });

    /* -- Biblioteca de imagens -- */
    document.getElementById('addMediaBtn').addEventListener('click', async () => {
      const data = getPicker('media');
      if (!data) return toast('Selecione uma imagem (upload ou URL).', 'error');
      const caption = document.getElementById('mediaCaption').value.trim();
      state.media.unshift({
        id: uid('img'),
        caption,
        data,
        createdAt: Date.now(),
        createdAtLabel: new Date().toLocaleString('pt-BR')
      });
      if (await save()) {
        setPicker('media', '');
        document.getElementById('mediaCaption').value = '';
        renderMedia();
        toast('Imagem adicionada à biblioteca.');
      }
    });

    document.getElementById('mediaForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = e.target.elements.id.value;
      const m = state.media.find(x => x.id === id);
      if (!m) return;
      m.caption = e.target.elements.caption.value.trim();
      const img = getPicker('mediaEdit');
      if (img) m.data = img;
      if (await save()) { closeModal('mediaModal'); renderMedia(); toast('Imagem atualizada.'); }
    });

    /* -- Serviços -- */
    document.getElementById('newServiceBtn').addEventListener('click', () => openService(null));
    document.getElementById('serviceForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const id = f.elements.id.value;
      const priceRaw = f.elements.price.value;
      const promoRaw = f.elements.promoPrice.value;
      const rec = {
        id: id || uid('sv'),
        name: f.elements.name.value.trim(),
        category: f.elements.category.value.trim(),
        price: priceRaw === '' ? '' : round2(priceRaw),
        promoPrice: promoRaw === '' ? '' : round2(promoRaw),
        duration: f.elements.duration.value.trim(),
        icon: f.elements.icon.value,
        order: Number(f.elements.order.value) || 0,
        active: f.elements.active.checked,
        description: f.elements.description.value.trim(),
        image: getPicker('service')
      };
      if (!rec.name) return toast('Informe o nome do serviço.', 'error');
      if (id) {
        const i = state.services.findIndex(s => s.id === id);
        state.services[i] = Object.assign({}, state.services[i], rec);
      } else {
        state.services.push(rec);
      }
      if (await save()) { closeModal('serviceModal'); renderServices(); toast('Serviço salvo.'); }
    });

    /* -- Profissionais -- */
    document.getElementById('addProBtn').addEventListener('click', async () => {
      const input = document.getElementById('proName');
      const name = input.value.trim();
      if (!name) return toast('Informe o nome do profissional.', 'error');
      state.professionals = state.professionals || [];
      state.professionals.push({ id: uid('pro'), name, active: true });
      input.value = '';
      if (await save()) { renderProfessionals(); toast('Profissional adicionado.'); }
    });

    /* -- Produtos -- */
    document.getElementById('newProductBtn').addEventListener('click', () => openProduct(null));
    document.getElementById('productForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const id = f.elements.id.value;
      const price = round2(f.elements.price.value);
      if (!f.elements.name.value.trim()) return toast('Informe o nome do produto.', 'error');
      if (isNaN(price) || price <= 0) return toast('Informe um preço válido para o produto.', 'error');
      const stockRaw = f.elements.stock.value;
      const rec = {
        id: id || uid('pd'),
        name: f.elements.name.value.trim(),
        category: f.elements.category.value.trim(),
        price,
        promoPrice: f.elements.promoPrice.value === '' ? '' : Number(f.elements.promoPrice.value),
        stock: stockRaw === '' ? '' : Number(stockRaw),
        order: Number(f.elements.order.value) || 0,
        available: f.elements.available.checked,
        featured: f.elements.featured.checked,
        showOnHome: f.elements.showOnHome.checked,
        active: f.elements.active.checked,
        description: f.elements.description.value.trim(),
        longDescription: f.elements.longDescription.value.trim(),
        image: getPicker('product')
      };
      if (rec.category && !(state.categories || []).includes(rec.category)) {
        state.categories = state.categories || [];
        state.categories.push(rec.category);
      }
      if (id) {
        const i = state.products.findIndex(p => p.id === id);
        state.products[i] = Object.assign({}, state.products[i], rec);
      } else {
        state.products.push(rec);
      }
      if (await save()) { closeModal('productModal'); renderProducts(); toast('Produto salvo.'); }
    });

    /* -- Galeria -- */
    document.getElementById('newGalleryBtn').addEventListener('click', () => openGallery(null));
    document.getElementById('galleryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const id = f.elements.id.value;
      const image = getPicker('gallery');
      if (!f.elements.caption.value.trim()) return toast('Informe a legenda da foto.', 'error');
      if (!image) return toast('Selecione a fotografia (upload ou URL).', 'error');
      const rec = {
        id: id || uid('gal'),
        caption: f.elements.caption.value.trim(),
        order: Number(f.elements.order.value) || 0,
        demo: f.elements.demo.checked,
        image
      };
      if (id) {
        const i = state.gallery.findIndex(g => g.id === id);
        state.gallery[i] = Object.assign({}, state.gallery[i], rec);
      } else {
        state.gallery.push(rec);
      }
      if (await save()) { closeModal('galleryModal'); renderGallery(); toast('Foto salva na galeria.'); }
    });

    /* -- Avaliações -- */
    document.getElementById('newReviewBtn').addEventListener('click', () => openReview(null));
    document.getElementById('reviewForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const id = f.elements.id.value;
      const dateVal = f.elements.date.value;
      const rec = {
        id: id || uid('rv'),
        name: f.elements.name.value.trim(),
        date: dateVal,
        dateLabel: dateVal ? dateVal.split('-').reverse().join('/') : '',
        rating: Number(f.elements.rating.value) || 5,
        visible: f.elements.visible.checked,
        comment: f.elements.comment.value.trim(),
        photo: getPicker('review')
      };
      if (!rec.name || !rec.comment) return toast('Preencha nome e comentário.', 'error');
      if (id) {
        const i = state.reviews.findIndex(r => r.id === id);
        state.reviews[i] = Object.assign({}, state.reviews[i], rec);
      } else {
        state.reviews.push(rec);
      }
      if (await save()) { closeModal('reviewModal'); renderReviews(); toast('Avaliação salva.'); }
    });

    /* -- Configurações -- */
    document.getElementById('settingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const s = state.settings;
      const c = state.content;

      s.companyName = f.elements.companyName.value.trim() || s.companyName;
      s.shortName = f.elements.shortName.value.trim();
      s.phone = f.elements.phone.value.trim();
      s.whatsapp = f.elements.whatsapp.value.trim();
      s.address = f.elements.address.value.trim();
      s.hours = f.elements.hours.value.trim();
      s.instagram = f.elements.instagram.value.trim();
      s.facebook = f.elements.facebook.value.trim();
      s.mapsLink = f.elements.mapsLink.value.trim();
      s.mapsEmbed = f.elements.mapsEmbed.value.trim();
      s.googleRating = f.elements.googleRating.value.trim();
      s.googleReviewCount = f.elements.googleReviewCount.value.trim();
      s.pix = {
        holder: f.elements.pixHolder.value.trim(),
        key: f.elements.pixKey.value.trim(),
        instructions: f.elements.pixInstructions.value.trim()
      };

      c.aboutTitle = f.elements.aboutTitle.value.trim();
      c.aboutP1 = f.elements.aboutP1.value.trim();
      c.aboutP2 = f.elements.aboutP2.value.trim();
      c.aboutP3 = f.elements.aboutP3.value.trim();
      c.galleryTitle = f.elements.galleryTitle.value.trim();
      c.reviewsTitle = f.elements.reviewsTitle.value.trim();
      c.ctaTitle = f.elements.ctaTitle.value.trim();
      c.ctaText = f.elements.ctaText.value.trim();
      c.footerAbout = f.elements.footerAbout.value.trim();
      c.receiptFooter = f.elements.receiptFooter.value.trim();

      const logo = getPicker('logo');
      if (logo) s.logo = logo;
      const aboutImg = getPicker('about');
      if (aboutImg) c.aboutImage = aboutImg;

      document.querySelectorAll('[data-diff]').forEach(inp => {
        const i = Number(inp.dataset.diff);
        const part = inp.dataset.part;
        if (c.differentials[i]) c.differentials[i][part] = inp.value.trim();
      });

      const newUser = f.elements.adminUser.value.trim();
      const newPass = f.elements.adminPassword.value;
      if (newUser) state.credentials.user = newUser;
      if (newPass) state.credentials.password = newPass;

      if (await save()) toast('Configurações salvas com sucesso.');
    });

    document.getElementById('resetSettingsBtn').addEventListener('click', async () => {
      const ok = await confirmAction('RESTAURAR PADRÕES', 'Todo o conteúdo editado será substituído pelos padrões originais. Deseja continuar?');
      if (!ok) return;
      const orders = await AppDB.getOrders();
      AppDB.setState(AppDB.defaults());
      await AppDB.save();
      for (const o of orders) { try { await AppDB.addOrder(o); } catch (e) {} }
      toast('Conteúdo restaurado para os padrões.');
      setTimeout(() => location.reload(), 800);
    });

    /* -- Pedidos -- */
    document.getElementById('clearOrdersBtn').addEventListener('click', async () => {
      const ok = await confirmAction('LIMPAR HISTÓRICO', 'Todos os pedidos registrados neste navegador serão excluídos.');
      if (!ok) return;
      const list = await AppDB.getOrders();
      for (const o of list) await AppDB.deleteOrder(o.id);
      toast('Histórico de pedidos limpo.');
      renderOrders();
    });
  }

  /* ================= EVENTOS GLOBAIS ================= */
  function bindGlobal() {
    document.getElementById('confirmYes').addEventListener('click', () => {
      settleConfirm(true);
      closeModal('confirmModal');
    });

    document.querySelectorAll('.side-link[data-view]').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.view));
    });

    document.getElementById('menuToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    document.getElementById('content').addEventListener('click', (e) => {
      const goto = e.target.closest('[data-goto]');
      if (goto) navigate(goto.dataset.goto);
    });

    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal.id);
        if (e.target.closest('[data-close]')) closeModal(modal.id);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal:not([hidden])').forEach(m => closeModal(m.id));
        document.getElementById('sidebar').classList.remove('open');
      }
    });
  }

  /* ================= INIT ================= */
  async function init() {
    try {
      state = await AppDB.load();
    } catch (err) {
      console.error(err);
      document.getElementById('loginError').textContent =
        'Não foi possível abrir o armazenamento local do navegador.';
      state = AppDB.defaults();
    }

    initAllPickers();
    bindForms();
    bindBackup();
    bindGlobal();

    if (checkSession()) {
      showShell(true);
      navigate('dashboard');
    } else {
      showShell(false);
      document.querySelector('#loginForm input[name="user"]').focus();
    }
  }

  return { init, navigate };
})();

document.addEventListener('DOMContentLoaded', Admin.init);
