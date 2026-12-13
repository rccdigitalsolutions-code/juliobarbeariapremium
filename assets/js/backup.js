/* ============================================================
   JULIO BARBEARIA PREMIUM — backup.js
   Exportação e importação completa do site em arquivo .JSON.
   Imagens enviadas por upload viajam em Base64; imagens por URL
   preservam o respectivo endereço.
   ============================================================ */

const Backup = (function () {
  'use strict';

  const SCHEMA = 'julio-barbearia-premium-backup';
  const SCHEMA_VERSION = 1;

  /* ---------------- Exportar ---------------- */
  async function build() {
    const state = AppDB.getState();
    const orders = await AppDB.getOrders();
    return {
      schema: SCHEMA,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      site: 'Julio Barbearia Premium',
      state: JSON.parse(JSON.stringify(state)),
      orders: orders
    };
  }

  async function toJSON(pretty) {
    const data = await build();
    return JSON.stringify(data, null, pretty === false ? 0 : 2);
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function exportFile() {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    const text = await toJSON();
    download(`backup-julio-barbearia-${stamp}.json`, text);
    return text;
  }

  /* ---------------- Validação ---------------- */
  function validate(data) {
    const errors = [];
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, errors: ['O arquivo não contém um objeto JSON válido.'] };
    }
    if (data.schema !== SCHEMA && !(data.state && data.state.settings)) {
      errors.push('Arquivo não reconhecido: estrutura de backup inválida.');
    }
    const st = data.state || data; // aceita também o estado puro
    if (!st.settings || typeof st.settings !== 'object') errors.push('Campo "settings" ausente ou inválido.');
    if (!Array.isArray(st.banners)) errors.push('Campo "banners" deve ser uma lista.');
    if (!Array.isArray(st.services)) errors.push('Campo "services" deve ser uma lista.');
    if (!Array.isArray(st.products)) errors.push('Campo "products" deve ser uma lista.');
    if (!Array.isArray(st.gallery)) errors.push('Campo "gallery" deve ser uma lista.');
    if (!Array.isArray(st.reviews)) errors.push('Campo "reviews" deve ser uma lista.');
    if (st.credentials && typeof st.credentials !== 'object') errors.push('Campo "credentials" inválido.');
    if (data.orders !== undefined && !Array.isArray(data.orders)) errors.push('Campo "orders" deve ser uma lista.');
    return { ok: errors.length === 0, errors, state: st };
  }

  /* ---------------- Importar ---------------- */
  async function parseFile(file) {
    const text = await file.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('O arquivo não é um JSON válido. Verifique se o arquivo não está corrompido.');
    }
    const check = validate(data);
    if (!check.ok) throw new Error('Backup inválido:\n• ' + check.errors.join('\n• '));
    return { data, state: check.state };
  }

  async function apply(parsed, options) {
    const opts = options || {};

    if (opts.preserve) {
      try {
        await exportFile();
      } catch (e) {
        console.warn('Não foi possível preservar o backup automático:', e);
      }
    }

    // Substituição completa do estado (defaults servem de base para campos ausentes)
    AppDB.setState(parsed.state);

    // Restaura pedidos quando presentes
    if (Array.isArray(parsed.data.orders) && opts.restoreOrders) {
      for (const o of parsed.data.orders) {
        try { await AppDB.addOrder(o); } catch (e) { console.warn('Pedido ignorado:', o && o.id, e); }
      }
    }

    await AppDB.save();
    return true;
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
      fr.readAsText(file);
    });
  }

  return { SCHEMA, SCHEMA_VERSION, build, toJSON, exportFile, download, validate, parseFile, apply, readFile };
})();
