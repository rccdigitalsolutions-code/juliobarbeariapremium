/* ============================================================
   JULIO BARBEARIA PREMIUM — receipt.js
   Comprovante profissional de venda: visualização, PNG,
   impressão/PDF e compartilhamento via WhatsApp (Web Share API).
   ============================================================ */

const Receipt = (function () {
  'use strict';

  const W = 820;
  const PAD = 44;
  const GOLD = '#C69A48';
  const GOLD_DARK = '#8F682B';
  const GOLD_LIGHT = '#E5C078';
  const BLACK = '#050505';
  const INK = '#141414';
  const GRAY = '#6B6B6B';

  let currentOrder = null;
  let currentDataURL = null;

  /* ---------------- Helpers de texto ---------------- */
  function font(ctx, weight, size, family) {
    ctx.font = `${weight} ${size}px ${family || "'Montserrat', Arial, sans-serif"}`;
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    words.forEach(w => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  /* ---------------- Layout (2 passagens) ---------------- */
  function measureCtx() {
    const c = document.createElement('canvas');
    c.width = W;
    return c.getContext('2d');
  }

  function layout(order, ctx) {
    const ops = [];
    const innerW = W - PAD * 2;
    let y = 0;

    /* ---- Cabeçalho preto ---- */
    const headerH = 132;
    ops.push({ t: 'rect', x: 0, y: 0, w: W, h: headerH, color: BLACK });
    ops.push({ t: 'rect', x: 0, y: headerH, w: W, h: 4, color: GOLD });
    y = headerH + 4;

    ops.push({ t: 'logo', x: PAD, y: 20, w: 92, h: 92 });
    font(ctx, '700', 25, "'Cinzel', Georgia, serif");
    ops.push({ t: 'text', text: 'JULIO BARBEARIA', x: PAD + 112, y: 56, color: GOLD_LIGHT, align: 'left' });
    font(ctx, '700', 25, "'Cinzel', Georgia, serif");
    ops.push({ t: 'text', text: 'PREMIUM', x: PAD + 112, y: 86, color: '#FFFFFF', align: 'left' });
    font(ctx, '500', 11, null);
    ops.push({ t: 'text', text: 'COMPROVANTE DE VENDA', x: PAD + 112, y: 108, color: GOLD, align: 'left', tracking: 3 });

    font(ctx, '700', 15, "'Cinzel', Georgia, serif");
    ops.push({ t: 'text', text: order.number, x: W - PAD, y: 58, color: '#FFFFFF', align: 'right' });
    font(ctx, '400', 11, null);
    ops.push({ t: 'text', text: order.dateLabel, x: W - PAD, y: 80, color: '#B9B9B9', align: 'right' });

    /* ---- Endereço da empresa ---- */
    y += 30;
    font(ctx, '400', 11, null);
    ops.push({ t: 'text', text: AppDB.getState().settings.address, x: W - PAD, y, color: GRAY, align: 'right' });
    y += 16;
    const phone = AppDB.getState().settings.phone;
    if (phone) {
      ops.push({ t: 'text', text: phone, x: W - PAD, y, color: GRAY, align: 'right' });
      y += 10;
    }

    /* ---- Cliente ---- */
    y += 24;
    ops.push({ t: 'sectionTitle', text: 'DADOS DO CLIENTE', y });
    y += 26;

    const rowsClient = [
      ['Cliente', order.customerName],
      ['Telefone', order.customerPhone],
      ['Recebimento', order.deliveryType === 'delivery' ? 'Delivery' : 'Retirada no estabelecimento']
    ];
    if (order.deliveryType === 'delivery') {
      rowsClient.push(['Endereço', [order.address, order.complement].filter(Boolean).join(', ')]);
      if (order.district) rowsClient.push(['Bairro', order.district]);
      if (order.reference) rowsClient.push(['Referência', order.reference]);
    }

    font(ctx, '600', 12, null);
    rowsClient.forEach(r => {
      ops.push({ t: 'text', text: r[0].toUpperCase(), x: PAD, y, color: GOLD_DARK, align: 'left', tracking: 1 });
      font(ctx, '400', 13, null);
      const lines = wrapLines(ctx, r[1] || '-', innerW - 190);
      lines.forEach((ln, i) => {
        ops.push({ t: 'text', text: ln, x: PAD + 180, y: y + i * 18, color: INK, align: 'left' });
      });
      y += Math.max(26, lines.length * 18 + 8);
    });

    /* ---- Produtos ---- */
    y += 14;
    ops.push({ t: 'sectionTitle', text: 'PRODUTOS', y });
    y += 26;
    ops.push({ t: 'line', y: y - 12 });

    font(ctx, '600', 10, null);
    ops.push({ t: 'text', text: 'PRODUTO', x: PAD, y, color: GRAY, align: 'left', tracking: 2 });
    ops.push({ t: 'text', text: 'TOTAL', x: W - PAD, y, color: GRAY, align: 'right', tracking: 2 });
    y += 8;
    ops.push({ t: 'line', y, dashed: true });
    y += 24;

    order.items.forEach(it => {
      font(ctx, '600', 14, null);
      const lines = wrapLines(ctx, it.name, innerW - 140);
      lines.forEach((ln, i) => {
        ops.push({ t: 'text', text: ln, x: PAD, y: y + i * 19, color: INK, align: 'left' });
      });
      font(ctx, '700', 14, "'Cinzel', Georgia, serif");
      ops.push({ t: 'text', text: it.totalLabel, x: W - PAD, y, color: GOLD_DARK, align: 'right' });
      y += lines.length * 19;
      font(ctx, '400', 11.5, null);
      ops.push({ t: 'text', text: `${it.qty} un.  ×  ${it.unitLabel}`, x: PAD, y: y + 4, color: GRAY, align: 'left' });
      y += 26;
      ops.push({ t: 'line', y: y - 8, dashed: true, faint: true });
    });

    /* ---- Resumo ---- */
    y += 18;
    ops.push({ t: 'sectionTitle', text: 'RESUMO DO PEDIDO', y });
    y += 28;

    const summary = [
      ['Subtotal dos produtos', order.subtotalLabel],
      ['Itens', String(order.itemCount)]
    ];
    if (order.deliveryType === 'delivery') summary.push(['Taxa de entrega', 'A COMBINAR COM A EMPRESA']);
    summary.push(['Forma de pagamento', order.payment]);
    if (order.payment === 'PIX' && order.pixInstructions) summary.push(['PIX', order.pixInstructions]);
    if (order.changeForLabel) {
      summary.push(['Troco para', order.changeForLabel]);
      if (order.changeEstimateLabel) summary.push(['Troco estimado', order.changeEstimateLabel]);
    }

    font(ctx, '600', 12, null);
    summary.forEach(r => {
      ops.push({ t: 'text', text: r[0], x: PAD, y, color: GRAY, align: 'left' });
      font(ctx, '600', 13, null);
      const lines = wrapLines(ctx, r[1] || '-', innerW - 260);
      lines.forEach((ln, i) => {
        ops.push({ t: 'text', text: ln, x: W - PAD, y: y + i * 17, color: INK, align: 'right' });
      });
      y += Math.max(26, lines.length * 17 + 9);
    });

    /* ---- Total em destaque ---- */
    y += 6;
    ops.push({ t: 'rect', x: PAD, y, w: innerW, h: 56, color: BLACK });
    ops.push({ t: 'rect', x: PAD, y, w: 5, h: 56, color: GOLD });
    font(ctx, '600', 12, null);
    ops.push({ t: 'text', text: 'VALOR TOTAL DOS PRODUTOS', x: PAD + 24, y: y + 34, color: GOLD_LIGHT, align: 'left', tracking: 2 });
    font(ctx, '700', 26, "'Cinzel', Georgia, serif");
    ops.push({ t: 'text', text: order.totalLabel, x: W - PAD - 24, y: y + 37, color: '#FFFFFF', align: 'right' });
    y += 56 + 6;
    ops.push({ t: 'rect', x: PAD, y, w: innerW, h: 3, color: GOLD });

    /* ---- Observações ---- */
    if (order.notes) {
      y += 34;
      font(ctx, '600', 11, null);
      ops.push({ t: 'text', text: 'OBSERVAÇÕES', x: PAD, y, color: GOLD_DARK, align: 'left', tracking: 2 });
      y += 20;
      font(ctx, '400', 12.5, null);
      wrapLines(ctx, order.notes, innerW).forEach(ln => {
        ops.push({ t: 'text', text: ln, x: PAD, y, color: INK, align: 'left' });
        y += 18;
      });
    }

    /* ---- Rodapé ---- */
    y += 40;
    const footerH = 118;
    ops.push({ t: 'rect', x: 0, y, w: W, h: footerH, color: BLACK });
    ops.push({ t: 'rect', x: 0, y, w: W, h: 3, color: GOLD });

    font(ctx, '700', 21, "'Cinzel', Georgia, serif");
    const thanks = AppDB.getState().content.receiptFooter || 'OBRIGADO PELA PREFERÊNCIA!';
    ops.push({ t: 'text', text: thanks, x: W / 2, y: y + 46, color: GOLD_LIGHT, align: 'center' });
    font(ctx, '400', 12, null);
    ops.push({ t: 'text', text: 'Julio Barbearia Premium – Estilo e excelência em cada detalhe.', x: W / 2, y: y + 70, color: '#D1D1D1', align: 'center' });
    font(ctx, '400', 10.5, null);
    ops.push({ t: 'text', text: AppDB.getState().settings.address, x: W / 2, y: y + 92, color: '#8A8A8A', align: 'center' });

    y += footerH + 26;
    return { height: Math.ceil(y), ops };
  }

  function drawOps(ctx, ops, logoImg) {
    ops.forEach(op => {
      if (op.t === 'rect') {
        ctx.fillStyle = op.color;
        ctx.fillRect(op.x, op.y, op.w, op.h);
      } else if (op.t === 'line') {
        ctx.save();
        ctx.strokeStyle = op.faint ? 'rgba(0,0,0,.12)' : GOLD;
        ctx.lineWidth = op.faint ? 1 : 1.5;
        if (op.dashed) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(PAD, op.y);
        ctx.lineTo(W - PAD, op.y);
        ctx.stroke();
        ctx.restore();
      } else if (op.t === 'sectionTitle') {
        ctx.save();
        ctx.fillStyle = GOLD;
        font(ctx, '700', 13, "'Cinzel', Georgia, serif");
        ctx.fillText(op.text, PAD, op.y);
        const w = ctx.measureText(op.text).width;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD + w + 16, op.y - 5);
        ctx.lineTo(W - PAD, op.y - 5);
        ctx.stroke();
        ctx.restore();
      } else if (op.t === 'text') {
        ctx.save();
        ctx.fillStyle = op.color;
        ctx.textAlign = op.align || 'left';
        ctx.textBaseline = 'alphabetic';
        font(ctx, op.weight || '400', op.size || 13, op.family);
        if (op.tracking) {
          // letterSpacing via canvas (suportado na maioria dos navegadores modernos)
          try { ctx.letterSpacing = op.tracking + 'px'; } catch (e) {}
        }
        ctx.fillText(op.text, op.x, op.y);
        try { ctx.letterSpacing = '0px'; } catch (e) {}
        ctx.restore();
      } else if (op.t === 'logo' && logoImg) {
        try {
          ctx.drawImage(logoImg, op.x, op.y, op.w, op.h);
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 1;
          ctx.strokeRect(op.x + .5, op.y + .5, op.w, op.h);
        } catch (e) {}
      }
    });
  }

  function loadImg(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function generate(order) {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) {}
    }
    const settings = AppDB.getState().settings;
    const logoImg = await loadImg(settings.logoSocial || settings.logo);
    const mCtx = measureCtx();
    const { height, ops } = layout(order, mCtx);

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, height);
    drawOps(ctx, ops, logoImg);

    return canvas;
  }

  /* ---------------- Modal ---------------- */
  async function show(order) {
    currentOrder = order;
    const view = document.getElementById('receiptView');
    const hint = document.getElementById('receiptHint');
    hint.hidden = true;
    view.innerHTML = '<div style="padding:2rem;text-align:center;color:#666">Gerando comprovante...</div>';
    openModal('receiptModal');

    try {
      const canvas = await generate(order);
      currentDataURL = canvas.toDataURL('image/png');
      view.innerHTML = '';
      const img = document.createElement('img');
      img.src = currentDataURL;
      img.alt = `Comprovante ${order.number} - Julio Barbearia Premium`;
      view.appendChild(img);

      const printArea = document.getElementById('printArea');
      printArea.innerHTML = `<img src="${currentDataURL}" alt="Comprovante ${order.number}">`;
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div style="padding:2rem;text-align:center;color:#a33">Não foi possível gerar o comprovante neste navegador.</div>';
      toast('Erro ao gerar o comprovante.', 'error');
    }
  }

  function dataURLtoBlob(dataURL) {
    const [head, body] = dataURL.split(',');
    const mime = head.match(/:(.*?);/)[1];
    const bin = atob(body);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function download() {
    if (!currentDataURL || !currentOrder) return;
    const a = document.createElement('a');
    a.href = currentDataURL;
    a.download = `comprovante-${currentOrder.number}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Imagem PNG gerada para download.');
  }

  function print() {
    if (!currentDataURL || !currentOrder) return;
    const printArea = document.getElementById('printArea');
    printArea.innerHTML = `<img src="${currentDataURL}" alt="Comprovante ${currentOrder.number}">`;
    window.print();
  }

  async function share() {
    if (!currentOrder) return;
    const settings = AppDB.getState().settings;
    const message = WhatsApp.orderMessage(currentOrder);
    const hint = document.getElementById('receiptHint');
    const file = currentDataURL ? new File([dataURLtoBlob(currentDataURL)], `comprovante-${currentOrder.number}.png`, { type: 'image/png' }) : null;

    // 1) Web Share API com anexo de arquivo
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Pedido ${currentOrder.number}`, text: message });
        hint.hidden = false;
        hint.textContent = 'Comprovante compartilhado com sucesso. Confirme o envio no WhatsApp.';
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return; // usuário cancelou
        // continua para o modo alternativo
      }
    }

    // 2) Modo alternativo: baixa o PNG e abre o WhatsApp com a mensagem
    download();
    WhatsApp.open(settings.whatsapp, message);
    hint.hidden = false;
    hint.textContent = 'Seu navegador não permite anexar arquivos automaticamente. O comprovante foi baixado como PNG — anexe a imagem na conversa do WhatsApp. A mensagem do pedido já foi aberta.';
  }

  function bind() {
    const dl = document.getElementById('downloadReceiptBtn');
    const pr = document.getElementById('printReceiptBtn');
    const sh = document.getElementById('shareReceiptBtn');
    const cl = document.getElementById('closeReceiptBtn');
    if (dl) dl.addEventListener('click', download);
    if (pr) pr.addEventListener('click', print);
    if (sh) sh.addEventListener('click', share);
    if (cl) cl.addEventListener('click', () => closeModal('receiptModal'));
  }

  return { show, generate, download, print, share, bind, get current() { return currentOrder; } };
})();
