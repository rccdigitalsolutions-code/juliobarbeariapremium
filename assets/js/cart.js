/* ============================================================
   JULIO BARBEARIA PREMIUM — cart.js
   Carrinho de compras, checkout e registro do pedido.
   ============================================================ */

function fmtMoney(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const Cart = (function () {
  'use strict';

  let items = [];
  let onOrderReady = null; // callback definido pelo main.js

  /* ---------------- Persistência ---------------- */
  function load() {
    items = AppDB.lsGet(AppDB.LS_CART, []) || [];
    if (!Array.isArray(items)) items = [];
    render();
  }

  function persist() {
    const ok = AppDB.lsSet(AppDB.LS_CART, items);
    if (!ok) toast('Não foi possível salvar o carrinho no navegador.', 'error');
  }

  /* ---------------- Operações ---------------- */
  function effectivePrice(p) {
    const promo = Number(p.promoPrice);
    const price = Number(p.price);
    if (promo > 0 && promo < price) return promo;
    return price;
  }

  function add(product) {
    const found = items.find(i => i.id === product.id);
    if (found) {
      found.qty += 1;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        promoPrice: Number(product.promoPrice) || 0,
        unit: effectivePrice(product),
        image: product.image || '',
        qty: 1
      });
    }
    persist();
    render();
    bumpBadge();
    toast(`${product.name} adicionado ao carrinho.`);
  }

  function setQty(id, qty) {
    const it = items.find(i => i.id === id);
    if (!it) return;
    it.qty = Math.max(0, Math.min(999, Number(qty) || 0));
    if (it.qty === 0) return remove(id);
    persist();
    render();
  }

  function remove(id) {
    items = items.filter(i => i.id !== id);
    persist();
    render();
  }

  function clear() {
    items = [];
    persist();
    render();
  }

  function subtotal() { return items.reduce((s, i) => s + i.unit * i.qty, 0); }
  function count() { return items.reduce((s, i) => s + i.qty, 0); }

  /* ---------------- UI ---------------- */
  const el = {};

  function cacheEls() {
    el.drawer = document.getElementById('cartDrawer');
    el.overlay = document.getElementById('cartOverlay');
    el.items = document.getElementById('cartItems');
    el.empty = document.getElementById('cartEmpty');
    el.foot = document.getElementById('cartFoot');
    el.subtotal = document.getElementById('cartSubtotal');
    el.total = document.getElementById('cartTotal');
    el.badge = document.getElementById('cartBadge');
  }

  function bumpBadge() {
    if (!el.badge) return;
    el.badge.classList.remove('pop');
    void el.badge.offsetWidth;
    el.badge.classList.add('pop');
  }

  function render() {
    if (!el.items) cacheEls();
    if (!el.items) return;

    el.badge.textContent = count();

    if (!items.length) {
      el.items.innerHTML = '';
      el.empty.hidden = false;
      el.foot.hidden = true;
      return;
    }
    el.empty.hidden = true;
    el.foot.hidden = false;

    el.items.innerHTML = items.map(i => `
      <div class="cart-item" data-id="${escapeHtml(i.id)}">
        ${i.image
          ? `<img src="${escapeHtml(i.image)}" alt="${escapeHtml(i.name)}" loading="lazy">`
          : `<div class="ph"><svg><use href="#i-image"></use></svg></div>`}
        <div>
          <h4>${escapeHtml(i.name)}</h4>
          <div class="unit">${fmtMoney(i.unit)} / un.</div>
          <div class="qty">
            <button type="button" data-act="dec" aria-label="Diminuir quantidade">−</button>
            <span>${i.qty}</span>
            <button type="button" data-act="inc" aria-label="Aumentar quantidade">+</button>
          </div>
        </div>
        <div class="side">
          <div class="line-total">${fmtMoney(i.unit * i.qty)}</div>
          <button type="button" class="cart-remove" data-act="rm">
            <svg><use href="#i-trash"></use></svg> Remover
          </button>
        </div>
      </div>`).join('');

    el.subtotal.textContent = fmtMoney(subtotal());
    el.total.textContent = fmtMoney(subtotal());
  }

  function open() {
    el.drawer.classList.add('open');
    el.drawer.setAttribute('aria-hidden', 'false');
    el.overlay.hidden = false;
    requestAnimationFrame(() => el.overlay.classList.add('show'));
    document.body.classList.add('no-scroll');
  }

  function close() {
    el.drawer.classList.remove('open');
    el.drawer.setAttribute('aria-hidden', 'true');
    el.overlay.classList.remove('show');
    setTimeout(() => { el.overlay.hidden = true; }, 350);
    document.body.classList.remove('no-scroll');
  }

  /* ---------------- Checkout ---------------- */
  function bindCheckout() {
    const form = document.getElementById('checkoutForm');
    if (!form) return;

    const deliveryFields = document.getElementById('deliveryFields');
    const cashFields = document.getElementById('cashFields');
    const pixBox = document.getElementById('pixBox');
    const changeInput = document.getElementById('changeForInput');
    const changeBox = document.getElementById('changeBox');
    const changeValue = document.getElementById('changeValue');

    form.addEventListener('change', (e) => {
      if (e.target.name === 'deliveryType') {
        const isDelivery = e.target.value === 'delivery';
        deliveryFields.hidden = !isDelivery;
        ['address', 'district'].forEach(n => {
          form.elements[n].required = isDelivery;
        });
      }
      if (e.target.name === 'payment') {
        const pay = e.target.value;
        cashFields.hidden = pay !== 'Dinheiro';
        pixBox.hidden = pay !== 'PIX';
        if (pay !== 'Dinheiro') {
          changeInput.value = '';
          changeBox.hidden = true;
        }
      }
    });

    changeInput.addEventListener('input', () => {
      const val = parseFloat(changeInput.value);
      const total = subtotal();
      if (!isNaN(val) && val > 0 && val >= total) {
        changeBox.hidden = false;
        changeValue.textContent = fmtMoney(val - total);
      } else {
        changeBox.hidden = true;
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!items.length) {
        toast('Seu carrinho está vazio.', 'error');
        close();
        return;
      }
      if (!validateForm(form)) return;

      const fd = new FormData(form);
      const settings = AppDB.getState().settings;
      const total = subtotal();

      const payment = fd.get('payment');
      const deliveryType = fd.get('deliveryType');
      const changeFor = payment === 'Dinheiro' ? parseFloat(fd.get('changeFor')) : NaN;

      const order = {
        id: '',
        number: '',
        createdAt: Date.now(),
        dateLabel: new Date().toLocaleString('pt-BR'),
        companyName: settings.companyName,
        customerName: (fd.get('customerName') || '').toString().trim(),
        customerPhone: (fd.get('customerPhone') || '').toString().trim(),
        deliveryType,
        address: deliveryType === 'delivery' ? (fd.get('address') || '').toString() : '',
        complement: deliveryType === 'delivery' ? (fd.get('complement') || '').toString() : '',
        district: deliveryType === 'delivery' ? (fd.get('district') || '').toString() : '',
        reference: deliveryType === 'delivery' ? (fd.get('reference') || '').toString() : '',
        deliveryFee: deliveryType === 'delivery' ? settings.deliveryFeeText : '',
        items: items.map(i => ({
          id: i.id, name: i.name, qty: i.qty,
          unitPrice: i.unit,
          unitLabel: fmtMoney(i.unit),
          totalLabel: fmtMoney(i.unit * i.qty)
        })),
        itemCount: count(),
        subtotalValue: total,
        subtotalLabel: fmtMoney(total),
        totalLabel: fmtMoney(total),
        payment,
        pixInstructions: payment === 'PIX' ? (settings.pix.instructions || '') : '',
        changeFor: isNaN(changeFor) ? null : changeFor,
        changeForLabel: isNaN(changeFor) ? '' : fmtMoney(changeFor),
        changeEstimateLabel: (!isNaN(changeFor) && changeFor > total) ? fmtMoney(changeFor - total) : '',
        notes: (fd.get('orderNotes') || '').toString().trim()
      };

      try {
        const number = await AppDB.nextOrderNumber();
        order.number = number;
        order.id = number;
        await AppDB.addOrder(order);
        clear();
        form.reset();
        deliveryFields.hidden = true;
        cashFields.hidden = true;
        pixBox.hidden = false;
        changeBox.hidden = true;
        close();
        if (onOrderReady) onOrderReady(order);
      } catch (err) {
        console.error(err);
        toast('Erro ao registrar o pedido. Verifique o armazenamento do navegador.', 'error');
      }
    });
  }

  function validateForm(form) {
    let ok = true;
    form.querySelectorAll('[required]').forEach(inp => {
      const wrap = inp.closest('.field') || inp.parentElement;
      const valid = inp.value && String(inp.value).trim() !== '';
      if (wrap) wrap.classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) {
      toast('Preencha os campos obrigatórios.', 'error');
      const first = form.querySelector('.invalid input, .invalid select, .invalid textarea');
      if (first) first.focus();
    }
    return ok;
  }

  function bind() {
    cacheEls();
    document.getElementById('openCartBtn').addEventListener('click', open);
    document.getElementById('closeCartBtn').addEventListener('click', close);
    document.getElementById('cartOverlay').addEventListener('click', close);
    document.getElementById('cartContinueBtn').addEventListener('click', close);
    document.getElementById('cartKeepShopping').addEventListener('click', () => {
      close();
      const prod = document.getElementById('produtos');
      if (prod) prod.scrollIntoView({ behavior: 'smooth' });
      else window.location.href = 'index.html#produtos';
    });

    el.items.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const row = btn.closest('.cart-item');
      const id = row && row.dataset.id;
      const item = items.find(i => i.id === id);
      if (!item) return;
      const act = btn.dataset.act;
      if (act === 'inc') setQty(id, item.qty + 1);
      if (act === 'dec') setQty(id, item.qty - 1);
      if (act === 'rm') { remove(id); toast('Produto removido do carrinho.'); }
    });

    document.getElementById('checkoutBtn').addEventListener('click', () => {
      close();
      updateCheckoutSummary();
      openModal('checkoutModal');
    });

    bindCheckout();
  }

  function updateCheckoutSummary() {
    const set = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
    set('checkoutItemCount', String(count()));
    set('checkoutSubtotal', fmtMoney(subtotal()));
    set('checkoutTotal', fmtMoney(subtotal()));
  }

  function onReady(cb) { onOrderReady = cb; }

  return { load, bind, add, remove, setQty, clear, open, close, subtotal, count, render, onReady, updateCheckoutSummary, validateForm, effectivePrice };
})();
