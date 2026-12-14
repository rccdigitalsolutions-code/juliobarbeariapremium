/* ============================================================
   JULIO BARBEARIA PREMIUM — database.js
   Persistência híbrida: Supabase (nuvem) + IndexedDB (cache local)
   + localStorage (carrinho e sessão administrativa).
   ============================================================ */

const AppDB = (function () {
  'use strict';

  const DB_NAME = 'julio_barbearia_premium';
  const DB_VERSION = 1;
  const STORE_STATE = 'state';
  const STORE_ORDERS = 'orders';
  const STATE_KEY = 'app';
  const LS_CART = 'jbp_cart';
  const LS_SESSION = 'jbp_admin_session';

  const SUPABASE_TABLE = 'site_conteudo';
  const SUPABASE_ROW_ID = 1;
  const SUPABASE_BUCKET = 'imagens';

  const ADDRESS_OFFICIAL = 'R. João Passos, 79 - Centro, Botucatu - SP, 18600-040';

  /* ---------------- Estado padrão ---------------- */
  const DEFAULT_STATE = {
    version: 1,
    settings: {
      companyName: 'Julio Barbearia Premium',
      shortName: 'JULIO BARBEARIA',
      logo: 'assets/images/logo/Logo_Julio_Barbearia_Premium_Transp.png',
      logoSocial: 'assets/images/logo/Logo_Julio_Barbearia_Premium.png',
      phone: '(14) 99824-2042',
      whatsapp: '(14) 99824-2042',
      address: ADDRESS_OFFICIAL,
      hours: '',
      instagram: 'https://www.instagram.com/juliobarbeariapremium/',
      facebook: 'https://www.facebook.com/juliocabeleireirosbotucatu/?locale=pt_BR',
      mapsLink: 'https://maps.app.goo.gl/uqeH1EfjWpZbacx27',
      mapsEmbed: 'https://www.google.com/maps?q=R.%20Jo%C3%A3o%20Passos%2C%2079%20-%20Centro%2C%20Botucatu%20-%20SP%2C%2018600-040&output=embed',
      pix: { holder: '', key: '', instructions: '' },
      deliveryFeeText: 'A COMBINAR COM A EMPRESA.',
      googleRating: '',
      googleReviewCount: '',
      orderSeq: 0
    },
    credentials: { user: 'admin', password: 'Julio@2026!' },
    content: {
      heroBrand: 'JULIO BARBEARIA PREMIUM',
      heroTitle: 'MAIS QUE UM CORTE.\nUMA EXPERIÊNCIA EXCLUSIVA.',
      heroText: 'Tradição, estilo e excelência em cada detalhe.',
      aboutTitle: 'TRADIÇÃO, ESTILO E PERSONALIDADE.',
      aboutP1: 'Na Julio Barbearia Premium, cada atendimento é pensado para valorizar seu estilo e sua personalidade.',
      aboutP2: 'Unimos técnica, dedicação e atenção aos detalhes para proporcionar uma experiência diferenciada em cuidados masculinos.',
      aboutP3: 'Mais do que um corte de cabelo, oferecemos cuidado, confiança e qualidade em cada atendimento.',
      aboutImage: 'assets/images/logo/Logo_Julio_Barbearia_Premium.png',
      galleryTitle: 'NOSSO ESPAÇO – CONHEÇA A JULIO BARBEARIA PREMIUM',
      reviewsTitle: 'QUEM CONHECE, RECOMENDA.',
      ctaTitle: 'SEU ESTILO MERECE O MELHOR.',
      ctaText: 'Agende seu horário e venha viver uma experiência diferenciada.',
      footerAbout: 'Mais que um corte. Uma experiência exclusiva. Tradição, estilo e excelência em cada detalhe.',
      receiptFooter: 'OBRIGADO PELA PREFERÊNCIA!',
      differentials: [
        { icon: 'user', title: 'Atendimento personalizado', text: 'Cada cliente recebe atenção exclusiva do início ao fim.' },
        { icon: 'scissors', title: 'Profissionais especializados', text: 'Equipe com técnica, experiência e cuidado em cada detalhe.' },
        { icon: 'sparkle', title: 'Produtos de qualidade', text: 'Utilizamos produtos selecionados para o melhor resultado.' },
        { icon: 'chair', title: 'Ambiente confortável e moderno', text: 'Um espaço pensado para o seu conforto e relaxamento.' }
      ]
    },
    banners: [
      {
        id: 'banner-1',
        active: true,
        order: 0,
        image: '',
        brand: 'JULIO BARBEARIA PREMIUM',
        title: 'MAIS QUE UM CORTE.\nUMA EXPERIÊNCIA EXCLUSIVA.',
        text: 'Tradição, estilo e excelência em cada detalhe.',
        btn1Label: 'CONHEÇA NOSSOS SERVIÇOS',
        btn1Link: '#servicos',
        btn2Label: 'AGENDE SEU HORÁRIO',
        btn2Link: 'schedule',
        badgeTitle: 'PREMIUM',
        badgeText: 'Botucatu - SP'
      }
    ],
    services: [
      { id: 'sv-1', order: 0, active: true,  name: 'Corte de Cabelo Masculino', category: 'Cabelo',  price: '', duration: '', image: '', icon: 'scissors', description: 'Corte masculino executado com técnica, acabamento preciso e atenção ao seu estilo.' },
      { id: 'sv-2', order: 1, active: true,  name: 'Degradê',                  category: 'Cabelo',  price: '', duration: '', image: '', icon: 'razor',    description: 'Transição suave e precisa nas laterais, com acabamento impecável.' },
      { id: 'sv-3', order: 2, active: true,  name: 'Corte Tradicional',        category: 'Cabelo',  price: '', duration: '', image: '', icon: 'scissors', description: 'Clássico e elegante, um corte tradicional com acabamento refinado.' },
      { id: 'sv-4', order: 3, active: true,  name: 'Corte Infantil',           category: 'Infantil',price: '', duration: '', image: '', icon: 'scissors', description: 'Corte infantil com cuidado, paciência e conforto para as crianças.' },
      { id: 'sv-5', order: 4, active: true,  name: 'Barba e Acabamento',       category: 'Barba',   price: '', duration: '', image: '', icon: 'beard',    description: 'Barba desenhada, toalha quente e acabamento preciso para valorizar o rosto.' },
      { id: 'sv-6', order: 5, active: true,  name: 'Corte + Barba',            category: 'Combos',  price: '', duration: '', image: '', icon: 'sparkle',  description: 'A combinação completa: corte de cabelo e barba em um único atendimento.' },
      { id: 'sv-7', order: 6, active: true,  name: 'Sobrancelha',              category: 'Rosto',   price: '', duration: '', image: '', icon: 'sparkle',  description: 'Design de sobrancelha com acabamento discreto e natural.' },
      { id: 'sv-8', order: 7, active: true,  name: 'Pigmentação',              category: 'Rosto',   price: '', duration: '', image: '', icon: 'drop',     description: 'Pigmentação para barba e cabelo com aparência natural e uniforme.' },
      { id: 'sv-9', order: 8, active: true,  name: 'Tratamentos Capilares',    category: 'Cuidados',price: '', duration: '', image: '', icon: 'drop',     description: 'Tratamentos para cuidar da saúde e do aspecto dos seus cabelos.' }
    ],
    professionals: [],
    products: [],
    categories: ['Pomadas modeladoras', 'Shampoos', 'Condicionadores', 'Óleos para barba', 'Produtos para finalização', 'Kits masculinos', 'Acessórios'],
    media: [],
    gallery: [],
    reviews: []
  };

  /* ---------------- IndexedDB ---------------- */
  let _db = null;

  function open() {
    return new Promise((resolve, reject) => {
      if (_db) return resolve(_db);
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB não suportada neste navegador.'));
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) db.createObjectStore(STORE_STATE);
        if (!db.objectStoreNames.contains(STORE_ORDERS)) {
          const os = db.createObjectStore(STORE_ORDERS, { keyPath: 'id' });
          os.createIndex('createdAt', 'createdAt');
        }
      };
      req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
      req.onerror = (e) => reject(e.target.error || new Error('Falha ao abrir o banco de dados.'));
      req.onblocked = () => reject(new Error('Banco de dados bloqueado por outra aba.'));
    });
  }

  function reqToPromise(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /* ---------------- Supabase Helpers ---------------- */
  function getSupabase() {
    return window.supabaseClient || null;
  }

  async function loadFromCloud() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      const { data, error } = await sb
        .from(SUPABASE_TABLE)
        .select('dados')
        .eq('id', SUPABASE_ROW_ID)
        .maybeSingle();

      if (error) {
        console.warn('Aviso ao ler Supabase:', error.message);
        return null;
      }
      return data && data.dados ? data.dados : null;
    } catch (e) {
      console.warn('Falha de conexão com Supabase:', e);
      return null;
    }
  }

  async function saveToCloud(stateObj) {
    const sb = getSupabase();
    if (!sb) return false;
    try {
      const { error } = await sb
        .from(SUPABASE_TABLE)
        .upsert({
          id: SUPABASE_ROW_ID,
          dados: stateObj,
          atualizado_em: new Date().toISOString()
        });

      if (error) {
        console.error('Erro ao salvar no Supabase:', error.message);
        alert('Atenção: as alterações foram salvas localmente, mas falharam ao sincronizar com a nuvem: ' + error.message);
        return false;
      }
      return true;
    } catch (e) {
      console.error('Erro de rede ao salvar no Supabase:', e);
      return false;
    }
  }

  async function uploadImage(file) {
    const sb = getSupabase();
    if (!sb) throw new Error('Cliente Supabase não inicializado.');
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${Date.now()}-${safeName}`;

    const { error } = await sb.storage
      .from(SUPABASE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false });

    if (error) throw error;

    const { data } = sb.storage
      .from(SUPABASE_BUCKET)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  /* ---------------- Estado ---------------- */
  let _state = null;

  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function mergeDefaults(def, saved) {
    if (Array.isArray(def)) return Array.isArray(saved) ? saved : deepClone(def);
    if (def && typeof def === 'object') {
      const out = {};
      Object.keys(def).forEach(k => { out[k] = mergeDefaults(def[k], saved ? saved[k] : undefined); });
      if (saved && typeof saved === 'object') {
        Object.keys(saved).forEach(k => { if (!(k in out)) out[k] = saved[k]; });
      }
      return out;
    }
    return saved === undefined || saved === null ? def : saved;
  }

  async function saveLocalCache() {
    if (!_state) return;
    try {
      await open();
      const os = _db.transaction(STORE_STATE, 'readwrite').objectStore(STORE_STATE);
      await reqToPromise(os.put(_state, STATE_KEY));
    } catch (e) {
      console.warn('Cache local indisponível:', e);
    }
  }

  async function load() {
    // 1. Tenta carregar primeiro da nuvem (Supabase)
    let saved = await loadFromCloud();

    // 2. Se não houver nada na nuvem ainda, busca no cache local (IndexedDB)
    if (!saved) {
      try {
        await open();
        const os = _db.transaction(STORE_STATE, 'readonly').objectStore(STORE_STATE);
        saved = await reqToPromise(os.get(STATE_KEY));
      } catch (e) {
        saved = null;
      }
    }

    _state = saved ? mergeDefaults(DEFAULT_STATE, saved) : deepClone(DEFAULT_STATE);

    // Atualiza o cache local com a versão mais recente
    await saveLocalCache();
    return _state;
  }

  async function save() {
    if (!_state) throw new Error('Estado não carregado.');
    await saveLocalCache();
    await saveToCloud(_state);
    return true;
  }

  function getState() {
    if (!_state) throw new Error('Estado não carregado. Chame AppDB.load() primeiro.');
    return _state;
  }

  function setState(newState) {
    _state = mergeDefaults(DEFAULT_STATE, newState);
    return _state;
  }

  function defaults() { return deepClone(DEFAULT_STATE); }

  /* ---------------- Pedidos ---------------- */
  async function addOrder(order) {
    await open();
    const os = _db.transaction(STORE_ORDERS, 'readwrite').objectStore(STORE_ORDERS);
    await reqToPromise(os.put(order));
    return order;
  }

  async function getOrders() {
    await open();
    const os = _db.transaction(STORE_ORDERS, 'readonly').objectStore(STORE_ORDERS);
    const all = await reqToPromise(os.getAll());
    return (all || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  async function deleteOrder(id) {
    await open();
    const os = _db.transaction(STORE_ORDERS, 'readwrite').objectStore(STORE_ORDERS);
    await reqToPromise(os.delete(id));
    return true;
  }

  async function nextOrderNumber() {
    const s = getState();
    s.settings.orderSeq = (Number(s.settings.orderSeq) || 0) + 1;
    await save();
    const seq = String(s.settings.orderSeq).padStart(4, '0');
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `JB-${ymd}-${seq}`;
  }

  /* ---------------- localStorage ---------------- */
  function lsGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) {
      console.error('Falha ao gravar no localStorage:', e);
      return false;
    }
  }

  function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }

  function storageInfo() {
    let used = 0;
    try {
      used = Object.keys(localStorage).reduce((acc, k) => acc + (localStorage.getItem(k) || '').length, 0);
    } catch (e) {}
    return { localUsedKB: Math.round(used / 1024) };
  }

  return {
    DB_NAME, DB_VERSION, ADDRESS_OFFICIAL, LS_CART, LS_SESSION,
    DEFAULT_STATE,
    open, load, save, getState, setState, defaults, uploadImage,
    addOrder, getOrders, deleteOrder, nextOrderNumber,
    lsGet, lsSet, lsDel, storageInfo
  };
})();