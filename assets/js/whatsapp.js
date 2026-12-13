/* ============================================================
   JULIO BARBEARIA PREMIUM — whatsapp.js
   Montagem e abertura de conversas no WhatsApp da empresa.
   ============================================================ */

const WhatsApp = (function () {
  'use strict';

  /** Normaliza qualquer formato para o padrão internacional 55DDDNUMERO */
  function normalizeNumber(raw) {
    if (!raw) return '';
    let digits = String(raw).replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length <= 11) digits = '55' + digits;   // (14) 99824-2042
    if (digits.length === 13 && !digits.startsWith('55')) digits = '55' + digits;
    // remove eventuais 55 duplicados
    if (digits.length > 13 && digits.startsWith('5555')) digits = digits.slice(2);
    return digits;
  }

  function link(number, message) {
    const n = normalizeNumber(number);
    const base = n ? `https://wa.me/${n}` : 'https://wa.me/';
    return message ? `${base}?text=${encodeURIComponent(message)}` : base;
  }

  function open(number, message) {
    const url = link(number, message);
    window.open(url, '_blank', 'noopener');
    return url;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  /* ---------- Mensagem de agendamento ---------- */
  function scheduleMessage(data, settings) {
    const lines = [
      `*AGENDAMENTO — ${settings.companyName}*`,
      '─────────────────',
      `*Nome:* ${data.name}`,
      `*Telefone:* ${data.phone}`,
      `*Serviço:* ${data.service}`
    ];
    if (data.professional) lines.push(`*Profissional:* ${data.professional}`);
    lines.push(`*Data:* ${fmtDate(data.date)}`);
    lines.push(`*Horário:* ${data.time}`);
    if (data.notes) lines.push(`*Observações:* ${data.notes}`);
    lines.push('─────────────────');
    lines.push('Gostaria de confirmar este horário. Aguardo retorno! 📅');
    return lines.join('\n');
  }

  /* ---------- Mensagem de pedido ---------- */
  function orderMessage(order) {
    const s = order;
    const lines = [
      `*NOVO PEDIDO — ${s.companyName}*`,
      `*Pedido:* ${s.number}`,
      `*Data:* ${s.dateLabel}`,
      '─────────────────',
      `*Cliente:* ${s.customerName}`,
      `*Telefone:* ${s.customerPhone}`,
      `*Recebimento:* ${s.deliveryType === 'delivery' ? 'Delivery' : 'Retirada no estabelecimento'}`
    ];

    if (s.deliveryType === 'delivery') {
      lines.push(`*Endereço:* ${s.address || '-'}`);
      if (s.complement) lines.push(`*Complemento:* ${s.complement}`);
      if (s.district) lines.push(`*Bairro:* ${s.district}`);
      if (s.reference) lines.push(`*Referência:* ${s.reference}`);
      lines.push(`*Taxa de entrega:* ${s.deliveryFee}`);
    }

    lines.push('─────────────────', '*PRODUTOS*');
    s.items.forEach(i => {
      lines.push(`• ${i.qty}x ${i.name} — ${i.unitLabel} = ${i.totalLabel}`);
    });

    lines.push('─────────────────');
    lines.push(`*Subtotal dos produtos:* ${s.totalLabel}`);
    if (s.deliveryType === 'delivery') lines.push(`*Taxa de entrega:* ${s.deliveryFee}`);
    lines.push(`*Forma de pagamento:* ${s.payment}`);
    if (s.payment === 'PIX' && s.pixInstructions) lines.push(`*PIX:* ${s.pixInstructions}`);
    if (s.changeForLabel) {
      lines.push(`*Troco para:* ${s.changeForLabel}`);
      if (s.changeEstimateLabel) lines.push(`*Troco estimado:* ${s.changeEstimateLabel}`);
    }
    if (s.notes) lines.push(`*Observações:* ${s.notes}`);
    lines.push('─────────────────');
    lines.push('Comprovante gerado no site. Obrigado pela preferência! 🙏');
    return lines.join('\n');
  }

  return { normalizeNumber, link, open, scheduleMessage, orderMessage, fmtDate };
})();
