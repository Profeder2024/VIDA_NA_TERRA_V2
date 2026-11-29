(() => {
  "use strict";

  // =========================================================================
  // 1. CONFIGURAÇÃO DO FIREBASE (Projeto: vida-na-terra-babylon3d)
  // =========================================================================
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCS2fCO5E-CEM0RTGuykwGPQc5Pe3eP-O0",
    authDomain: "vida-na-terra-babylon3d.firebaseapp.com",
    projectId: "vida-na-terra-babylon3d",
    storageBucket: "vida-na-terra-babylon3d.firebasestorage.app",
    messagingSenderId: "378879110267",
    appId: "1:378879110267:web:708b417b89aaa686e306de",
    measurementId: "G-RMYK0XPQDD"
  };

  let auth = null;
  let db = null;
  let rtdb = null;
  let firebaseReady = false;

  try {
    if (typeof firebase !== "undefined" && FIREBASE_CONFIG.apiKey) {
      if (!firebase.apps.length) {
        firebase.initializeApp(FIREBASE_CONFIG);
      }
      auth = firebase.auth();
      db = firebase.firestore();
      if (typeof firebase.database === "function") {
        rtdb = firebase.database();
      }
      firebaseReady = true;
    }
  } catch (err) {
    console.warn("Firebase rodando em modo offline:", err);
  }

  let started = false;
  let currentUser = null;
  let currentRoomId = null;
  let currentRoomName = "";
  const welcomeScreen = document.getElementById("welcome");

  function notify(text) {
    const msg = document.getElementById("message");
    if (!msg) return;
    msg.textContent = text;
    msg.classList.add("show");
    clearTimeout(msg._timer);
    msg._timer = setTimeout(() => msg.classList.remove("show"), 4600);
  }

  // =========================================================================
  // 2. CATÁLOGOS DE AVATARES (3 MULHERES + 3 HOMENS), ROUPAS, PETS E PRÉDIOS
  // =========================================================================
  const AVATAR_PRESETS = [
    { id: 1, gender: "F", name: "Sofia (Urbana)", skin: "#f1c27d", hair: "#2c1e16", hairStyle: "long", shirt: "#0284c7", pants: "#1e293b" },
    { id: 2, gender: "F", name: "Amina (Afro)", skin: "#6f452c", hair: "#111827", hairStyle: "afro", shirt: "#ea580c", pants: "#334155" },
    { id: 3, gender: "F", name: "Clara (Esportiva)", skin: "#e0ac69", hair: "#eab308", hairStyle: "bun", shirt: "#10b981", pants: "#0f172a" },
    { id: 4, gender: "M", name: "Lucas (Clássico)", skin: "#c68642", hair: "#3b2314", hairStyle: "short", shirt: "#2563eb", pants: "#1e293b" },
    { id: 5, gender: "M", name: "Mateus (Black)", skin: "#5c3824", hair: "#09090b", hairStyle: "afro", shirt: "#eab308", pants: "#1e3a8a" },
    { id: 6, gender: "M", name: "Gabriel (Jovem)", skin: "#f5cba7", hair: "#9a3412", hairStyle: "short", shirt: "#7c3aed", pants: "#334155" }
  ];

  const CLOTHING_CATALOG = [
    { id: "casual", name: "Conjunto Casual Urbano", price: 140, shirt: "#2563eb", pants: "#1e293b", formal: false, lifeBonus: 6 },
    { id: "esporte", name: "Agasalho Esportivo Pro", price: 180, shirt: "#10b981", pants: "#0f172a", formal: false, lifeBonus: 8 },
    { id: "executivo", name: "Terno / Tailleur Executivo", price: 320, shirt: "#0f172a", pants: "#1e293b", formal: true, lifeBonus: 12 },
    { id: "gala", name: "Traje Social Elegance", price: 420, shirt: "#7c3aed", pants: "#09090b", formal: true, lifeBonus: 15 }
  ];

  const PET_CATALOG = [
    { id: "dog_caramelo", name: "Cachorro Caramelo", color: "#d97706", price: 250 },
    { id: "dog_pastor", name: "Cachorro Pastor", color: "#451a03", price: 320 },
    { id: "cat_rajado", name: "Gato Rajado", color: "#94a3b8", price: 220 }
  ];

  const GAME_CONFIG = {
    initialMoney: 1000,
    initialLife: 80,
    initialEconPoints: 10,
    worldLimit: 72,
    requiredSchoolDays: 25,
    targetSurvivedDays: 12
  };

  const MATERIALS_CATALOG = {
    tijolo: { id: "tijolo", key: "1", name: "Bloco de Tijolo", price: 60, color: "#c2410c", height: 1.0, width: 1.0, depth: 1.0, stackable: true, lifeBonus: 1 },
    telha:  { id: "telha",  key: "2", name: "Bloco de Telha",  price: 75, color: "#7f1d1d", height: 0.65, width: 1.06, depth: 1.06, stackable: true, lifeBonus: 1 },
    porta:  { id: "porta",  key: "3", name: "Porta de Madeira",price: 150, color: "#451a03", height: 2.0, width: 0.95, depth: 0.25, stackable: false, lifeBonus: 3 },
    janela: { id: "janela", key: "4", name: "Janela de Vidro", price: 120, color: "#38bdf8", height: 1.0, width: 0.95, depth: 0.25, stackable: true, lifeBonus: 2 },
    cerca:  { id: "cerca",  key: "5", name: "Cerca de Segurança", price: 50, color: "#a16207", height: 1.15, width: 1.0, depth: 0.22, stackable: false, lifeBonus: 2 },
    grama:  { id: "grama",  key: "6", name: "Tapete de Grama", price: 40, color: "#16a34a", height: 0.16, width: 1.0, depth: 1.0, stackable: false, lifeBonus: 1 },
    tinta:  { id: "tinta",  key: "7", name: "Pincel / Tinta",  price: 80, color: "#3b82f6", isPaint: true }
  };

  const FURNITURE_CATALOG = {
    cama:      { id: "cama",      key: "1", name: "Cama Box Casal",   price: 650,  color: "#6d28d9", width: 1.5, height: 0.55, depth: 2.0, lifeBonus: 4 },
    sofa:      { id: "sofa",      key: "2", name: "Sofá 3 Lugares",   price: 850,  color: "#0284c7", width: 2.0, height: 0.75, depth: 0.9, lifeBonus: 3 },
    mesa:      { id: "mesa",      key: "3", name: "Mesa de Jantar",   price: 480,  color: "#92400e", width: 1.4, height: 0.78, depth: 1.0, lifeBonus: 2 },
    geladeira: { id: "geladeira", key: "4", name: "Geladeira Duplex", price: 1200, color: "#e2e8f0", width: 0.85, height: 1.85, depth: 0.85, lifeBonus: 4 },
    fogao:     { id: "fogao",     key: "5", name: "Fogão 4 Bocas",    price: 550,  color: "#cbd5e1", width: 0.8, height: 0.9, depth: 0.8, lifeBonus: 3 },
    tv:        { id: "tv",        key: "6", name: "TV Smart 50 pol.", price: 950,  color: "#0f172a", width: 1.3, height: 0.95, depth: 0.35, lifeBonus: 3 }
  };

  const PAINT_COLORS = [
    { name: "Azul Celeste", hex: "#2563eb" },
    { name: "Amarelo Solar", hex: "#eab308" },
    { name: "Branco Neve", hex: "#f8fafc" },
    { name: "Verde Esmeralda", hex: "#10b981" },
    { name: "Terracota", hex: "#ea580c" }
  ];

  const BOOK_TITLES = [
    "O Pequeno Príncipe",
    "Manual de Educação Financeira",
    "História da Tecnologia & Computação",
    "Ecologia e Sustentabilidade Urbana",
    "Aventuras na Ciência"
  ];

  const BUILDINGS = [
    { id: "escola", name: "ESCOLA MUNICIPAL", tag: "25 AULAS & DIPLOMA", x: -16, z: -15, width: 11, depth: 8, height: 5.5, color: "#e6b84c", roofColor: "#2b3a42", description: "Sente-se na carteira escolar, responda aos 3 níveis de quizzes e complete 25 presenças para emitir seu Diploma Oficial!" },
    { id: "mercado", name: "SUPERMERCADO CENTRAL", tag: "COMÉRCIO & MANTIMENTOS", x: 16, z: -15, width: 11, depth: 8, height: 4.5, color: "#d96b43", roofColor: "#334155", description: "Compre cestas de mantimentos, água e ração para seu pet." },
    { id: "restaurante", name: "RESTAURANTE & ÁGUA", tag: "ALIMENTAÇÃO & HIDRATAÇÃO", x: 16, z: 2, width: 9, depth: 7, height: 4.6, color: "#ea580c", roofColor: "#431407", description: "Pague pela sua refeição completa e água mineral pelo menos 1x por dia para não ficar fraco!" },
    { id: "farmacia", name: "FARMÁCIA & DROGARIA", tag: "SAÚDE, ANTIGRIPAL & PET", x: 5, z: 16, width: 8, depth: 7, height: 4.8, color: "#10b981", roofColor: "#064e3b", description: "Compre antigripal contra a nuvem viral, máscara protetora, vitaminas ou trabalhe no balcão!" },
    { id: "roupas", name: "LOJA DE ROUPAS & ESTILO", tag: "MODA, REPARO & EMPREGO", x: -5, z: 16, width: 8, depth: 7, height: 4.8, color: "#ec4899", roofColor: "#831843", description: "Renove roupas velhas/rasgadas, compre trajes executivos ou trabalhe na loja!" },
    { id: "petshop", name: "PET SHOP & ADOÇÃO", tag: "ANIMAIS DE ESTIMAÇÃO", x: 26, z: 14, width: 8, depth: 7, height: 4.6, color: "#f97316", roofColor: "#7c2d12", description: "Adote um cachorro ou gato 3D que acompanha você pela cidade!" },
    { id: "construtora", name: "CONSTRUTORA & ENGENHARIA", tag: "PROFISSÃO CONSTRUTOR & OBRAS", x: 34, z: -6, width: 10, depth: 7, height: 5.2, color: "#eab308", roofColor: "#422006", description: "Registre-se como Construtor(a) Civil para construir nos lotes de colegas mediante pagamento ou trabalhe em obras públicas!" },
    { id: "deposito", name: "DEPÓSITO & CONSTRUÇÃO", tag: "MATERIAIS DE OBRA (INV. 1)", x: 34, z: -18, width: 11, depth: 8, height: 4.8, color: "#f59e0b", roofColor: "#1e293b", description: "Compre tijolos, telhas, portas, janelas, cercas de segurança e tintas para sua casa." },
    { id: "moveis", name: "LOJA DE MÓVEIS & LAR", tag: "EMPREGO & MÓVEIS (INV. 2)", x: 34, z: -32, width: 11, depth: 8, height: 5.0, color: "#9333ea", roofColor: "#3b0764", description: "Trabalhe carregando móveis (2 vagas) ou compre cama, sofá, geladeira e TV!" },
    { id: "carros", name: "CONCESSIONÁRIA & AUTO", tag: "EMPREGO & VEÍCULOS", x: -34, z: -34, width: 12, depth: 8, height: 5.2, color: "#dc2626", roofColor: "#450a0a", description: "Lave carros (2 vagas), venda veículos (2 vagas com Diploma) ou compre seu carro!" },
    { id: "fabrica", name: "FÁBRICA DE ELETRÔNICOS", tag: "INDÚSTRIA (3 VAGAS)", x: -34, z: -18, width: 12, depth: 9, height: 6.0, color: "#475569", roofColor: "#0f172a", description: "Linha de montagem com 3 postos de trabalho simultâneos." },
    { id: "oficina", name: "OFICINA MECÂNICA", tag: "SERVIÇOS AUTOMOTIVOS (2 VAGAS)", x: 16, z: -32, width: 11, depth: 8, height: 4.8, color: "#0284c7", roofColor: "#0f172a", description: "Trabalhe como mecânico(a) trocando pneus (2 vagas disponíveis)." },
    { id: "hotel", name: "HOTEL & POUSADA", tag: "HOSPEDAGEM, REFEIÇÃO & DESCANSO", x: -16, z: -32, width: 10, depth: 8, height: 6.2, color: "#8b5cf6", roofColor: "#1e1b4b", description: "Durma na cama do Hotel (seguro contra o ladrão noturno) ou peça café da manhã completo!" },
    { id: "banco", name: "BANCO & CAIXA 24H", tag: "POUPANÇA, CRÉDITO & CARREIRA (2 VAGAS)", x: 34, z: 25, width: 11, depth: 8, height: 5.8, color: "#0f766e", roofColor: "#134e4a", description: "Guarde dinheiro na Poupança (+3%/dia), peça empréstimo ou trabalhe nos 2 guichês (exige roupa em bom estado)." },
    { id: "escritorio", name: "ESCRITÓRIO ADMINISTRATIVO", tag: "GESTÃO & CONTABILIDADE (2 VAGAS)", x: -34, z: 18, width: 11, depth: 8, height: 5.6, color: "#334155", roofColor: "#0f172a", description: "Trabalhe digitando e carimbando documentos em 2 mesas simultâneas (cargos formais exigem roupa conservada)." },
    { id: "cultura", name: "CENTRO CULTURAL & MÚSICA", tag: "ARTE, VIOLÃO & TEATRO", x: 0, z: 26, width: 11, depth: 7, height: 5.2, color: "#db2777", roofColor: "#831843", description: "Suba ao palco para tocar violão e celebrar a cultura comunitária." },
    { id: "prefeitura", name: "PREFEITURA & ASSISTÊNCIA SOCIAL", tag: "CIDADANIA & CESTA BÁSICA", x: -17, z: 16, width: 10, depth: 8, height: 6, color: "#5b8fb9", roofColor: "#1e293b", description: "Organize seu aluguel ou solicite Cesta Básica gratuita caso tenha perdido todo o dinheiro!" },
    { id: "hospital", name: "UNIDADE DE SAÚDE", tag: "SAÚDE & EMERGÊNCIA", x: 17, z: 25, width: 10, depth: 8, height: 5, color: "#e2e8f0", roofColor: "#b91c1c", description: "Check-up preventivo gratuito ou cura de virose. Atendimento de emergência por desmaio custa R$ 120,00." },
    { id: "igreja", name: "IGREJA & AÇÃO SOCIAL", tag: "FÉ, VALORES & CONVIVÊNCIA", x: -34, z: 2, width: 8, depth: 11, height: 6.5, color: "#f8fafc", roofColor: "#7c2d12", description: "Espaço voluntário de espiritualidade, oração, reflexão e solidariedade comunitária." },
    { id: "esporte", name: "ARENA ESPORTE & LAZER", tag: "ESPORTE & FUTEBOL", x: 34, z: 5, width: 10, depth: 10, height: 0.12, isFlatArena: true, color: "#16a34a", roofColor: "#15803d", description: "Entre em campo livremente para chutar a bola no gol e recuperar sua disposição física!" },
    { id: "fazenda", name: "FAZENDA & AGRICULTURA", tag: "AGRICULTURA (3 VAGAS)", x: 0, z: -32, width: 10, depth: 7, height: 5.0, color: "#b91c1c", roofColor: "#fefce8", description: "Trabalhe capinando nos 3 canteiros disponíveis ou colha hortaliças frescas." }
  ];

  const FOUNTAIN_DRINKER = {
    id: "bebedouro-praca",
    name: "BEBEDOURO PÚBLICO DA PRAÇA",
    tag: "HIDRATAÇÃO GRATUITA",
    x: 0,
    z: -3.2,
    isWaterFountain: true,
    description: "Água potável gratuita para toda a população! Beba água sempre que passar pela praça."
  };

  const BENCHES = [
    { id: "banco-1", name: "BANCO DA PRAÇA (NOROESTE)", tag: "LEITURA & RELAXAMENTO", x: -6.2, z: -6.2, sitAngle: Math.PI / 4, isBench: true, description: "Sente-se à sombra da praça para ler um livro e renovar sua mente." },
    { id: "banco-2", name: "BANCO DA PRAÇA (NORDESTE)", tag: "LEITURA & RELAXAMENTO", x: 6.2, z: -6.2, sitAngle: -Math.PI / 4, isBench: true, description: "Sente-se à sombra da praça para ler um livro e renovar sua mente." },
    { id: "banco-3", name: "BANCO DA PRAÇA (SUDOESTE)", tag: "LEITURA & RELAXAMENTO", x: -6.2, z: 6.2, sitAngle: (3 * Math.PI) / 4, isBench: true, description: "Sente-se à sombra da praça para ler um livro e renovar sua mente." },
    { id: "banco-4", name: "BANCO DA PRAÇA (SUDESTE)", tag: "LEITURA & RELAXAMENTO", x: 6.2, z: 6.2, sitAngle: -(3 * Math.PI) / 4, isBench: true, description: "Sente-se à sombra da praça para ler um livro e renovar sua mente." }
  ];

  const LOTS = [-45, -27, -9, 9, 27, 45].map((lx, idx) => ({
    id: `lote-${idx}`, index: idx, name: `TERRENO GRANDE VILA NOVA #${idx + 1} (14x14m)`, tag: "LOTE RESIDENCIAL AMPLO",
    x: lx, z: 46, width: 14, depth: 14, isLot: true,
    description: "Terreno amplo 14x14m no bairro Vila Nova! Pode ser construído por você ou por um colega Construtor e negociado com a turma."
  }));

  const SCHOOL_QUIZZES = [
    {
      id: "quiz-nivel-1",
      level: "1º NÍVEL • Ensino Fundamental (Requer 8 Presenças)",
      minAttendance: 8,
      question: "Para que a iluminação pública da praça acenda automaticamente ao anoitecer, qual estrutura lógica usamos?",
      options: [
        { text: "Condicional (SE luminosidade menor que 30% ENTÃO ligar_postes)", correct: true },
        { text: "Repetição infinita sem ler o sensor de luz", correct: false },
        { text: "Variável fixa desligada durante toda a noite", correct: false }
      ],
      rewardPoints: 45,
      cert: "Ensino Fundamental Completo"
    },
    {
      id: "quiz-nivel-2",
      level: "2º NÍVEL • Ensino Médio & Finanças (Requer 16 Presenças + 1º Quiz)",
      minAttendance: 16,
      requiresPrev: "quiz-nivel-1",
      question: "Se você guarda R$ 1.000,00 na Poupança rendendo 3% ao dia, quanto ganha de juros no primeiro dia?",
      options: [
        { text: "R$ 30,00 (3% de R$ 1.000,00)", correct: true },
        { text: "R$ 3,00 (apenas 3 reais fixos)", correct: false },
        { text: "R$ 300,00 (30% do valor)", correct: false }
      ],
      rewardPoints: 75,
      cert: "Ensino Médio Completo"
    },
    {
      id: "quiz-nivel-3",
      level: "3º NÍVEL • Formação Técnica & DIPLOMA (Requer 25 Presenças + 2º Quiz)",
      minAttendance: 25,
      requiresPrev: "quiz-nivel-2",
      question: "Em um orçamento sustentável com imprevistos (virose, roupa desgastada, moradia), qual a melhor prática?",
      options: [
        { text: "Manter reserva na Poupança, evitar dívidas caras e priorizar necessidades básicas", correct: true },
        { text: "Gastar todo o saldo em itens supérfluos antes de garantir comida e abrigo", correct: false },
        { text: "Pegar empréstimos sem planejamento de pagamento", correct: false }
      ],
      rewardPoints: 120,
      cert: "Diploma Técnico & Gestão"
    }
  ];

  // =========================================================================
  // 3. ÁUDIO SINTÉTICO (SFX ORIGINAIS PRESERVADOS)
  // =========================================================================
  let audioCtx = null;
  function playTone(freq, duration = 0.15, type = "sine", delay = 0) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
      gain.gain.setValueAtTime(0.07, audioCtx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + delay);
      osc.stop(audioCtx.currentTime + delay + duration);
    } catch (_) {}
  }

  const sfx = {
    coin() { playTone(987, 0.1, "triangle", 0); playTone(1318, 0.2, "triangle", 0.08); },
    build() { playTone(260, 0.08, "square", 0); playTone(390, 0.1, "triangle", 0.05); },
    paint() { playTone(620, 0.1, "sine", 0); playTone(740, 0.12, "sine", 0.06); },
    success() { playTone(523, 0.12, "sine", 0); playTone(659, 0.12, "sine", 0.1); playTone(784, 0.25, "sine", 0.2); },
    heal() { playTone(440, 0.16, "sine", 0); playTone(554, 0.22, "sine", 0.1); },
    drinkWater() { playTone(580, 0.1, "sine", 0); playTone(720, 0.14, "sine", 0.09); playTone(880, 0.18, "sine", 0.18); },
    chime() { playTone(523.25, 0.35, "sine", 0); playTone(659.25, 0.35, "sine", 0.18); playTone(783.99, 0.5, "sine", 0.36); },
    guitarStrum() {
      playTone(164.81, 0.45, "triangle", 0.00);
      playTone(246.94, 0.45, "triangle", 0.05);
      playTone(329.63, 0.45, "triangle", 0.10);
      playTone(392.00, 0.50, "triangle", 0.15);
    },
    washSound() { playTone(480, 0.12, "sine", 0); playTone(640, 0.12, "sine", 0.08); },
    workTick() { playTone(320, 0.06, "square", 0); },
    stamp() { playTone(160, 0.08, "square", 0); playTone(110, 0.1, "triangle", 0.04); },
    typeKey() { playTone(750 + Math.random() * 180, 0.03, "triangle", 0); },
    hoeHit() { playTone(180, 0.09, "triangle", 0); playTone(120, 0.08, "sine", 0.04); },
    kick() { playTone(140, 0.12, "sine", 0); playTone(95, 0.15, "triangle", 0.03); },
    pageTurn() { playTone(720, 0.05, "sine", 0); },
    snore() { playTone(190, 0.25, "sine", 0); playTone(165, 0.3, "sine", 0.25); },
    robbery() { playTone(180, 0.2, "sawtooth", 0); playTone(130, 0.35, "sawtooth", 0.15); },
    ambulance() { playTone(660, 0.22, "sawtooth", 0); playTone(480, 0.25, "sawtooth", 0.22); },
    alert() { playTone(220, 0.18, "sawtooth", 0); },
    petSound() { playTone(660, 0.08, "triangle", 0); playTone(880, 0.12, "triangle", 0.09); }
  };

  // =========================================================================
  // 4. ESTADO DO JOGADOR, CÁLCULO DA NOTA (0-100) E SINCRONIZAÇÃO MULTIPLAYER
  // =========================================================================
  const FIREBASE_COLLECTION = "vida_na_terra_alunos";

  const playerState = {
    uid: "",
    name: "Novo Habitante",
    email: "",
    photoURL: "",
    avatarId: 1,
    shirtColor: "#0284c7",
    pantsColor: "#1e293b",
    clothesDurability: 100,
    isBuilder: false,
    educationLevel: "Estudante (Sem Diploma)",
    schoolAttendance: 0,
    hasDiploma: false,
    diplomaDate: "",
    money: GAME_CONFIG.initialMoney,
    savings: 0,
    loanDebt: 0,
    peerDebt: 0,
    peerCreditorUid: "",
    peerCreditorName: "",
    ateToday: false,
    drankToday: false,
    isWeak: false,
    isSick: false,
    hasMask: false,
    faintCount: 0,
    dayCount: 1,
    sessionsAttended: 1,
    life: GAME_CONFIG.initialLife,
    econPoints: GAME_CONFIG.initialEconPoints,
    hasRentPaid: false,
    hasCar: false,
    ownedLotId: null,
    pet: null,
    inventory: { tijolo: 6, telha: 2, porta: 1, janela: 1, cerca: 6, grama: 4, tinta: 1 },
    furnitureInventory: { cama: 0, sofa: 0, mesa: 0, geladeira: 0, fogao: 0, tv: 0 },
    selectedPaintColor: PAINT_COLORS[0].hex,
    completedMissions: [],
    finalGrade: 0
  };

  let roomWorldState = {
    lots: {},
    stations: {}
  };

  function calculateBalanceIndex() {
    const V = Math.max(1, Math.min(100, playerState.life));
    const P = Math.max(1, Math.min(100, (playerState.econPoints / 500) * 100));
    return Math.round((2 * V * P) / (V + P));
  }

  // Nota Avaliativa de 0 a 100 para o Professor (5 pilares)
  function calculateFinalGrade() {
    // 1. Educação & Evolução Escolar (20 pts)
    const attPts = Math.min(12, (playerState.schoolAttendance / GAME_CONFIG.requiredSchoolDays) * 12);
    const quizPts = Math.min(8, (playerState.completedMissions.length / 3) * 8);
    const eduScore = Math.min(20, attPts + quizPts);

    // 2. Vivência no Jogo: Dias Sobrevividos & Rotina (20 pts)
    const daysPts = Math.min(14, ((playerState.dayCount - 1) / GAME_CONFIG.targetSurvivedDays) * 14);
    const routineBonus = (playerState.ateToday ? 3 : 0) + (playerState.drankToday ? 3 : 0);
    const lifeTimeScore = Math.min(20, daysPts + routineBonus);

    // 3. Saúde, Bem-Estar & Pet (15 pts)
    let healthScore = (playerState.life / 100) * 12;
    if (playerState.isSick) healthScore -= 3;
    healthScore -= Math.min(4, (playerState.faintCount || 0) * 2);
    if (playerState.pet) {
      healthScore += (playerState.pet.fedToday && playerState.pet.healthy) ? 3 : 1;
    } else {
      healthScore += 1.5;
    }
    healthScore = Math.max(0, Math.min(15, healthScore));

    // 4. Finanças & Responsabilidade sem Dívidas (25 pts)
    const netWorth = (playerState.money + playerState.savings) - (playerState.loanDebt + playerState.peerDebt);
    let finScore = Math.max(0, Math.min(20, (netWorth / 3500) * 20));
    if (playerState.loanDebt === 0 && playerState.peerDebt === 0) finScore += 5;
    finScore = Math.max(0, Math.min(25, finScore));

    // 5. Moradia, Bens & Colaboração (20 pts)
    let propScore = 0;
    const myLotData = playerState.ownedLotId ? roomWorldState.lots[playerState.ownedLotId] : null;
    if (myLotData && myLotData.ownerUid === playerState.uid) {
      propScore += 6;
      propScore += Math.min(5, (myLotData.blocks || []).length * 0.35);
      propScore += Math.min(3, (myLotData.furniture || []).length * 0.6);
    } else if (playerState.hasRentPaid) {
      propScore += 4;
    }
    if (playerState.hasCar) propScore += 2;
    propScore += Math.min(4, (playerState.econPoints / 250) * 4);
    propScore = Math.max(0, Math.min(20, propScore));

    const total = Math.round(eduScore + lifeTimeScore + healthScore + finScore + propScore);
    playerState.finalGrade = Math.max(0, Math.min(100, total));
    return {
      total: playerState.finalGrade,
      edu: Math.round(eduScore),
      vivencia: Math.round(lifeTimeScore),
      saude: Math.round(healthScore),
      financas: Math.round(finScore),
      moradia: Math.round(propScore)
    };
  }

  let firebaseSyncTimer = null;
  function saveProgress() {
    if (!firebaseReady || !db || !currentUser || !currentRoomId) return;
    const breakdown = calculateFinalGrade();
    const docId = `${currentRoomId}_${currentUser.uid}`;
    const payload = {
      ...playerState,
      id: docId,
      roomId: currentRoomId,
      roomName: currentRoomName,
      balanceIndex: calculateBalanceIndex(),
      gradeBreakdown: breakdown,
      updatedAt: new Date().toISOString()
    };

    clearTimeout(firebaseSyncTimer);
    firebaseSyncTimer = setTimeout(() => {
      db.collection(FIREBASE_COLLECTION).doc(docId).set(payload, { merge: true })
        .then(() => {
          const cloudEl = document.getElementById("hud-cloud-status");
          if (cloudEl) {
            cloudEl.textContent = "☁️ Firebase: Sincronizado";
            cloudEl.style.color = "#4ade80";
          }
        })
        .catch(() => {});
    }, 1000);
  }

  // Painel superior direito (preservado do original + alertas de vírus e contrato)
  const statusStrip = document.createElement("div");
  statusStrip.style.cssText = `
    position: fixed; top: 82px; right: 16px; z-index: 15;
    background: rgba(15, 23, 42, 0.88); border: 1px solid rgba(255,255,255,0.18);
    padding: 9px 14px; border-radius: 12px; color: #f8fafc;
    font-family: Inter, sans-serif; font-size: 12px; font-weight: 600;
    display: flex; flex-direction: column; gap: 4px; backdrop-filter: blur(8px);
    box-shadow: 0 8px 20px rgba(0,0,0,0.3); max-width: 280px;
  `;
  statusStrip.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;font-weight:700;">
      <span id="time-icon">☀️</span><span id="time-clock">Dia 1 • 08:00</span>
    </div>
    <div id="hud-school-freq" style="color:#93c5fd;">🎓 Escola: 0/25 aulas (Sem Diploma)</div>
    <div id="hud-bank-info" style="color:#6ee7b7;">🏦 Poupança: R$ 0,00</div>
    <div id="hud-meal-reminder" style="color:#fbbf24;">🍽️ Comida & Água: Pendente</div>
    <div id="hud-virus-alert" style="color:#f472b6;display:none;">🦠 Alerta Viral na Cidade!</div>
    <div id="hud-cloud-status" style="color:${firebaseReady ? "#4ade80" : "#94a3b8"};font-size:11px;">
      ${firebaseReady ? "☁️ Firebase: Conectado" : "💾 Modo Local"}
    </div>
  `;
  document.body.appendChild(statusStrip);

  function updateHUD() {
    const eq = calculateBalanceIndex();
    const grade = calculateFinalGrade();

    const elNome = document.getElementById("hud-nome");
    if (elNome) elNome.textContent = `${playerState.name}${playerState.isBuilder ? " 👷" : ""}`;
    const elForm = document.getElementById("hud-formacao");
    if (elForm) elForm.textContent = `Formação: ${playerState.educationLevel}`;
    const elSala = document.getElementById("hud-sala-badge");
    if (elSala) elSala.textContent = `Sala: ${currentRoomName || "—"}`;

    const elVida = document.getElementById("val-vida");
    if (elVida) elVida.textContent = `${playerState.life} / 100${playerState.isSick ? " 🤧" : (playerState.isWeak ? " (FRACO)" : "")}`;
    const barVida = document.getElementById("bar-vida");
    if (barVida) {
      barVida.style.width = `${playerState.life}%`;
      barVida.style.background = playerState.isSick ? "#ec4899" : (playerState.life < 30 ? "#ef4444" : "");
    }

    const elDin = document.getElementById("val-dinheiro");
    if (elDin) elDin.textContent = playerState.money.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const dur = Math.round(playerState.clothesDurability);
    const elRoupa = document.getElementById("val-roupa");
    if (elRoupa) {
      elRoupa.textContent = dur < 25 ? `Velha (${dur}%)` : `Boa (${dur}%)`;
      elRoupa.style.color = dur < 25 ? "#f87171" : "#f8fafc";
    }
    const elPet = document.getElementById("val-pet");
    if (elPet) {
      elPet.textContent = playerState.pet ? `🐾 ${playerState.pet.name}` : "🐾 Sem Pet";
    }

    const elEq = document.getElementById("val-equilibrio");
    if (elEq) elEq.textContent = `${eq}%`;

    const elNota = document.getElementById("val-nota");
    if (elNota) elNota.textContent = `${grade.total} / 100`;
    const elPts = document.getElementById("val-pontos");
    if (elPts) elPts.textContent = `${playerState.econPoints} pts • Dia ${playerState.dayCount}`;

    const dipBtn = document.getElementById("btn-diploma-view");
    if (dipBtn) dipBtn.classList.toggle("hidden", !playerState.hasDiploma);

    const freqEl = document.getElementById("hud-school-freq");
    if (freqEl) {
      freqEl.style.color = playerState.hasDiploma ? "#4ade80" : "#93c5fd";
      freqEl.textContent = playerState.hasDiploma
        ? `🎓 Diploma Conquistado! (${playerState.schoolAttendance}/25)`
        : `🎓 Escola: ${playerState.schoolAttendance}/25 aulas`;
    }

    const bankEl = document.getElementById("hud-bank-info");
    if (bankEl) {
      const savTxt = playerState.savings.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const totalDebt = (playerState.loanDebt || 0) + (playerState.peerDebt || 0);
      const debtTxt = totalDebt > 0 ? ` | Dívida: ${totalDebt.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` : "";
      bankEl.textContent = `🏦 Poupança: ${savTxt}${debtTxt}`;
    }

    const mealEl = document.getElementById("hud-meal-reminder");
    if (mealEl) {
      const ok = playerState.ateToday && playerState.drankToday;
      mealEl.style.color = ok ? "#4ade80" : (playerState.isWeak ? "#f87171" : "#fbbf24");
      mealEl.textContent = ok
        ? "🍽️ Comida & Água hoje: OK ✅"
        : `🍽️ Comida: ${playerState.ateToday ? "OK" : "Falta"} | 💧 Água: ${playerState.drankToday ? "OK" : "Falta"}`;
    }

    const virusEl = document.getElementById("hud-virus-alert");
    if (virusEl) {
      if (playerState.isSick) {
        virusEl.style.display = "block";
        virusEl.textContent = "🤧 VOCÊ ESTÁ GRIPADO! Compre Antigripal na Farmácia.";
      } else if (playerState.hasMask) {
        virusEl.style.display = "block";
        virusEl.textContent = "😷 Protegido com Máscara/Imunidade!";
      } else if (virusCloudActive) {
        virusEl.style.display = "block";
        virusEl.textContent = "🦠 Nuvem viral circulando! Proteja-se na Farmácia.";
      } else {
        virusEl.style.display = "none";
      }
    }

    updateLocalAvatarAppearance();
    saveProgress();
  }

  let triggerFaintCallback = null;
  function modifyStats({ money = 0, life = 0, econPoints = 0 }) {
    playerState.money = Math.max(0, Math.round((playerState.money + money) * 100) / 100);
    playerState.life = Math.max(0, Math.min(100, playerState.life + life));
    playerState.econPoints = Math.max(0, playerState.econPoints + econPoints);

    if (playerState.life > 30 && playerState.ateToday && playerState.drankToday) {
      playerState.isWeak = false;
    } else if (playerState.life < 30) {
      playerState.isWeak = true;
    }

    updateHUD();
    if (playerState.life <= 0 && typeof triggerFaintCallback === "function") {
      triggerFaintCallback();
    }
  }

  // =========================================================================
  // 5. MOTOR 3D BABYLON.JS & CENÁRIO ORIGINAL COMPLETO + NOVOS PRÉDIOS
  // =========================================================================
  if (typeof BABYLON === "undefined") {
    notify("⚠️ Erro ao carregar motor 3D Babylon.js.");
    return;
  }

  const canvas = document.getElementById("renderCanvas");
  const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
  const scene = new BABYLON.Scene(engine);

  function makeMat(name, hex, spec = "#111111") {
    const mat = new BABYLON.StandardMaterial(name, scene);
    mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
    mat.specularColor = BABYLON.Color3.FromHexString(spec);
    return mat;
  }

  function createSignTexture(text) {
    const tex = new BABYLON.DynamicTexture(`tex-${text}-${Math.random()}`, { width: 512, height: 128 }, scene, false);
    const ctx = tex.getContext();
    ctx.fillStyle = "#fefce8";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.font = "bold 28px Inter, Arial, sans-serif";
    ctx.fillStyle = "#1e293b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 66);
    tex.update();
    return tex;
  }

  function createFloatingLabelMesh(name, text, bgColor = "rgba(15,23,42,0.85)", textColor = "#ffffff") {
    const plane = BABYLON.MeshBuilder.CreatePlane(name, { width: 2.6, height: 0.55 }, scene);
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    const tex = new BABYLON.DynamicTexture(`${name}-tex`, { width: 512, height: 110 }, scene, false);
    const mat = new BABYLON.StandardMaterial(`${name}-mat`, scene);
    mat.diffuseTexture = tex;
    mat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    mat.backFaceCulling = false;
    plane.material = mat;

    plane.updateText = (newText, newBg = bgColor) => {
      const ctx = tex.getContext();
      ctx.clearRect(0, 0, 512, 110);
      ctx.fillStyle = newBg;
      ctx.beginPath();
      ctx.roundRect(16, 12, 480, 86, 24);
      ctx.fill();
      ctx.font = "bold 26px Inter, Arial, sans-serif";
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(newText.slice(0, 32), 256, 56);
      tex.update();
    };
    plane.updateText(text, bgColor);
    return plane;
  }

  scene.clearColor = new BABYLON.Color4(0.52, 0.78, 0.96, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0032;
  scene.fogColor = new BABYLON.Color3(0.75, 0.88, 0.96);
  scene.collisionsEnabled = true;

  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.82;
  const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.6, -1, 0.4), scene);
  sun.position = new BABYLON.Vector3(35, 55, -35);
  sun.intensity = 0.85;

  const shadowGen = new BABYLON.ShadowGenerator(1024, sun);
  shadowGen.useBlurExponentialShadowMap = true;

  const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 175, height: 175 }, scene);
  ground.material = makeMat("grassMat", "#5aa14d");
  ground.receiveShadows = true;

  const plaza = BABYLON.MeshBuilder.CreateCylinder("plaza", { diameter: 21, height: 0.08, tessellation: 36 }, scene);
  plaza.position.y = 0.04; plaza.material = makeMat("plazaMat", "#e5dec9"); plaza.receiveShadows = true;

  const fountain = BABYLON.MeshBuilder.CreateCylinder("fountain", { diameter: 4.4, height: 0.65 }, scene);
  fountain.position.y = 0.32; fountain.material = makeMat("stoneMat", "#94a3b8");

  const water = BABYLON.MeshBuilder.CreateCylinder("water", { diameter: 3.8, height: 0.7 }, scene);
  water.position.y = 0.35; water.material = makeMat("waterMat", "#38bdf8", "#ffffff");

  // BEBEDOURO PÚBLICO NA PRAÇA (x = 0, z = -3.2)
  const drinkerGroup = new BABYLON.TransformNode("publicDrinker", scene);
  drinkerGroup.position.set(FOUNTAIN_DRINKER.x, 0, FOUNTAIN_DRINKER.z);
  const drinkerCol = BABYLON.MeshBuilder.CreateCylinder("drinkerCol", { height: 1.05, diameter: 0.36 }, scene);
  drinkerCol.parent = drinkerGroup; drinkerCol.position.y = 0.52; drinkerCol.material = makeMat("drinkerSteel", "#cbd5e1", "#ffffff");
  const drinkerBasin = BABYLON.MeshBuilder.CreateCylinder("drinkerBasin", { height: 0.14, diameter: 0.56 }, scene);
  drinkerBasin.parent = drinkerGroup; drinkerBasin.position.y = 1.06; drinkerBasin.material = makeMat("drinkerBasinMat", "#0284c7", "#ffffff");
  const drinkerJet = BABYLON.MeshBuilder.CreateCylinder("drinkerJet", { height: 0.22, diameter: 0.06 }, scene);
  drinkerJet.parent = drinkerGroup; drinkerJet.position.set(0, 1.18, 0.06); drinkerJet.rotation.x = 0.35; drinkerJet.material = makeMat("jetMat", "#7dd3fc", "#ffffff");

  const roadMat = makeMat("roadMat", "#334155");
  const roadNS = BABYLON.MeshBuilder.CreateBox("roadNS", { width: 7.5, height: 0.06, depth: 145 }, scene);
  roadNS.position.y = 0.03; roadNS.material = roadMat; roadNS.receiveShadows = true;

  const roadEW = BABYLON.MeshBuilder.CreateBox("roadEW", { width: 145, height: 0.06, depth: 7.5 }, scene);
  roadEW.position.y = 0.035; roadEW.material = roadMat; roadEW.receiveShadows = true;

  const benchMat = makeMat("benchMat", "#78350f");
  const lampPostMat = makeMat("lampPostMat", "#1e293b");
  const lampBulbMat = new BABYLON.StandardMaterial("lampBulbMat", scene);
  lampBulbMat.diffuseColor = new BABYLON.Color3(1, 0.95, 0.7);
  lampBulbMat.emissiveColor = new BABYLON.Color3(0.2, 0.2, 0.1);

  BENCHES.forEach((bInfo, i) => {
    const benchGroup = new BABYLON.TransformNode(bInfo.id, scene);
    benchGroup.position.set(bInfo.x, 0, bInfo.z);
    benchGroup.rotation.y = bInfo.sitAngle;

    const seat = BABYLON.MeshBuilder.CreateBox(`seat-${i}`, { width: 2.2, height: 0.14, depth: 0.7 }, scene);
    seat.parent = benchGroup; seat.position.y = 0.48; seat.material = benchMat;
    const backrest = BABYLON.MeshBuilder.CreateBox(`back-${i}`, { width: 2.2, height: 0.52, depth: 0.12 }, scene);
    backrest.parent = benchGroup; backrest.position.set(0, 0.78, -0.3); backrest.material = benchMat;

    [-0.85, 0.85].forEach((lx, li) => {
      const leg = BABYLON.MeshBuilder.CreateBox(`bleg-${i}-${li}`, { width: 0.15, height: 0.48, depth: 0.65 }, scene);
      leg.parent = benchGroup; leg.position.set(lx, 0.24, 0); leg.material = lampPostMat;
    });

    const pole = BABYLON.MeshBuilder.CreateCylinder(`pole-${i}`, { height: 4.2, diameter: 0.16 }, scene);
    pole.position.set(bInfo.x * 1.42, 2.1, bInfo.z * 1.42); pole.material = lampPostMat;
    const bulb = BABYLON.MeshBuilder.CreateSphere(`bulb-${i}`, { diameter: 0.45 }, scene);
    bulb.position.set(bInfo.x * 1.42, 4.25, bInfo.z * 1.42); bulb.material = lampBulbMat;
  });

  const windowMat = new BABYLON.StandardMaterial("winMat", scene);
  windowMat.diffuseColor = BABYLON.Color3.FromHexString("#bae6fd");
  windowMat.emissiveColor = new BABYLON.Color3(0.15, 0.28, 0.38);

  BUILDINGS.forEach((b) => {
    const base = BABYLON.MeshBuilder.CreateBox(b.id, { width: b.width, depth: b.depth, height: b.height }, scene);
    base.position.set(b.x, b.height / 2, b.z);
    base.material = makeMat(`${b.id}-mat`, b.color);
    if (!b.isFlatArena) base.checkCollisions = true;
    base.receiveShadows = true;
    shadowGen.addShadowCaster(base);

    if (b.height > 1) {
      const roof = BABYLON.MeshBuilder.CreateBox(`${b.id}-roof`, { width: b.width + 0.6, depth: b.depth + 0.6, height: 0.45 }, scene);
      roof.position.set(b.x, b.height + 0.2, b.z);
      roof.material = makeMat(`${b.id}-roofMat`, b.roofColor);

      const facingCenter = b.z > 0 ? -1 : 1;
      const frontZ = b.z + facingCenter * (b.depth / 2 + 0.07);

      const door = BABYLON.MeshBuilder.CreateBox(`${b.id}-door`, { width: 1.7, height: 2.4, depth: 0.14 }, scene);
      door.position.set(b.x, 1.2, frontZ);
      door.material = makeMat(`${b.id}-doorMat`, "#1e293b");

      [-b.width * 0.28, b.width * 0.28].forEach((offsetX, wIdx) => {
        const win = BABYLON.MeshBuilder.CreateBox(`${b.id}-win-${wIdx}`, { width: 1.5, height: 1.3, depth: 0.12 }, scene);
        win.position.set(b.x + offsetX, 2.2, frontZ);
        win.material = windowMat;
      });

      const sign = BABYLON.MeshBuilder.CreateBox(`${b.id}-sign`, { width: Math.min(b.width * 0.85, 5.6), height: 0.9, depth: 0.14 }, scene);
      sign.position.set(b.x, Math.min(b.height - 0.75, 4.1), frontZ);
      if (facingCenter > 0) sign.rotation.y = Math.PI;
      const signMat = new BABYLON.StandardMaterial(`${b.id}-signMat`, scene);
      signMat.diffuseTexture = createSignTexture(b.name);
      sign.material = signMat;
    }
  });

  // Carteira Escolar 3D, Carro Exposição, Carro Próprio, Caixa 24h, Mesa Escritório
  const schoolDeskGroup = new BABYLON.TransformNode("schoolDesk", scene);
  schoolDeskGroup.position.set(-16, 0, -9.6);
  const sChairSeat = BABYLON.MeshBuilder.CreateBox("sChairSeat", { width: 0.65, height: 0.1, depth: 0.65 }, scene);
  sChairSeat.parent = schoolDeskGroup; sChairSeat.position.set(0, 0.45, 0.45); sChairSeat.material = makeMat("sWood", "#92400e");
  const sTableTop = BABYLON.MeshBuilder.CreateBox("sTableTop", { width: 0.95, height: 0.08, depth: 0.65 }, scene);
  sTableTop.parent = schoolDeskGroup; sTableTop.position.set(0, 0.76, -0.2); sTableTop.material = makeMat("sTop", "#fef3c7");

  const dealerCar = new BABYLON.TransformNode("dealerCar", scene);
  dealerCar.position.set(-34, 0, -27.8);
  const dCarBody = BABYLON.MeshBuilder.CreateBox("dCarBody", { width: 2.0, height: 0.72, depth: 3.6 }, scene);
  dCarBody.parent = dealerCar; dCarBody.position.y = 0.68; dCarBody.material = makeMat("dCarMat", "#2563eb", "#ffffff"); dCarBody.checkCollisions = true;
  const dCarCabin = BABYLON.MeshBuilder.CreateBox("dCarCabin", { width: 1.75, height: 0.62, depth: 1.9 }, scene);
  dCarCabin.parent = dealerCar; dCarCabin.position.set(0, 1.3, -0.15); dCarCabin.material = makeMat("dCabMat", "#93c5fd");

  const ownedCarNode = new BABYLON.TransformNode("ownedCarNode", scene);
  const oCarBody = BABYLON.MeshBuilder.CreateBox("oCarBody", { width: 2.0, height: 0.72, depth: 3.6 }, scene);
  oCarBody.parent = ownedCarNode; oCarBody.position.y = 0.68; oCarBody.material = makeMat("oCarMat", "#dc2626", "#ffffff");
  const oCarCabin = BABYLON.MeshBuilder.CreateBox("oCarCabin", { width: 1.75, height: 0.62, depth: 1.9 }, scene);
  oCarCabin.parent = ownedCarNode; oCarCabin.position.set(0, 1.3, -0.15); oCarCabin.material = makeMat("oCabMat", "#fecaca");
  ownedCarNode.setEnabled(false);

  const atmBody = BABYLON.MeshBuilder.CreateBox("atmMachine", { width: 1.3, height: 2.1, depth: 0.8 }, scene);
  atmBody.position.set(34, 1.05, 19.5); atmBody.material = makeMat("atmMat", "#1e293b"); atmBody.checkCollisions = true;

  const officeDesk = BABYLON.MeshBuilder.CreateBox("officeDesk", { width: 2.6, height: 0.82, depth: 1.2 }, scene);
  officeDesk.position.set(-34, 0.41, 12.6); officeDesk.material = makeMat("deskMat", "#78350f"); officeDesk.checkCollisions = true;

  // Lotes Residenciais Vila Nova
  const lotMat = makeMat("lotMat", "#65a30d");
  const lotOwnedMat = makeMat("lotOwnedMat", "#a3e635");
  const lotMeshes = {};
  const lotSigns = {};

  LOTS.forEach((lot) => {
    const mesh = BABYLON.MeshBuilder.CreateBox(lot.id, { width: lot.width, height: 0.08, depth: lot.depth }, scene);
    mesh.position.set(lot.x, 0.04, lot.z); mesh.material = lotMat;
    lotMeshes[lot.id] = mesh;

    const board = BABYLON.MeshBuilder.CreateBox(`${lot.id}-board`, { width: 2.8, height: 0.65, depth: 0.1 }, scene);
    board.position.set(lot.x - 5.5, 1.3, lot.z - 6.8);
    const bMat = new BABYLON.StandardMaterial(`${lot.id}-bMat`, scene);
    bMat.diffuseTexture = createSignTexture(`LOTE #${lot.index + 1} • LIVRE`);
    board.material = bMat;
    lotSigns[lot.id] = bMat;
  });

  // Nuvem de Vírus / Gripe Sazonal 3D
  let virusCloudActive = false;
  let virusAngle = 0;
  let virusImmunityTimer = 0;
  const virusCloud = new BABYLON.TransformNode("virusCloud", scene);
  virusCloud.position.set(18, 1.6, 8);
  const vCore = BABYLON.MeshBuilder.CreateSphere("vCore", { diameter: 2.4, segments: 10 }, scene);
  vCore.parent = virusCloud;
  const vMat = new BABYLON.StandardMaterial("vMat", scene);
  vMat.diffuseColor = new BABYLON.Color3(0.45, 0.9, 0.2);
  vMat.emissiveColor = new BABYLON.Color3(0.2, 0.55, 0.1);
  vMat.alpha = 0.55;
  vCore.material = vMat;
  virusCloud.setEnabled(false);

  // Ladrão Noturno 3D
  const thiefRoot = new BABYLON.TransformNode("nightThief", scene);
  thiefRoot.position.set(12, 0, 12);
  const thiefBody = BABYLON.MeshBuilder.CreateBox("thiefBody", { width: 0.58, height: 0.72, depth: 0.32 }, scene);
  thiefBody.parent = thiefRoot; thiefBody.position.y = 1.1; thiefBody.material = makeMat("thiefSuit", "#09090b");
  const thiefHead = BABYLON.MeshBuilder.CreateSphere("thiefHead", { diameter: 0.44 }, scene);
  thiefHead.parent = thiefRoot; thiefHead.position.y = 1.72; thiefHead.material = makeMat("thiefMask", "#18181b");
  thiefRoot.setEnabled(false);
  let thiefAngle = 0;
  let robberyCooldown = 0;

  // =========================================================================
  // 6. AVATARES (3 MULHERES + 3 HOMENS), CAPACETE CONSTRUTOR E PET 3D
  // =========================================================================
  function buildHumanAvatarMesh(prefix, presetId) {
    const preset = AVATAR_PRESETS.find((p) => p.id === Number(presetId)) || AVATAR_PRESETS[0];
    const root = new BABYLON.TransformNode(`${prefix}-root`, scene);

    const skinMat = makeMat(`${prefix}-skin`, preset.skin);
    const hairMat = makeMat(`${prefix}-hair`, preset.hair);
    const shirtMat = makeMat(`${prefix}-shirt`, preset.shirt);
    const pantsMat = makeMat(`${prefix}-pants`, preset.pants);
    const shoeMat = makeMat(`${prefix}-shoe`, "#f8fafc");

    const torso = BABYLON.MeshBuilder.CreateBox(`${prefix}-torso`, { width: preset.gender === "F" ? 0.5 : 0.58, height: 0.68, depth: 0.28 }, scene);
    torso.parent = root; torso.position.y = 1.12; torso.material = shirtMat;

    const head = BABYLON.MeshBuilder.CreateSphere(`${prefix}-head`, { diameter: 0.44, segments: 12 }, scene);
    head.parent = root; head.position.y = 1.72; head.material = skinMat;

    const hairMesh = BABYLON.MeshBuilder.CreateSphere(`${prefix}-hairMesh`, { diameter: preset.hairStyle === "afro" ? 0.56 : 0.47, segments: 12 }, scene);
    hairMesh.parent = head; hairMesh.position.set(0, 0.06, -0.03); hairMesh.material = hairMat;

    if (preset.hairStyle === "long") {
      const backHair = BABYLON.MeshBuilder.CreateBox(`${prefix}-longHair`, { width: 0.42, height: 0.48, depth: 0.16 }, scene);
      backHair.parent = head; backHair.position.set(0, -0.18, -0.16); backHair.material = hairMat;
    } else if (preset.hairStyle === "bun") {
      const bun = BABYLON.MeshBuilder.CreateSphere(`${prefix}-bun`, { diameter: 0.22 }, scene);
      bun.parent = head; bun.position.set(0, 0.24, -0.14); bun.material = hairMat;
    }

    const hardHat = BABYLON.MeshBuilder.CreateSphere(`${prefix}-hat`, { diameter: 0.5, slice: 0.55 }, scene);
    hardHat.parent = head; hardHat.position.set(0, 0.09, 0);
    hardHat.material = makeMat(`${prefix}-hatMat`, "#eab308", "#ffffff");
    hardHat.isVisible = false;

    const leftArm = new BABYLON.TransformNode(`${prefix}-lArm`, scene);
    leftArm.parent = root; leftArm.position.set(-0.36, 1.4, 0);
    const rightArm = new BABYLON.TransformNode(`${prefix}-rArm`, scene);
    rightArm.parent = root; rightArm.position.set(0.36, 1.4, 0);

    [leftArm, rightArm].forEach((armNode, i) => {
      const arm = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-arm-${i}`, { height: 0.54, diameter: 0.13 }, scene);
      arm.parent = armNode; arm.position.y = -0.26; arm.material = skinMat;
    });

    const leftLeg = new BABYLON.TransformNode(`${prefix}-lLeg`, scene);
    leftLeg.parent = root; leftLeg.position.set(-0.15, 0.78, 0);
    const rightLeg = new BABYLON.TransformNode(`${prefix}-rLeg`, scene);
    rightLeg.parent = root; rightLeg.position.set(0.15, 0.78, 0);

    [leftLeg, rightLeg].forEach((legNode, i) => {
      const leg = BABYLON.MeshBuilder.CreateBox(`${prefix}-leg-${i}`, { width: 0.19, height: 0.66, depth: 0.21 }, scene);
      leg.parent = legNode; leg.position.y = -0.33; leg.material = pantsMat;
      const shoe = BABYLON.MeshBuilder.CreateBox(`${prefix}-shoe-${i}`, { width: 0.2, height: 0.12, depth: 0.28 }, scene);
      shoe.parent = legNode; shoe.position.set(0, -0.71, 0.04); shoe.material = shoeMat;
    });

    return { root, head, leftArm, rightArm, leftLeg, rightLeg, shirtMat, pantsMat, hardHat };
  }

  function buildPetMesh(prefix, petData) {
    if (!petData) return null;
    const cat = PET_CATALOG.find((p) => p.id === petData.typeId) || PET_CATALOG[0];
    const pNode = new BABYLON.TransformNode(`${prefix}-pet`, scene);
    const body = BABYLON.MeshBuilder.CreateBox(`${prefix}-pbody`, { width: 0.34, height: 0.28, depth: 0.55 }, scene);
    body.parent = pNode; body.position.y = 0.24; body.material = makeMat(`${prefix}-pmat`, cat.color);
    const pHead = BABYLON.MeshBuilder.CreateBox(`${prefix}-phead`, { width: 0.28, height: 0.26, depth: 0.26 }, scene);
    pHead.parent = pNode; pHead.position.set(0, 0.42, 0.28); pHead.material = body.material;
    const label = createFloatingLabelMesh(`${prefix}-plabel`, `🐾 ${petData.name}`, "rgba(124,45,18,0.85)");
    label.parent = pNode; label.position.y = 0.85;
    return pNode;
  }

  const player = BABYLON.MeshBuilder.CreateBox("playerRoot", { width: 0.7, height: 1.8, depth: 0.7 }, scene);
  player.position.set(0, 1.0, 10);
  player.isVisible = false;
  player.ellipsoid = new BABYLON.Vector3(0.38, 0.9, 0.38);

  let localAvatar = buildHumanAvatarMesh("local", 1);
  localAvatar.root.parent = player;
  localAvatar.root.position.y = -0.95;

  const localNameTag = createFloatingLabelMesh("localTag", "Você");
  localNameTag.parent = player;
  localNameTag.position.y = 1.35;

  const localChatBubble = createFloatingLabelMesh("localBubble", "", "rgba(37,99,235,0.95)");
  localChatBubble.parent = player;
  localChatBubble.position.y = 1.95;
  localChatBubble.isVisible = false;

  let localPetMesh = null;

  function updateLocalAvatarAppearance() {
    if (!localAvatar) return;
    localAvatar.hardHat.isVisible = Boolean(playerState.isBuilder);
    const worn = playerState.clothesDurability < 25;
    const sHex = worn ? "#64748b" : (playerState.shirtColor || "#0284c7");
    const pHex = worn ? "#475569" : (playerState.pantsColor || "#1e293b");
    localAvatar.shirtMat.diffuseColor = BABYLON.Color3.FromHexString(sHex);
    localAvatar.pantsMat.diffuseColor = BABYLON.Color3.FromHexString(pHex);

    const badge = playerState.hasDiploma ? " 🎓" : (playerState.isBuilder ? " 👷" : "");
    const sickTag = playerState.isSick ? " 🤧" : "";
    localNameTag.updateText(`${playerState.name}${badge}${sickTag}`);

    if (playerState.pet && !localPetMesh) {
      localPetMesh = buildPetMesh("local", playerState.pet);
      localPetMesh.position.set(player.position.x + 1.0, 0, player.position.z);
    } else if (!playerState.pet && localPetMesh) {
      localPetMesh.dispose();
      localPetMesh = null;
    }
  }

  function rebuildLocalAvatarModel(presetId) {
    if (localAvatar && localAvatar.root) localAvatar.root.dispose();
    localAvatar = buildHumanAvatarMesh("local", presetId);
    localAvatar.root.parent = player;
    localAvatar.root.position.y = -0.95;
    updateLocalAvatarAppearance();
  }

  const camera = new BABYLON.ArcRotateCamera("cam", -Math.PI / 2, 1.18, 7.8, player.position.clone(), scene);
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 3.5; camera.upperRadiusLimit = 22;
  camera.lowerBetaLimit = 0.35; camera.upperBetaLimit = 1.42;
  camera.panningSensibility = 0;
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
  scene.activeCamera = camera;

  // =========================================================================
  // 7. MULTIPLAYER EM TEMPO REAL (AVATARES REMOTOS, CHAT E MUNDO PERSISTENTE)
  // =========================================================================
  const remotePlayers = new Map();
  let roomListenersAttached = false;

  function showChatMessage(sender, text, isSystem = false) {
    const box = document.getElementById("chat-messages");
    if (!box) return;
    const div = document.createElement("div");
    div.className = `chat-msg ${isSystem ? "system" : ""}`;
    div.innerHTML = isSystem ? text : `<strong>${sender}:</strong> ${text}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function triggerBubbleOnPlayer(uid, text) {
    if (uid === playerState.uid) {
      localChatBubble.updateText(`💬 ${text}`, "rgba(37,99,235,0.95)");
      localChatBubble.isVisible = true;
      clearTimeout(localChatBubble._t);
      localChatBubble._t = setTimeout(() => { localChatBubble.isVisible = false; }, 5500);
    } else if (remotePlayers.has(uid)) {
      const rp = remotePlayers.get(uid);
      rp.bubble.updateText(`💬 ${text}`, "rgba(15,23,42,0.92)");
      rp.bubble.isVisible = true;
      clearTimeout(rp.bubble._t);
      rp.bubble._t = setTimeout(() => { rp.bubble.isVisible = false; }, 5500);
    }
  }

  function attachMultiplayerListeners(roomId) {
    if (!firebaseReady || !db || roomListenersAttached) return;
    roomListenersAttached = true;

    db.collection("vida_na_terra_salas").doc(roomId).onSnapshot((snap) => {
      if (!snap.exists) return;
      const data = snap.data();
      roomWorldState.lots = data.lots || {};
      roomWorldState.stations = data.stations || {};
      syncWorldVisualsFromRoom();
      updateHUD();
    });

    db.collection("vida_na_terra_salas").doc(roomId).collection("chat")
      .orderBy("ts", "desc").limit(15)
      .onSnapshot((snap) => {
        snap.docChanges().forEach((change) => {
          if (change.type === "added") {
            const m = change.doc.data();
            showChatMessage(m.sender, m.text, m.isSystem);
            if (!m.isSystem && m.uid) triggerBubbleOnPlayer(m.uid, m.text);
          }
        });
      });

    db.collection("vida_na_terra_salas").doc(roomId).collection("ofertas")
      .where("toUid", "==", playerState.uid)
      .onSnapshot((snap) => {
        snap.docChanges().forEach(async (change) => {
          if (change.type === "added") {
            const offer = { id: change.doc.id, ...change.doc.data() };
            await handleIncomingOffer(offer);
          }
        });
      });

    if (rtdb) {
      const presenceRef = rtdb.ref(`salas/${roomId}/players`);
      presenceRef.child(playerState.uid).onDisconnect().remove();

      presenceRef.on("value", (snap) => {
        const all = snap.val() || {};
        const activeUids = new Set(Object.keys(all));
        document.getElementById("online-count").textContent = activeUids.size;

        remotePlayers.forEach((rp, uid) => {
          if (!activeUids.has(uid)) {
            rp.root.dispose();
            if (rp.petMesh) rp.petMesh.dispose();
            remotePlayers.delete(uid);
          }
        });

        Object.entries(all).forEach(([uid, pData]) => {
          if (uid === playerState.uid) return;
          if (!remotePlayers.has(uid)) {
            const rRoot = new BABYLON.TransformNode(`remote-${uid}`, scene);
            rRoot.position.set(pData.x || 0, 1.0, pData.z || 10);
            const av = buildHumanAvatarMesh(`rem-${uid}`, pData.avatarId || 1);
            av.root.parent = rRoot; av.root.position.y = -0.95;
            const lbl = createFloatingLabelMesh(`rlbl-${uid}`, pData.name || "Colega");
            lbl.parent = rRoot; lbl.position.y = 1.35;
            const bub = createFloatingLabelMesh(`rbub-${uid}`, "", "rgba(15,23,42,0.92)");
            bub.parent = rRoot; bub.position.y = 1.95; bub.isVisible = false;
            const pMesh = pData.pet ? buildPetMesh(`rem-${uid}`, pData.pet) : null;
            remotePlayers.set(uid, {
              root: rRoot, avatar: av, label: lbl, bubble: bub, petMesh: pMesh,
              data: pData, targetPos: new BABYLON.Vector3(pData.x || 0, 1.0, pData.z || 10), targetRot: pData.ry || 0
            });
          } else {
            const rp = remotePlayers.get(uid);
            rp.data = pData;
            rp.targetPos.set(pData.x || 0, 1.0, pData.z || 10);
            rp.targetRot = pData.ry || 0;
            rp.avatar.hardHat.isVisible = Boolean(pData.isBuilder);
            if (pData.shirtColor) rp.avatar.shirtMat.diffuseColor = BABYLON.Color3.FromHexString(pData.shirtColor);
            const badge = pData.hasDiploma ? " 🎓" : (pData.isBuilder ? " 👷" : "");
            rp.label.updateText(`${pData.name}${badge}`);
          }
        });
      });
    }
  }

  let lastPosBroadcast = 0;
  function broadcastMyPosition(isMoving) {
    if (!firebaseReady || !rtdb || !currentRoomId || !playerState.uid) return;
    const now = performance.now();
    if (now - lastPosBroadcast < 120) return;
    lastPosBroadcast = now;

    rtdb.ref(`salas/${currentRoomId}/players/${playerState.uid}`).set({
      uid: playerState.uid,
      name: playerState.name,
      avatarId: playerState.avatarId,
      shirtColor: playerState.clothesDurability < 25 ? "#64748b" : playerState.shirtColor,
      isBuilder: playerState.isBuilder,
      hasDiploma: playerState.hasDiploma,
      pet: playerState.pet || null,
      x: Number(player.position.x.toFixed(2)),
      z: Number(player.position.z.toFixed(2)),
      ry: Number(player.rotation.y.toFixed(2)),
      moving: isMoving,
      ts: Date.now()
    }).catch(() => {});
  }

  async function sendRoomChat(text, isSystem = false) {
    if (!text.trim()) return;
    if (!firebaseReady || !db || !currentRoomId) {
      showChatMessage(playerState.name, text, isSystem);
      triggerBubbleOnPlayer(playerState.uid, text);
      return;
    }
    await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("chat").add({
      uid: playerState.uid,
      sender: playerState.name,
      text: text.trim(),
      isSystem,
      ts: Date.now()
    }).catch(() => {});
  }

  const chatForm = document.getElementById("chat-form");
  if (chatForm) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("chat-input");
      if (!inp || !inp.value.trim()) return;
      sendRoomChat(inp.value);
      inp.value = "";
      inp.blur();
      canvas.focus();
    });
  }

  // =========================================================================
  // 8. CONSTRUÇÃO COMPARTILHADA NA SALA (DONO + COLEGAS CONSTRUTORES)
  // =========================================================================
  const placedMeshesMap = new Map();
  const placedFurnitureMap = new Map();
  let activeEditorMode = null;

  const BUILD_KEYS = ["tijolo", "telha", "porta", "janela", "cerca", "grama", "tinta"];
  const FURNITURE_KEYS = ["cama", "sofa", "mesa", "geladeira", "fogao", "tv"];
  let selectedToolIndex = 0;
  let selectedFurnitureIndex = 0;

  const ghostBox = BABYLON.MeshBuilder.CreateBox("buildGhost", { width: 1.0, height: 1.0, depth: 1.0 }, scene);
  const ghostMat = new BABYLON.StandardMaterial("ghostMat", scene);
  ghostMat.diffuseColor = new BABYLON.Color3(0.2, 0.9, 1.0);
  ghostMat.alpha = 0.48;
  ghostBox.material = ghostMat;
  ghostBox.isVisible = false;

  const hotbar = document.createElement("div");
  hotbar.style.cssText = `
    position: fixed; bottom: 86px; left: 50%; transform: translateX(-50%);
    display: none; gap: 6px; padding: 8px 12px; border-radius: 14px;
    background: rgba(15, 23, 42, 0.94); border: 1px solid rgba(255,255,255,0.22);
    z-index: 25; color: #fff; font-size: 12px; box-shadow: 0 12px 30px rgba(0,0,0,0.45);
    flex-wrap: wrap; justify-content: center;
  `;
  document.body.appendChild(hotbar);

  function renderHotbar() {
    if (!activeEditorMode) { hotbar.style.display = "none"; return; }
    hotbar.style.display = "flex";

    if (activeEditorMode === "build") {
      const itemsHtml = BUILD_KEYS.map((key, idx) => {
        const cat = MATERIALS_CATALOG[key];
        const count = playerState.inventory[key] || 0;
        const active = idx === selectedToolIndex;
        const swatch = key === "tinta" ? playerState.selectedPaintColor : cat.color;
        return `<div data-idx="${idx}" style="cursor:pointer;padding:5px 8px;border-radius:8px;border:${active ? "2px solid #38bdf8" : "1px solid rgba(255,255,255,0.18)"};background:${active ? "rgba(56,189,248,0.22)" : "rgba(255,255,255,0.05)"};display:flex;align-items:center;gap:5px;">
          <span style="width:11px;height:11px;border-radius:3px;background:${swatch};border:1px solid #fff;"></span>
          <span><strong>[${cat.key}]</strong> ${cat.name.split(" ")[0]} <b>(${count})</b></span>
        </div>`;
      }).join("");
      hotbar.innerHTML = `<div style="width:100%;text-align:center;color:#38bdf8;font-weight:800;font-size:11px;">CONSTRUÇÃO (SEU LOTE OU OBRA CONTRATADA)</div>${itemsHtml}<div style="width:100%;text-align:center;font-size:11px;color:#cbd5e1;"><strong>[ESPAÇO]</strong> Colocar/Pintar • <strong>[X]</strong> Remover • <strong>[C]</strong> Cor • <strong>[B]</strong> Fechar</div>`;
    } else {
      const itemsHtml = FURNITURE_KEYS.map((key, idx) => {
        const cat = FURNITURE_CATALOG[key];
        const count = (playerState.furnitureInventory && playerState.furnitureInventory[key]) || 0;
        const active = idx === selectedFurnitureIndex;
        return `<div data-fidx="${idx}" style="cursor:pointer;padding:5px 8px;border-radius:8px;border:${active ? "2px solid #c084fc" : "1px solid rgba(255,255,255,0.18)"};background:${active ? "rgba(192,132,252,0.22)" : "rgba(255,255,255,0.05)"};display:flex;align-items:center;gap:5px;">
          <span style="width:11px;height:11px;border-radius:3px;background:${cat.color};border:1px solid #fff;"></span>
          <span><strong>[${cat.key}]</strong> ${cat.name.split(" ")[0]} <b>(${count})</b></span>
        </div>`;
      }).join("");
      hotbar.innerHTML = `<div style="width:100%;text-align:center;color:#d8b4fe;font-weight:800;font-size:11px;">MÓVEIS & ELETRODOMÉSTICOS</div>${itemsHtml}<div style="width:100%;text-align:center;font-size:11px;color:#cbd5e1;"><strong>[ESPAÇO]</strong> Posicionar • <strong>[X]</strong> Guardar • <strong>[M]</strong> Fechar</div>`;
    }
  }

  function syncWorldVisualsFromRoom() {
    placedMeshesMap.forEach((m) => m.dispose());
    placedMeshesMap.clear();
    placedFurnitureMap.forEach((m) => m.dispose());
    placedFurnitureMap.clear();

    LOTS.forEach((lot) => {
      const lData = roomWorldState.lots[lot.id];
      if (lData && lData.ownerUid) {
        lotMeshes[lot.id].material = lotOwnedMat;
        const saleTxt = lData.forSalePrice ? ` • À VENDA R$${lData.forSalePrice}` : "";
        lotSigns[lot.id].diffuseTexture = createSignTexture(`LOTE #${lot.index + 1} • ${lData.ownerName.split(" ")[0]}${saleTxt}`);
        if (lData.ownerUid === playerState.uid) {
          playerState.ownedLotId = lot.id;
        }

        (lData.blocks || []).forEach((blk) => {
          const cat = MATERIALS_CATALOG[blk.type] || MATERIALS_CATALOG.tijolo;
          const k = `${blk.gx},${blk.gy},${blk.gz}`;
          const mesh = BABYLON.MeshBuilder.CreateBox(`blk-${k}`, { width: cat.width, height: cat.height, depth: cat.depth }, scene);
          mesh.position.set(blk.gx, blk.gy + cat.height / 2, blk.gz);
          const mat = makeMat(`bmat-${k}`, blk.color || cat.color);
          if (blk.type === "janela") mat.alpha = 0.72;
          mesh.material = mat;
          placedMeshesMap.set(k, mesh);
        });

        (lData.furniture || []).forEach((f) => {
          const cat = FURNITURE_CATALOG[f.type] || FURNITURE_CATALOG.cama;
          const k = `${f.gx},${f.gz}`;
          const mesh = BABYLON.MeshBuilder.CreateBox(`furn-${k}`, { width: cat.width, height: cat.height, depth: cat.depth }, scene);
          mesh.position.set(f.gx, cat.height / 2, f.gz);
          mesh.material = makeMat(`fmat-${k}`, cat.color);
          placedFurnitureMap.set(k, mesh);
        });
      } else {
        lotMeshes[lot.id].material = lotMat;
        lotSigns[lot.id].diffuseTexture = createSignTexture(`LOTE #${lot.index + 1} • LIVRE`);
      }
    });

    if (playerState.hasCar && playerState.ownedLotId) {
      const lot = LOTS.find((l) => l.id === playerState.ownedLotId);
      if (lot) {
        ownedCarNode.setEnabled(true);
        ownedCarNode.position.set(lot.x + 5.2, 0, lot.z - 8.5);
      }
    }
  }

  function getEditableLotAt(gx, gz) {
    for (const lot of LOTS) {
      if (Math.abs(gx - lot.x) <= 6.6 && Math.abs(gz - lot.z) <= 6.6) {
        const lData = roomWorldState.lots[lot.id];
        if (!lData) return null;
        if (lData.ownerUid === playerState.uid) return { lot, lData, isContractor: false };
        if (playerState.isBuilder && lData.contractorUid === playerState.uid) return { lot, lData, isContractor: true };
      }
    }
    return null;
  }

  async function saveLotToRoom(lotId, lData) {
    roomWorldState.lots[lotId] = lData;
    syncWorldVisualsFromRoom();
    if (firebaseReady && db && currentRoomId) {
      await db.collection("vida_na_terra_salas").doc(currentRoomId).set({
        lots: { [lotId]: lData }
      }, { merge: true }).catch(() => {});
    }
  }

  async function placeOrPaintBlock() {
    const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.45);
    const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.45);
    const editable = getEditableLotAt(gx, gz);
    if (!editable) return notify("⚠️ Você só pode construir no seu terreno ou em um terreno onde foi contratado como Construtor!");

    const { lot, lData, isContractor } = editable;
    const blocks = lData.blocks || [];
    const toolKey = BUILD_KEYS[selectedToolIndex];
    const cat = MATERIALS_CATALOG[toolKey];
    const count = playerState.inventory[toolKey] || 0;

    if (toolKey === "tinta") {
      if (count <= 0) { sfx.alert(); return notify("⚠️ Sem tinta no inventário!"); }
      const targetBlk = [...blocks].reverse().find((b) => b.gx === gx && b.gz === gz);
      if (!targetBlk) return notify("🎨 Mire em uma parede já construída para pintar!");
      targetBlk.color = playerState.selectedPaintColor;
      playerState.inventory.tinta = count - 1;
      await saveLotToRoom(lot.id, { ...lData, blocks });
      sfx.paint(); renderHotbar();
      return notify("🎨 Parede pintada!");
    }

    if (count <= 0) { sfx.alert(); return notify(`⚠️ Sem ${cat.name}! Compre no Depósito.`); }
    let gy = 0;
    while (blocks.some((b) => b.gx === gx && b.gy === gy && b.gz === gz) && gy < 4) gy += 1;
    if (gy > 0 && !cat.stackable) return notify(`⚠️ ${cat.name} deve ficar no chão.`);

    blocks.push({ gx, gy, gz, type: toolKey, color: cat.color });
    playerState.inventory[toolKey] = count - 1;
    await saveLotToRoom(lot.id, { ...lData, blocks });
    modifyStats({ life: 1, econPoints: isContractor ? 8 : 4 });
    sfx.build(); renderHotbar();
    if (isContractor) notify("👷 Bloco assentado na obra do cliente! (+8 pts de colaboração)");
  }

  async function placeFurnitureItem() {
    const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.5);
    const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.5);
    const editable = getEditableLotAt(gx, gz);
    if (!editable || editable.isContractor) return notify("⚠️ Apenas o proprietário pode posicionar móveis dentro do próprio lote.");

    const fKey = FURNITURE_KEYS[selectedFurnitureIndex];
    const cat = FURNITURE_CATALOG[fKey];
    const count = (playerState.furnitureInventory && playerState.furnitureInventory[fKey]) || 0;
    if (count <= 0) { sfx.alert(); return notify(`⚠️ Sem ${cat.name}! Compre na Loja de Móveis.`); }

    const furn = (editable.lData.furniture || []).filter((f) => !(f.gx === gx && f.gz === gz));
    furn.push({ gx, gz, type: fKey });
    playerState.furnitureInventory[fKey] = count - 1;
    await saveLotToRoom(editable.lot.id, { ...editable.lData, furniture: furn });
    modifyStats({ life: cat.lifeBonus, econPoints: 10 });
    sfx.build(); renderHotbar();
    notify(`🛋️ ${cat.name} posicionado!`);
  }

  async function removeLastItemAtCursor() {
    const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.45);
    const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.45);
    const editable = getEditableLotAt(gx, gz);
    if (!editable) return;

    if (activeEditorMode === "furniture") {
      const furn = editable.lData.furniture || [];
      const idx = furn.findIndex((f) => f.gx === gx && f.gz === gz);
      if (idx >= 0) {
        const [removed] = furn.splice(idx, 1);
        playerState.furnitureInventory[removed.type] = (playerState.furnitureInventory[removed.type] || 0) + 1;
        await saveLotToRoom(editable.lot.id, { ...editable.lData, furniture: furn });
        sfx.build(); renderHotbar();
      }
      return;
    }

    const blocks = editable.lData.blocks || [];
    for (let y = 4; y >= 0; y--) {
      const idx = blocks.findIndex((b) => b.gx === gx && b.gy === y && b.gz === gz);
      if (idx >= 0) {
        const [removed] = blocks.splice(idx, 1);
        playerState.inventory[removed.type] = (playerState.inventory[removed.type] || 0) + 1;
        await saveLotToRoom(editable.lot.id, { ...editable.lData, blocks });
        sfx.build(); renderHotbar();
        return;
      }
    }
  }

  // =========================================================================
  // 9. POSTOS DE TRABALHO MÚLTIPLOS COM BLOQUEIO EM TEMPO REAL (MUTEX)
  // =========================================================================
  let activeJob = null;
  let currentLockedStationId = null;

  async function tryLockAndStartWork({ stationId, stationLabel, type, targetPos, faceAngle, duration = 4.0, requiresFormalClothes = false, requiresDiploma = false, startMsg, onComplete }) {
    if (playerState.life < 20 || playerState.isWeak) {
      sfx.alert();
      return notify("⚠️ Você está FRACO(A) demais para trabalhar! Coma e beba água primeiro.");
    }
    if (requiresDiploma && !playerState.hasDiploma) {
      sfx.alert();
      return notify("🎓 Este cargo exige o Diploma Oficial (25 aulas + 3º Quiz na Escola)!");
    }
    if (requiresFormalClothes && playerState.clothesDurability < 25) {
      sfx.alert();
      return notify("👕 Sua roupa está velha/rasgada! Compre ou repare sua roupa na Loja de Roupas para cargos formais.");
    }

    const existing = roomWorldState.stations[stationId];
    if (existing && existing.uid !== playerState.uid && (Date.now() - existing.ts) < 12000) {
      sfx.alert();
      return notify(`⚠️ O posto "${stationLabel}" está ocupado por ${existing.name} no momento! Escolha outra vaga ou outro local.`);
    }

    currentLockedStationId = stationId;
    const lockObj = { uid: playerState.uid, name: playerState.name, ts: Date.now() };
    roomWorldState.stations[stationId] = lockObj;
    if (firebaseReady && db && currentRoomId) {
      await db.collection("vida_na_terra_salas").doc(currentRoomId).set({
        stations: { [stationId]: lockObj }
      }, { merge: true }).catch(() => {});
    }

    document.getElementById("action-modal").classList.add("hidden");
    player.position.set(targetPos.x, 1.0, targetPos.z);
    player.rotation.y = faceAngle;
    activeJob = { type, elapsed: 0, duration, tickTimer: 0, onComplete };
    notify(startMsg);
  }

  async function releaseCurrentStation() {
    if (!currentLockedStationId) return;
    const sid = currentLockedStationId;
    currentLockedStationId = null;
    delete roomWorldState.stations[sid];
    if (firebaseReady && db && currentRoomId) {
      await db.collection("vida_na_terra_salas").doc(currentRoomId).set({
        stations: { [sid]: firebase.firestore.FieldValue.delete() }
      }, { merge: true }).catch(() => {});
    }
  }

  function resetAvatarPose() {
    localAvatar.root.rotation.set(0, 0, 0);
    localAvatar.root.position.set(0, -0.95, 0);
    localAvatar.rightArm.rotation.set(0, 0, 0);
    localAvatar.leftArm.rotation.set(0, 0, 0);
    localAvatar.rightLeg.rotation.set(0, 0, 0);
    localAvatar.leftLeg.rotation.set(0, 0, 0);
  }

  triggerFaintCallback = () => {
    if (activeJob && activeJob.type === "faint_hospital") return;
    releaseCurrentStation();
    document.getElementById("action-modal").classList.add("hidden");
    resetAvatarPose();
    sfx.ambulance();
    notify("🚑 DESMAIO POR FRAQUEZA! Levado(a) para a Unidade de Saúde...");
    activeJob = {
      type: "faint_hospital", elapsed: 0, duration: 4.0, tickTimer: 0,
      onComplete: () => {
        player.position.set(17, 1.0, 19.5);
        const fee = Math.min(120, playerState.money);
        playerState.money = Math.round((playerState.money - fee) * 100) / 100;
        playerState.faintCount = (playerState.faintCount || 0) + 1;
        playerState.life = 35;
        playerState.isWeak = true;
        updateHUD();
        notify(`🏥 Atendimento de emergência concluído (taxa R$ ${fee.toFixed(2)}). Vá comer, beber água ou ir à Farmácia!`);
      }
    };
  };

  // =========================================================================
  // 10. CICLO DIA/NOITE, NUVEM VIRAL E LADRÃO NOTURNO
  // =========================================================================
  let simHour = 8.0;
  let lastCheckedHour = 8;

  function onNewDayStarts() {
    playerState.dayCount = (playerState.dayCount || 1) + 1;

    if (!playerState.ateToday || !playerState.drankToday) {
      playerState.isWeak = true;
      modifyStats({ life: -15 });
      notify("🥵 Novo dia sem comer ou beber água! Você ficou FRACO(A) (-15 VIDA).");
    }
    playerState.ateToday = false;
    playerState.drankToday = false;

    playerState.clothesDurability = Math.max(0, playerState.clothesDurability - 8);
    if (playerState.clothesDurability < 25) {
      modifyStats({ life: -4 });
      notify("👕 Sua roupa está velha/rasgada! Visite a Loja de Roupas.");
    }

    if (playerState.isSick) {
      modifyStats({ life: -10 });
      notify("🤧 Sua gripe piorou por falta de remédio (-10 VIDA). Vá à Farmácia!");
    }

    if (playerState.pet) {
      if (!playerState.pet.fedToday) {
        playerState.pet.healthy = false;
        notify(`🐾 ${playerState.pet.name} ficou com fome ontem! Compre ração no Supermercado ou Pet Shop.`);
      }
      playerState.pet.fedToday = false;
    }

    if (playerState.savings > 0) {
      const interest = Math.round(playerState.savings * 0.03 * 100) / 100;
      playerState.savings = Math.round((playerState.savings + interest) * 100) / 100;
      notify(`🌅 Poupança rendeu +R$ ${interest.toFixed(2)}!`);
    }
    if (playerState.loanDebt > 0) {
      playerState.loanDebt = Math.round(playerState.loanDebt * 1.02 * 100) / 100;
    }
    updateHUD();
  }

  function updateDayNightAndEvents(delta) {
    const prevHour = simHour;
    simHour = (simHour + delta * 0.14) % 24;
    if (simHour < prevHour) onNewDayStarts();

    const curIntHour = Math.floor(simHour);
    if (curIntHour !== lastCheckedHour) {
      lastCheckedHour = curIntHour;
      if (curIntHour === 11) {
        virusCloudActive = true;
        virusCloud.setEnabled(true);
        sfx.alert();
        notify("🦠 ALERTA SANITÁRIO: Uma nuvem viral surgiu na cidade! Proteja-se com máscara na Farmácia.");
      } else if (curIntHour === 16) {
        virusCloudActive = false;
        virusCloud.setEnabled(false);
      }

      if (curIntHour === 20) {
        sfx.alert();
        notify("🌙 Anoiteceu! Ladrão nas ruas — guarde dinheiro no Banco ou vá dormir!");
      }
    }

    if (virusImmunityTimer > 0) {
      virusImmunityTimer -= delta;
      if (virusImmunityTimer <= 0) {
        playerState.hasMask = false;
        updateHUD();
      }
    }

    const hh = String(curIntHour).padStart(2, "0");
    const mm = String(Math.floor((simHour % 1) * 60)).padStart(2, "0");
    const isNight = simHour >= 20 || simHour < 5.0;

    document.getElementById("time-icon").textContent = isNight ? "🌙" : "☀️";
    document.getElementById("time-clock").textContent = `Dia ${playerState.dayCount} • ${hh}:${mm}`;

    if (isNight) {
      scene.clearColor = BABYLON.Color4.Lerp(scene.clearColor, new BABYLON.Color4(0.05, 0.08, 0.18, 1), 0.05);
      hemi.intensity = 0.3; sun.intensity = 0.18;
      thiefRoot.setEnabled(true);
    } else {
      scene.clearColor = BABYLON.Color4.Lerp(scene.clearColor, new BABYLON.Color4(0.52, 0.78, 0.96, 1), 0.05);
      hemi.intensity = 0.82; sun.intensity = 0.85;
      thiefRoot.setEnabled(false);
    }
  }

  // =========================================================================
  // 11. INTERAÇÕES NOS PRÉDIOS, RANKING (0-100) E ECONOMIA ENTRE JOGADORES
  // =========================================================================
  function addActionBtn(container, title, sub, badge, fn, locked = false) {
    const btn = document.createElement("button");
    btn.className = "action-btn";
    btn.disabled = locked;
    btn.innerHTML = `<div><strong>${title}</strong><small>${sub}</small></div><span class="action-badge ${locked ? "locked" : ""}">${badge}</span>`;
    btn.onclick = fn;
    container.appendChild(btn);
  }

  function renderStationWorkButtons(body, baseId, roleTitle, posList, rewardMoney, rewardPts, clothesWear, opts = {}) {
    posList.forEach((pos, idx) => {
      const sid = `${baseId}_${idx}`;
      const occ = roomWorldState.stations[sid];
      const isBusy = occ && occ.uid !== playerState.uid && (Date.now() - occ.ts) < 12000;
      addActionBtn(
        body,
        `${roleTitle} — Vaga #${idx + 1}`,
        isBusy ? `Ocupado agora por ${occ.name}` : "Posto livre! Clique para iniciar turno",
        isBusy ? `OCUPADO (${occ.name.split(" ")[0]})` : `+R$ ${rewardMoney} | +${rewardPts} pts`,
        () => {
          tryLockAndStartWork({
            stationId: sid,
            stationLabel: `${roleTitle} #${idx + 1}`,
            type: opts.animType || "work",
            targetPos: pos,
            faceAngle: opts.faceAngle || 0,
            requiresFormalClothes: Boolean(opts.formal),
            requiresDiploma: Boolean(opts.diploma),
            startMsg: `💼 Trabalhando em ${roleTitle} (Vaga #${idx + 1})...`,
            onComplete: () => {
              playerState.clothesDurability = Math.max(0, playerState.clothesDurability - clothesWear);
              modifyStats({ money: rewardMoney, econPoints: rewardPts, life: opts.lifeCost || -10 });
              sfx.coin();
              notify(`💵 Turno concluído: +R$ ${rewardMoney},00 e +${rewardPts} pts!`);
            }
          });
        },
        isBusy
      );
    });
  }

  function openInteractionModal(target) {
    if (activeJob) return;
    const modal = document.getElementById("action-modal");
    const body = document.getElementById("modal-body");
    document.getElementById("modal-tag").textContent = target.tag;
    document.getElementById("modal-title").textContent = target.name;
    document.getElementById("modal-desc").textContent = target.description;
    body.innerHTML = "";

    if (target.isWaterFountain) {
      addActionBtn(body, "Beber Água Potável na Praça", "Hidratação pública gratuita!", "GRATUITO | Água OK | +6 VIDA", () => {
        playerState.drankToday = true;
        modifyStats({ life: 6 }); sfx.drinkWater();
        notify("💧 Hidratação concluída! (+6 VIDA).");
        modal.classList.add("hidden");
      });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "farmacia") {
      addActionBtn(body, "💊 Comprar Antigripal / Xarope (Cura Virose)", "Cura imediatamente o contágio da nuvem viral", "-R$ 45 | Cura Gripe | +12 VIDA", () => {
        if (playerState.money < 45) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        playerState.isSick = false;
        modifyStats({ money: -45, life: 12 }); sfx.heal();
        notify("💊 Antigripal tomado! Você está curado da virose.");
        modal.classList.add("hidden");
      });
      addActionBtn(body, "😷 Máscara & Kit Imunidade (Protege contra Nuvem Viral)", "Garante imunidade contra nuvens virais na cidade", "-R$ 30 | Imunidade Ativa", () => {
        if (playerState.money < 30) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        playerState.hasMask = true;
        virusImmunityTimer = 180;
        modifyStats({ money: -30, life: 5 }); sfx.heal();
        notify("😷 Proteção ativada! Você está imune à nuvem viral.");
        modal.classList.add("hidden");
      });
      addActionBtn(body, "🩹 Kit Primeiros Socorros", "Restaura +25 VIDA instantaneamente", "-R$ 55 | +25 VIDA", () => {
        if (playerState.money < 55) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        modifyStats({ money: -55, life: 25 }); sfx.heal();
        notify("🩹 Primeiros socorros aplicados! +25 VIDA.");
        modal.classList.add("hidden");
      });
      if (playerState.pet) {
        addActionBtn(body, `🧴 Vitamina & Vermífugo para ${playerState.pet.name}`, "Mantém seu pet saudável", "-R$ 35 | Pet Saudável", () => {
          if (playerState.money < 35) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          playerState.pet.healthy = true;
          modifyStats({ money: -35, econPoints: 10 }); sfx.petSound();
          notify(`🐾 ${playerState.pet.name} está saudável e feliz!`);
          modal.classList.add("hidden");
        });
      }
      renderStationWorkButtons(body, "farmacia_balcao", "Atendente / Farmacêutico", [{ x: 4, z: 11.5 }, { x: 6, z: 11.5 }], 220, 35, 4, { formal: true, lifeCost: -8 });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "roupas") {
      addActionBtn(body, "🪡 Costura & Reparo Rápido da Roupa Atual", "Restaura a durabilidade da sua roupa atual para 85%", "-R$ 35 | Durabilidade 85%", () => {
        if (playerState.money < 35) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        playerState.clothesDurability = 85;
        modifyStats({ money: -35, life: 5 }); sfx.success();
        notify("🪡 Roupa costurada e limpa! Durabilidade em 85%.");
        modal.classList.add("hidden");
      });

      CLOTHING_CATALOG.forEach((c) => {
        addActionBtn(body, `Comprar ${c.name}`, `${c.formal ? "Traje Formal (aceito em todos os empregos)" : "Traje Casual"} • Restaura roupa para 100%`, `-R$ ${c.price} | +${c.lifeBonus} VIDA`, () => {
          if (playerState.money < c.price) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          playerState.shirtColor = c.shirt;
          playerState.pantsColor = c.pants;
          playerState.clothesDurability = 100;
          modifyStats({ money: -c.price, life: c.lifeBonus });
          sfx.success();
          notify(`👔 Você vestiu ${c.name}! Todos na sala já veem seu novo visual.`);
          modal.classList.add("hidden");
        });
      });

      renderStationWorkButtons(body, "loja_roupas", "Consultor(a) de Moda", [{ x: -6, z: 11.5 }, { x: -4, z: 11.5 }], 190, 30, 3, { formal: true, lifeCost: -8 });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "petshop") {
      if (!playerState.pet) {
        PET_CATALOG.forEach((p) => {
          addActionBtn(body, `Adotar ${p.name}`, "Segue seu avatar 3D pela cidade e soma pontos de bem-estar!", `-R$ ${p.price}`, () => {
            if (playerState.money < p.price) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
            const petName = prompt(`Qual nome você quer dar para seu ${p.name}?`, "Rex") || "Amigão";
            playerState.pet = { typeId: p.id, name: petName.slice(0, 16), fedToday: true, healthy: true };
            modifyStats({ money: -p.price, life: 10, econPoints: 20 });
            sfx.petSound();
            sendRoomChat(`adotou um pet chamado ${playerState.pet.name}! 🐾`, true);
            modal.classList.add("hidden");
          });
        });
      } else {
        addActionBtn(body, `🍖 Alimentar e Dar Água para ${playerState.pet.name}`, "Garante o cuidado diário do seu pet", "-R$ 20 | Pet Alimentado", () => {
          if (playerState.money < 20) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          playerState.pet.fedToday = true;
          modifyStats({ money: -20, life: 6, econPoints: 8 });
          sfx.petSound();
          notify(`🐾 ${playerState.pet.name} comeu e bebeu água!`);
          modal.classList.add("hidden");
        });
      }
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "construtora") {
      addActionBtn(
        body,
        playerState.isBuilder ? "✅ Você já é Construtor(a) Civil Registrado(a)" : "👷 Registrar-se como Construtor(a) Civil",
        "Habilita você a ser contratado(a) por colegas para construir nos terrenos deles!",
        playerState.isBuilder ? "ATIVO" : "GRATUITO | Crachá 👷",
        () => {
          if (playerState.isBuilder) return notify("👷 Você já possui registro de Construtor(a)!");
          playerState.isBuilder = true;
          updateHUD();
          sfx.success();
          sendRoomChat("registrou-se como Construtor(a) Civil e está aceitando obras! 👷", true);
          openInteractionModal(target);
        }
      );

      renderStationWorkButtons(body, "construtora_obra", "Obra Pública Municipal", [{ x: 32, z: -11 }, { x: 36, z: -11 }], 240, 40, 12, { lifeCost: -12 });
      renderStationWorkButtons(body, "construtora_eng", "Engenheiro(a) Projetista (Com Diploma)", [{ x: 34, z: -11 }], 410, 65, 5, { diploma: true, formal: true, lifeCost: -8 });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "escola") {
      const info = document.createElement("div");
      info.className = "quiz-box";
      info.innerHTML = `<strong>📊 Frequência Escolar: ${playerState.schoolAttendance} / 25 aulas</strong><br><small>${playerState.hasDiploma ? "🎓 Diploma Conquistado! Clique em 'Ver Diploma' no topo." : "Assista às 25 aulas e conclua os 3 Quizzes para emitir seu Diploma Oficial!"}</small>`;
      body.appendChild(info);

      addActionBtn(body, "Sentar na Carteira e Assistir Aula (+1 Presença)", "Conta presença rumo às 25 aulas do Diploma", "+1 Aula | +15 pts", () => {
        playerState.schoolAttendance += 1;
        modifyStats({ econPoints: 15, life: 2 });
        sfx.success();
        notify(`🎓 Aula assistida! Frequência: ${playerState.schoolAttendance}/25 aulas.`);
        openInteractionModal(target);
      });

      SCHOOL_QUIZZES.forEach((qz) => {
        const done = playerState.completedMissions.includes(qz.id);
        const missingAtt = playerState.schoolAttendance < qz.minAttendance;
        const missingPrev = qz.requiresPrev && !playerState.completedMissions.includes(qz.requiresPrev);
        const locked = !done && (missingAtt || missingPrev);

        addActionBtn(
          body,
          qz.level,
          done ? `✅ Concluído (${qz.cert})` : (locked ? `🔒 Requer ${qz.minAttendance} aulas${qz.requiresPrev ? " e nível anterior" : ""}` : "Clique para responder e avançar"),
          done ? "APROVADO" : (locked ? "BLOQUEADO" : `+${qz.rewardPoints} pts`),
          () => {
            if (done) return notify("✅ Você já concluiu esta avaliação!");
            body.innerHTML = `<div class="quiz-box"><strong>${qz.level}</strong><p style="margin-top:8px;">${qz.question}</p><div class="quiz-options" id="q-opts"></div></div>`;
            const opts = body.querySelector("#q-opts");
            qz.options.forEach((opt) => {
              const ob = document.createElement("button");
              ob.className = "quiz-opt";
              ob.textContent = opt.text;
              ob.onclick = () => {
                if (opt.correct) {
                  playerState.completedMissions.push(qz.id);
                  playerState.educationLevel = qz.cert;
                  modifyStats({ econPoints: qz.rewardPoints, life: 5 });
                  sfx.success();
                  if (qz.id === "quiz-nivel-3") {
                    playerState.hasDiploma = true;
                    playerState.diplomaDate = new Date().toLocaleDateString("pt-BR");
                    updateHUD();
                    modal.classList.add("hidden");
                    sendRoomChat("conquistou o DIPLOMA OFICIAL da cidade! 🎓🎉", true);
                    openDiplomaModal();
                  } else {
                    notify(`✅ Parabéns! Você conquistou: ${qz.cert}!`);
                    openInteractionModal(target);
                  }
                } else {
                  sfx.alert();
                  notify("💡 Resposta incorreta! Tente novamente.");
                }
              };
              opts.appendChild(ob);
            });
          },
          locked
        );
      });
      modal.classList.remove("hidden");
      return;
    }

    if (target.isLot) {
      const lData = roomWorldState.lots[target.id];
      const isMine = lData && lData.ownerUid === playerState.uid;

      if (!lData || !lData.ownerUid) {
        addActionBtn(body, `Comprar Escritura do ${target.name}`, "Terreno 14x14m permanente nas 3 aulas", "-R$ 950 | +50 pts", async () => {
          if (playerState.ownedLotId) return notify("⚠️ Você já possui um terreno!");
          if (playerState.money < 950) { sfx.alert(); return notify("⚠️ Saldo insuficiente (R$ 950,00)."); }
          playerState.ownedLotId = target.id;
          modifyStats({ money: -950, econPoints: 50, life: 5 });
          await saveLotToRoom(target.id, {
            ownerUid: playerState.uid,
            ownerName: playerState.name,
            forSalePrice: 0,
            contractorUid: "",
            contractorName: "",
            blocks: [],
            furniture: []
          });
          sfx.coin();
          notify("📜 Terreno adquirido! Use [B] para construir ou contrate um colega Construtor!");
          modal.classList.add("hidden");
        });
      } else if (isMine) {
        addActionBtn(body, "Construir no Meu Terreno [Tecla B]", "Abre o inventário de blocos, telhas, cercas e tintas", "Tecla [B]", () => {
          activeEditorMode = "build"; renderHotbar(); modal.classList.add("hidden");
        });
        addActionBtn(body, "Mobiliar Minha Casa [Tecla M]", "Posiciona cama, sofá, geladeira, fogão e TV", "Tecla [M]", () => {
          activeEditorMode = "furniture"; renderHotbar(); modal.classList.add("hidden");
        });

        const builders = Array.from(remotePlayers.values()).map((r) => r.data).filter((d) => d.isBuilder);
        if (builders.length > 0) {
          const box = document.createElement("div");
          box.className = "quiz-box";
          box.innerHTML = `<strong>👷 Contratar Colega Construtor para Obra</strong><small style="display:block;color:#94a3b8;margin-top:3px;">Libera permissão para o colega construir aqui e transfere o pagamento combinado.</small>
            <div class="inline-form">
              <select id="sel-builder">${builders.map((b) => `<option value="${b.uid}">${b.name}</option>`).join("")}</select>
              <input id="inp-build-pay" type="number" min="50" max="5000" value="300" placeholder="Valor R$">
              <button id="btn-hire-builder" class="primary-btn">Contratar & Pagar</button>
            </div>`;
          body.appendChild(box);
          box.querySelector("#btn-hire-builder").onclick = async () => {
            const bUid = box.querySelector("#sel-builder").value;
            const pay = Number(box.querySelector("#inp-build-pay").value) || 0;
            const bObj = builders.find((b) => b.uid === bUid);
            if (!bObj || pay <= 0 || playerState.money < pay) { sfx.alert(); return notify("⚠️ Saldo insuficiente ou valor inválido."); }
            modifyStats({ money: -pay, econPoints: 20 });
            await saveLotToRoom(target.id, { ...lData, contractorUid: bObj.uid, contractorName: bObj.name });
            if (firebaseReady && db && currentRoomId) {
              await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").add({
                type: "pix", fromUid: playerState.uid, fromName: playerState.name, toUid: bObj.uid, amount: pay,
                reason: `Contrato de Obra no ${target.name}`
              });
            }
            sfx.coin();
            notify(`👷 ${bObj.name} contratado(a) e pago(a) com R$ ${pay.toFixed(2)}!`);
            modal.classList.add("hidden");
          };
        }

        const sellBox = document.createElement("div");
        sellBox.className = "quiz-box";
        sellBox.innerHTML = `<strong>🏡 Vender Terreno/Casa para Colega da Sala</strong>
          <div class="inline-form">
            <input id="inp-sell-price" type="number" min="200" value="${lData.forSalePrice || 1500}" placeholder="Preço R$">
            <button id="btn-list-sale" class="secondary-btn">${lData.forSalePrice ? "Atualizar Preço" : "Anunciar Venda"}</button>
          </div>`;
        body.appendChild(sellBox);
        sellBox.querySelector("#btn-list-sale").onclick = async () => {
          const price = Number(sellBox.querySelector("#inp-sell-price").value) || 0;
          await saveLotToRoom(target.id, { ...lData, forSalePrice: price });
          sfx.success();
          sendRoomChat(`colocou o ${target.name} à venda por R$ ${price.toFixed(2)}! 🏡`, true);
          modal.classList.add("hidden");
        };
      } else {
        if (playerState.isBuilder && lData.contractorUid === playerState.uid) {
          addActionBtn(body, "👷 Abrir Ferramentas de Obra (Contrato Ativo)", "Você foi contratado para construir neste terreno!", "Tecla [B]", () => {
            activeEditorMode = "build"; renderHotbar(); modal.classList.add("hidden");
          });
        }
        if (lData.forSalePrice && lData.forSalePrice > 0) {
          addActionBtn(body, `Comprar Imóvel de ${lData.ownerName}`, "Transfere escritura, casa construída e móveis para você!", `-R$ ${lData.forSalePrice}`, async () => {
            if (playerState.ownedLotId) return notify("⚠️ Você já possui um terreno!");
            if (playerState.money < lData.forSalePrice) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
            const price = lData.forSalePrice;
            modifyStats({ money: -price, econPoints: 45 });
            playerState.ownedLotId = target.id;
            await saveLotToRoom(target.id, {
              ...lData, ownerUid: playerState.uid, ownerName: playerState.name, forSalePrice: 0, contractorUid: "", contractorName: ""
            });
            if (firebaseReady && db && currentRoomId) {
              await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").add({
                type: "lot_sold", fromUid: playerState.uid, fromName: playerState.name, toUid: lData.ownerUid, amount: price, lotName: target.name
              });
            }
            sfx.success();
            notify(`🎉 Você comprou o imóvel de ${lData.ownerName}!`);
            modal.classList.add("hidden");
          });
        } else {
          body.innerHTML = `<div class="quiz-box">Proprietário atual: <strong>${lData.ownerName}</strong>. Este imóvel não está anunciado à venda no momento.</div>`;
        }
      }
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "fabrica") {
      renderStationWorkButtons(body, "fabrica_linha", "Linha de Montagem Eletrônica", [{ x: -36, z: -11 }, { x: -34, z: -11 }, { x: -32, z: -11 }], 210, 35, 10);
    } else if (target.id === "fazenda") {
      renderStationWorkButtons(body, "fazenda_canteiro", "Canteiro Agrícola", [{ x: -5, z: -38 }, { x: 0, z: -38 }, { x: 5, z: -38 }], 185, 30, 10);
      addActionBtn(body, "Colher Hortaliças Frescas", "Alimentação natural gratuita", "Gratuito | Comida OK | +10 VIDA", () => {
        playerState.ateToday = true; modifyStats({ life: 10 }); sfx.heal(); modal.classList.add("hidden");
      });
    } else if (target.id === "oficina") {
      renderStationWorkButtons(body, "oficina_box", "Box de Manutenção Mecânica", [{ x: 14, z: -26 }, { x: 18, z: -26 }], 235, 38, 12);
    } else if (target.id === "moveis") {
      renderStationWorkButtons(body, "moveis_doca", "Entrega de Móveis", [{ x: 32, z: -26 }, { x: 36, z: -26 }], 180, 28, 9);
      Object.values(FURNITURE_CATALOG).forEach((item) => {
        const owned = (playerState.furnitureInventory && playerState.furnitureInventory[item.id]) || 0;
        addActionBtn(body, `Comprar ${item.name} (Mochila: ${owned})`, "Use [M] no seu terreno", `-R$ ${item.price}`, () => {
          if (playerState.money < item.price) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          modifyStats({ money: -item.price });
          playerState.furnitureInventory[item.id] = owned + 1;
          sfx.coin(); openInteractionModal(target);
        });
      });
    } else if (target.id === "carros") {
      renderStationWorkButtons(body, "carros_lava", "Lavagem Automotiva", [{ x: -36, z: -28 }, { x: -32, z: -28 }], 160, 24, 9);
      renderStationWorkButtons(body, "carros_vendas", "Consultor(a) de Vendas (Com Diploma)", [{ x: -35, z: -26 }, { x: -33, z: -26 }], 360, 55, 4, { diploma: true, formal: true, lifeCost: -8 });
      if (!playerState.hasCar) {
        addActionBtn(body, "Comprar Carro Próprio", "Estaciona na frente do seu terreno", "-R$ 3.500 | +120 pts", () => {
          if (!playerState.ownedLotId) return notify("⚠️ Compre um terreno primeiro!");
          if (playerState.money < 3500) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          playerState.hasCar = true; modifyStats({ money: -3500, econPoints: 120, life: 10 });
          syncWorldVisualsFromRoom(); sfx.success(); modal.classList.add("hidden");
        });
      }
    } else if (target.id === "banco") {
      addActionBtn(body, "Depositar R$ 200 na Poupança", "Rende +3%/dia e protege contra assalto noturno", "Depositar R$ 200", () => {
        const amt = Math.min(200, playerState.money);
        if (amt <= 0) return notify("⚠️ Sem saldo na carteira.");
        modifyStats({ money: -amt, econPoints: 8 });
        playerState.savings = Math.round((playerState.savings + amt) * 100) / 100;
        sfx.coin(); updateHUD(); openInteractionModal(target);
      });
      addActionBtn(body, "Sacar R$ 200 da Poupança", `Saldo Poupança: R$ ${playerState.savings.toFixed(2)}`, "Sacar R$ 200", () => {
        const amt = Math.min(200, playerState.savings);
        if (amt <= 0) return notify("⚠️ Poupança zerada.");
        playerState.savings = Math.round((playerState.savings - amt) * 100) / 100;
        modifyStats({ money: amt });
        sfx.coin(); updateHUD(); openInteractionModal(target);
      });
      renderStationWorkButtons(body, "banco_guiche", "Atendimento Bancário (Traje Formal)", [{ x: 33, z: 20 }, { x: 35, z: 20 }], 200, 30, 3, { formal: true, lifeCost: -8 });
      renderStationWorkButtons(body, "banco_analista", "Analista Financeiro (Diploma + Traje Formal)", [{ x: 34, z: 20 }], 380, 60, 3, { diploma: true, formal: true, lifeCost: -7 });
    } else if (target.id === "escritorio") {
      renderStationWorkButtons(body, "escritorio_mesa", "Assistente Administrativo (Traje Formal)", [{ x: -35, z: 12 }, { x: -33, z: 12 }], 200, 30, 3, { formal: true, lifeCost: -8 });
      renderStationWorkButtons(body, "escritorio_gestor", "Gestor(a) Contábil (Diploma + Traje Formal)", [{ x: -34, z: 12 }], 390, 65, 3, { diploma: true, formal: true, lifeCost: -7 });
    } else if (target.id === "deposito") {
      Object.values(MATERIALS_CATALOG).forEach((item) => {
        const owned = playerState.inventory[item.id] || 0;
        addActionBtn(body, `Comprar ${item.name} (Mochila: ${owned})`, "Material de construção", `-R$ ${item.price}`, () => {
          if (playerState.money < item.price) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          modifyStats({ money: -item.price }); playerState.inventory[item.id] = owned + 1;
          sfx.coin(); renderHotbar(); openInteractionModal(target);
        });
      });
    } else if (target.id === "restaurante") {
      addActionBtn(body, "Prato Feito + Água Mineral", "Garante comida e água do dia", "-R$ 45 | +22 VIDA", () => {
        if (playerState.money < 45) return notify("⚠️ Saldo insuficiente.");
        playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
        modifyStats({ money: -45, life: 22 }); sfx.heal(); modal.classList.add("hidden");
      });
    } else if (target.id === "mercado") {
      addActionBtn(body, "Cesta de Mantimentos + Água", "Abastece alimentação e hidratação", "-R$ 65 | +18 VIDA", () => {
        if (playerState.money < 65) return notify("⚠️ Saldo insuficiente.");
        playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
        modifyStats({ money: -65, life: 18 }); sfx.heal(); modal.classList.add("hidden");
      });
    } else if (target.id === "hotel") {
      addActionBtn(body, "Dormir no Hotel (Protegido do Ladrão Noturno)", "Amanhece com energia renovada", "-R$ 60 | +25 VIDA", () => {
        if (playerState.money < 60) return notify("⚠️ Saldo insuficiente.");
        simHour = 7.0; modifyStats({ money: -60, life: 25 }); sfx.heal(); modal.classList.add("hidden");
      });
    } else if (target.id === "hospital") {
      addActionBtn(body, "Check-up Preventivo Gratuito", "Consulta clínica e cura de virose", "GRATUITO | +15 VIDA", () => {
        playerState.isSick = false; modifyStats({ life: 15 }); sfx.heal(); modal.classList.add("hidden");
      });
    } else if (target.id === "prefeitura") {
      const total = playerState.money + playerState.savings;
      addActionBtn(body, "Solicitar Cesta Básica de Emergência", total < 50 ? "Disponível pois seu saldo está abaixo de R$ 50" : "Exclusivo para quem ficou sem recursos", total < 50 ? "GRATUITO | +28 VIDA" : "BLOQUEADO", () => {
        playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
        modifyStats({ life: 28 }); sfx.success(); modal.classList.add("hidden");
      }, total >= 50);
    } else if (target.id === "cultura") {
      addActionBtn(body, "Tocar Violão no Palco", "Recupera bem-estar e alegria", "Gratuito | +18 VIDA", () => {
        modifyStats({ life: 18, econPoints: 15 }); sfx.guitarStrum(); modal.classList.add("hidden");
      });
    } else if (target.id === "igreja") {
      addActionBtn(body, "Momento de Oração e Reflexão", "Paz interior e renovação", "Voluntário | +16 VIDA", () => {
        modifyStats({ life: 16 }); sfx.chime(); modal.classList.add("hidden");
      });
    } else if (target.id === "esporte") {
      addActionBtn(body, "Jogar Futebol na Arena", "Atividade física gratuita", "Gratuito | +20 VIDA", () => {
        modifyStats({ life: 20 }); sfx.kick(); modal.classList.add("hidden");
      });
    } else if (target.isBench) {
      const book = BOOK_TITLES[Math.floor(Math.random() * BOOK_TITLES.length)];
      addActionBtn(body, `Ler "${book}" no Banco`, "Leitura tranquila na praça", "Gratuito | +14 VIDA", () => {
        modifyStats({ life: 14, econPoints: 10 }); sfx.pageTurn(); modal.classList.add("hidden");
      });
    }

    modal.classList.remove("hidden");
  }

  // =========================================================================
  // 12. INTERAÇÃO SOCIAL & NEGÓCIOS ENTRE COLEGAS (PIX, EMPRÉSTIMO E RANKING)
  // =========================================================================
  async function handleIncomingOffer(offer) {
    if (offer.processed) return;
    if (firebaseReady && db && currentRoomId) {
      await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").doc(offer.id).update({ processed: true }).catch(() => {});
    }

    if (offer.type === "pix") {
      modifyStats({ money: offer.amount });
      sfx.coin();
      notify(`💸 Você recebeu um PIX de R$ ${offer.amount.toFixed(2)} de ${offer.fromName} (${offer.reason || "Transferência"})!`);
    } else if (offer.type === "lot_sold") {
      playerState.ownedLotId = null;
      modifyStats({ money: offer.amount, econPoints: 30 });
      sfx.coin();
      notify(`🏡 ${offer.fromName} comprou seu imóvel (${offer.lotName}) por R$ ${offer.amount.toFixed(2)}!`);
    } else if (offer.type === "loan_offer") {
      const accept = confirm(`🤝 ${offer.fromName} ofereceu um empréstimo de R$ ${offer.amount.toFixed(2)} (total a devolver: R$ ${offer.totalToRepay.toFixed(2)}). Deseja aceitar?`);
      if (accept) {
        playerState.peerDebt += offer.totalToRepay;
        playerState.peerCreditorUid = offer.fromUid;
        playerState.peerCreditorName = offer.fromName;
        modifyStats({ money: offer.amount });
        sfx.coin();
        sendRoomChat(`aceitou empréstimo de R$ ${offer.amount.toFixed(2)} de ${offer.fromName}. 🤝`, true);
      } else if (firebaseReady && db && currentRoomId) {
        await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").add({
          type: "pix", fromUid: playerState.uid, fromName: playerState.name, toUid: offer.fromUid, amount: offer.amount,
          reason: "Empréstimo recusado (devolução)"
        });
      }
    }
  }

  function openSocialModal() {
    const modal = document.getElementById("action-modal");
    const body = document.getElementById("modal-body");
    document.getElementById("modal-tag").textContent = "ECONOMIA COLABORATIVA";
    document.getElementById("modal-title").textContent = "Colegas na Sala • PIX & Empréstimos";
    document.getElementById("modal-desc").textContent = "Transfira dinheiro (PIX), empreste para um colega ou quite dívidas.";
    body.innerHTML = "";

    if (playerState.peerDebt > 0) {
      addActionBtn(body, `Quitar Dívida com ${playerState.peerCreditorName}`, `Valor total a devolver: R$ ${playerState.peerDebt.toFixed(2)}`, `-R$ ${playerState.peerDebt.toFixed(2)}`, async () => {
        if (playerState.money < playerState.peerDebt) { sfx.alert(); return notify("⚠️ Saldo insuficiente para quitar."); }
        const val = playerState.peerDebt;
        const toUid = playerState.peerCreditorUid;
        playerState.peerDebt = 0;
        playerState.peerCreditorUid = "";
        playerState.peerCreditorName = "";
        modifyStats({ money: -val, econPoints: 25 });
        if (firebaseReady && db && currentRoomId) {
          await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").add({
            type: "pix", fromUid: playerState.uid, fromName: playerState.name, toUid, amount: val, reason: "Pagamento de empréstimo"
          });
        }
        sfx.success();
        notify("✅ Dívida quitada com seu colega! (+25 pts)");
        modal.classList.add("hidden");
      });
    }

    const peers = Array.from(remotePlayers.values()).map((r) => r.data);
    if (peers.length === 0) {
      body.innerHTML += `<div class="quiz-box">Nenhum outro colega conectado nesta sala no momento.</div>`;
    } else {
      const box = document.createElement("div");
      box.className = "quiz-box";
      box.innerHTML = `<strong>Enviar PIX ou Empréstimo para Colega</strong>
        <div class="inline-form">
          <select id="peer-select">${peers.map((p) => `<option value="${p.uid}">${p.name}${p.isBuilder ? " 👷" : ""}</option>`).join("")}</select>
          <input id="peer-amount" type="number" min="10" max="10000" value="100" placeholder="Valor R$">
        </div>
        <div class="inline-form">
          <button id="btn-send-pix" class="primary-btn">💸 Enviar PIX Direto</button>
          <button id="btn-send-loan" class="secondary-btn">🤝 Emprestar (+10% juros)</button>
        </div>`;
      body.appendChild(box);

      box.querySelector("#btn-send-pix").onclick = async () => {
        const toUid = box.querySelector("#peer-select").value;
        const amt = Number(box.querySelector("#peer-amount").value) || 0;
        if (amt <= 0 || playerState.money < amt) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        modifyStats({ money: -amt });
        if (firebaseReady && db && currentRoomId) {
          await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").add({
            type: "pix", fromUid: playerState.uid, fromName: playerState.name, toUid, amount: amt, reason: "PIX entre colegas"
          });
        }
        sfx.coin();
        notify(`💸 PIX de R$ ${amt.toFixed(2)} enviado!`);
        modal.classList.add("hidden");
      };

      box.querySelector("#btn-send-loan").onclick = async () => {
        const toUid = box.querySelector("#peer-select").value;
        const amt = Number(box.querySelector("#peer-amount").value) || 0;
        if (amt <= 0 || playerState.money < amt) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        modifyStats({ money: -amt });
        if (firebaseReady && db && currentRoomId) {
          await db.collection("vida_na_terra_salas").doc(currentRoomId).collection("ofertas").add({
            type: "loan_offer", fromUid: playerState.uid, fromName: playerState.name, toUid,
            amount: amt, totalToRepay: Math.round(amt * 1.1 * 100) / 100
          });
        }
        sfx.coin();
        notify(`🤝 Proposta de empréstimo de R$ ${amt.toFixed(2)} enviada!`);
        modal.classList.add("hidden");
      };
    }
    modal.classList.remove("hidden");
  }

  async function openRankingModal() {
    const modal = document.getElementById("action-modal");
    const body = document.getElementById("modal-body");
    document.getElementById("modal-tag").textContent = "AVALIAÇÃO DAS 3 AULAS";
    document.getElementById("modal-title").textContent = "🏆 Ranking da Sala (Nota 0 a 100)";
    document.getElementById("modal-desc").textContent = "Pontuação composta por Educação (20), Vivência/Dias (20), Saúde/Pet (15), Finanças (25) e Moradia/Colaboração (20).";
    body.innerHTML = `<div class="quiz-box">Carregando classificação...</div>`;
    modal.classList.remove("hidden");

    let list = [];
    if (firebaseReady && db && currentRoomId) {
      const snap = await db.collection(FIREBASE_COLLECTION).where("roomId", "==", currentRoomId).get().catch(() => null);
      if (snap) snap.forEach((d) => list.push(d.data()));
    }
    if (list.length === 0) list.push(playerState);
    list.sort((a, b) => (b.finalGrade || 0) - (a.finalGrade || 0));

    body.innerHTML = list.map((st, idx) => `
      <div class="action-btn" style="cursor:default;">
        <div>
          <strong>#${idx + 1} • ${st.name} ${st.hasDiploma ? "🎓" : ""}</strong>
          <small>Aulas: ${st.schoolAttendance || 0}/25 • Dias vividos: ${st.dayCount || 1} • Saldo: R$ ${((st.money || 0) + (st.savings || 0)).toFixed(0)}</small>
        </div>
        <span class="action-badge">${st.finalGrade || 0} / 100 pts</span>
      </div>
    `).join("");
  }

  function openDiplomaModal() {
    document.getElementById("diploma-student-name").textContent = playerState.name;
    document.getElementById("diploma-room").textContent = currentRoomName || "Turma Oficial";
    document.getElementById("diploma-date").textContent = playerState.diplomaDate || new Date().toLocaleDateString("pt-BR");
    document.getElementById("diploma-grade").textContent = `${playerState.finalGrade} / 100 pontos`;
    document.getElementById("diploma-modal").classList.remove("hidden");
  }

  document.getElementById("btn-ranking").onclick = openRankingModal;
  document.getElementById("btn-social").onclick = openSocialModal;
  document.getElementById("btn-diploma-view").onclick = openDiplomaModal;
  document.getElementById("btn-print-diploma").onclick = () => window.print();
  document.getElementById("btn-close-diploma").onclick = () => document.getElementById("diploma-modal").classList.add("hidden");
  document.getElementById("modal-close").onclick = () => document.getElementById("action-modal").classList.add("hidden");

  // =========================================================================
  // 13. LOGIN GOOGLE, ESCOLHA DE AVATAR (3M/3H) E LOBBY DE SALAS PERSISTENTES
  // =========================================================================
  const avatarGrid = document.getElementById("avatar-grid");
  AVATAR_PRESETS.forEach((av) => {
    const card = document.createElement("div");
    card.className = `avatar-option ${av.id === 1 ? "selected" : ""}`;
    card.dataset.avid = av.id;
    card.innerHTML = `<div class="av-swatch" style="background:${av.shirt};"></div><strong>${av.name}</strong><small>${av.gender === "F" ? "Feminino" : "Masculino"}</small>`;
    card.onclick = () => {
      avatarGrid.querySelectorAll(".avatar-option").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
      playerState.avatarId = av.id;
      playerState.shirtColor = av.shirt;
      playerState.pantsColor = av.pants;
      rebuildLocalAvatarModel(av.id);
    };
    avatarGrid.appendChild(card);
  });

  async function loadRoomsList() {
    const listEl = document.getElementById("rooms-list");
    if (!firebaseReady || !db) {
      listEl.innerHTML = `<div class="empty-rooms">Firebase offline. Crie uma sala local abaixo.</div>`;
      return;
    }
    const snap = await db.collection("vida_na_terra_salas").orderBy("createdAt", "desc").limit(20).get().catch(() => null);
    if (!snap || snap.empty) {
      listEl.innerHTML = `<div class="empty-rooms">Nenhuma sala criada ainda. Crie a sala da sua turma abaixo!</div>`;
      return;
    }
    listEl.innerHTML = "";
    snap.forEach((doc) => {
      const r = doc.data();
      const row = document.createElement("div");
      row.className = "room-item";
      row.innerHTML = `<div><strong>${r.name} ${r.password ? "🔒" : "🌐"}</strong><small>Criada por ${r.creatorName || "Turma"}</small></div>
        <button class="primary-btn">Entrar</button>`;
      row.querySelector("button").onclick = () => joinRoom(doc.id, r.name, r.password || "");
      listEl.appendChild(row);
    });
  }

  async function joinRoom(roomId, roomName, roomPass) {
    if (roomPass) {
      const typed = prompt(`Digite a senha da sala "${roomName}":`);
      if (typed !== roomPass) return notify("❌ Senha incorreta!");
    }
    currentRoomId = roomId;
    currentRoomName = roomName;

    if (firebaseReady && db && currentUser) {
      const docId = `${roomId}_${currentUser.uid}`;
      const snap = await db.collection(FIREBASE_COLLECTION).doc(docId).get().catch(() => null);
      if (snap && snap.exists) {
        Object.assign(playerState, snap.data());
        playerState.sessionsAttended = (playerState.sessionsAttended || 1) + 1;
        rebuildLocalAvatarModel(playerState.avatarId);
      }
    }

    started = true;
    if (welcomeScreen) welcomeScreen.classList.add("hidden");
    attachMultiplayerListeners(roomId);
    updateHUD();
    sendRoomChat("entrou na cidade! 👋", true);
    canvas.focus();
    notify(`🏙️ Bem-vindo(a) à sala "${roomName}", ${playerState.name}!`);
  }

  document.getElementById("google-login-btn").onclick = async () => {
    if (!firebaseReady || !auth) return notify("⚠️ Firebase Auth não inicializado.");
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      const result = await auth.signInWithPopup(provider);
      currentUser = result.user;
    } catch (err) {
      notify(`⚠️ Erro no Login Google: ${err.message}`);
    }
  };

  if (firebaseReady && auth) {
    auth.onAuthStateChanged((user) => {
      if (user) {
        currentUser = user;
        playerState.uid = user.uid;
        playerState.name = user.displayName || "Estudante";
        playerState.email = user.email || "";
        playerState.photoURL = user.photoURL || "";

        document.getElementById("auth-step").classList.add("hidden");
        document.getElementById("lobby-step").classList.remove("hidden");
        document.getElementById("lobby-user-name").textContent = playerState.name;
        document.getElementById("lobby-user-email").textContent = playerState.email;
        if (user.photoURL) {
          document.getElementById("lobby-user-photo").src = user.photoURL;
          const hudImg = document.getElementById("hud-avatar-photo");
          hudImg.src = user.photoURL;
          hudImg.classList.remove("hidden");
        }
        loadRoomsList();
      } else {
        currentUser = null;
        document.getElementById("auth-step").classList.remove("hidden");
        document.getElementById("lobby-step").classList.add("hidden");
      }
    });
  }

  document.getElementById("logout-btn").onclick = () => auth && auth.signOut();
  document.getElementById("refresh-rooms-btn").onclick = loadRoomsList;
  document.getElementById("btn-sair-sala").onclick = () => location.reload();

  document.getElementById("create-room-btn").onclick = async () => {
    const rName = document.getElementById("new-room-name").value.trim() || `Sala de ${playerState.name.split(" ")[0]}`;
    const rPass = document.getElementById("new-room-pass").value.trim();
    const roomId = rName.toLowerCase().replace(/[^a-z0-9]/g, "_") + "_" + Math.floor(100 + Math.random() * 900);
    if (firebaseReady && db) {
      await db.collection("vida_na_terra_salas").doc(roomId).set({
        name: rName,
        password: rPass,
        creatorUid: playerState.uid,
        creatorName: playerState.name,
        createdAt: Date.now(),
        lots: {},
        stations: {}
      });
    }
    joinRoom(roomId, rName, rPass);
  };

  // =========================================================================
  // 14. CONTROLES DE TECLADO E LOOP PRINCIPAL 3D
  // =========================================================================
  const keys = Object.create(null);
  let nearbyTarget = null;
  let walkCycle = 0;
  let paintIndex = 0;

  window.addEventListener("keydown", (e) => {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (!started || activeJob) return;

    if (k === "e" && nearbyTarget) openInteractionModal(nearbyTarget);
    if (k === "p" && playerState.pet) {
      modifyStats({ life: 5 });
      sfx.petSound();
      notify(`🐾 Você brincou com ${playerState.pet.name}! (+5 VIDA)`);
    }
    if (k === "b") {
      activeEditorMode = activeEditorMode === "build" ? null : "build";
      renderHotbar();
    }
    if (k === "m") {
      activeEditorMode = activeEditorMode === "furniture" ? null : "furniture";
      renderHotbar();
    }
    if (activeEditorMode === "build" && ["1", "2", "3", "4", "5", "6", "7"].includes(k)) {
      selectedToolIndex = Number(k) - 1; renderHotbar();
    }
    if (activeEditorMode === "furniture" && ["1", "2", "3", "4", "5", "6"].includes(k)) {
      selectedFurnitureIndex = Number(k) - 1; renderHotbar();
    }
    if (activeEditorMode === "build" && k === "c") {
      paintIndex = (paintIndex + 1) % PAINT_COLORS.length;
      playerState.selectedPaintColor = PAINT_COLORS[paintIndex].hex;
      selectedToolIndex = 6; renderHotbar();
    }
    if (activeEditorMode === "build" && k === " ") placeOrPaintBlock();
    if (activeEditorMode === "furniture" && k === " ") placeFurnitureItem();
    if (activeEditorMode && k === "x") removeLastItemAtCursor();
    if (k === "escape") document.getElementById("action-modal").classList.add("hidden");
  });

  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

  const ALL_INTERACTABLES = [FOUNTAIN_DRINKER, ...BENCHES, ...BUILDINGS, ...LOTS];

  engine.runRenderLoop(() => {
    const delta = Math.min(engine.getDeltaTime() / 1000, 0.05);
    const isModalOpen = !document.getElementById("action-modal").classList.contains("hidden");

    remotePlayers.forEach((rp) => {
      rp.root.position = BABYLON.Vector3.Lerp(rp.root.position, rp.targetPos, 0.2);
      rp.root.rotation.y = rp.targetRot;
      if (rp.petMesh) {
        const petTarget = rp.root.position.add(new BABYLON.Vector3(-0.9, -1.0, -0.7));
        rp.petMesh.position = BABYLON.Vector3.Lerp(rp.petMesh.position, petTarget, 0.12);
      }
    });

    if (started) {
      updateDayNightAndEvents(delta);

      if (virusCloud.isEnabled()) {
        virusAngle += delta * 0.45;
        virusCloud.position.x = Math.cos(virusAngle) * 22;
        virusCloud.position.z = Math.sin(virusAngle * 0.8) * 18;
        const distVirus = Math.hypot(player.position.x - virusCloud.position.x, player.position.z - virusCloud.position.z);
        if (distVirus < 2.2 && !playerState.isSick && !playerState.hasMask && !playerState.ownedLotId) {
          playerState.isSick = true;
          sfx.alert();
          updateHUD();
          notify("🤧 Você atravessou a nuvem viral e pegou gripe! Vá à Farmácia comprar Antigripal.");
        }
      }

      if (thiefRoot.isEnabled()) {
        thiefAngle += delta * 0.65;
        thiefRoot.position.x = Math.cos(thiefAngle) * 14;
        thiefRoot.position.z = Math.sin(thiefAngle) * 14;
        if (robberyCooldown > 0) robberyCooldown -= delta;
        const distThief = Math.hypot(player.position.x - thiefRoot.position.x, player.position.z - thiefRoot.position.z);
        if (robberyCooldown <= 0 && distThief < 1.65 && playerState.money > 0) {
          const stolen = playerState.money;
          modifyStats({ money: -stolen, life: -5 });
          robberyCooldown = 14;
          sfx.robbery();
          notify(`🦹 ASSALTO NOTURNO! O ladrão levou R$ ${stolen.toFixed(2)} da sua carteira!`);
        }
      }
    }

    if (started && activeJob) {
      activeJob.elapsed += delta;
      walkCycle += delta * 12;
      localAvatar.rightArm.rotation.x = -1.1 + Math.sin(walkCycle) * 0.45;
      localAvatar.leftArm.rotation.x = -0.9 + Math.cos(walkCycle) * 0.35;
      broadcastMyPosition(false);

      if (activeJob.elapsed >= activeJob.duration) {
        const fin = activeJob;
        activeJob = null;
        resetAvatarPose();
        releaseCurrentStation();
        fin.onComplete();
      }
    } else if (started && !isModalOpen) {
      const forward = camera.getForwardRay().direction;
      forward.y = 0; forward.normalize();
      const right = BABYLON.Vector3.Cross(BABYLON.Axis.Y, forward).normalize();

      const move = BABYLON.Vector3.Zero();
      if (keys["w"] || keys["arrowup"]) move.addInPlace(forward);
      if (keys["s"] || keys["arrowdown"]) move.subtractInPlace(forward);
      if (keys["d"] || keys["arrowright"]) move.addInPlace(right);
      if (keys["a"] || keys["arrowleft"]) move.subtractInPlace(right);

      const weakState = playerState.isWeak || playerState.isSick || playerState.life < 30;
      const isMoving = move.lengthSquared() > 0;

      if (isMoving) {
        move.normalize();
        const running = Boolean(keys["shift"]) && !weakState;
        const speed = weakState ? 2.6 : (running ? 11.5 : 6.2);
        const vel = move.scale(speed * delta);
        vel.y = 0;
        player.moveWithCollisions(vel);
        player.position.y = 1.0;
        player.rotation.y = Math.atan2(move.x, move.z);

        walkCycle += delta * (running ? 14 : 9);
        const swing = Math.sin(walkCycle) * (weakState ? 0.25 : 0.65);
        localAvatar.leftLeg.rotation.x = swing;
        localAvatar.rightLeg.rotation.x = -swing;
        localAvatar.leftArm.rotation.x = -swing * 0.8;
        localAvatar.rightArm.rotation.x = swing * 0.8;
      } else {
        localAvatar.leftLeg.rotation.x *= 0.8;
        localAvatar.rightLeg.rotation.x *= 0.8;
        localAvatar.leftArm.rotation.x *= 0.8;
        localAvatar.rightArm.rotation.x *= 0.8;
      }

      if (localPetMesh) {
        const petGoal = new BABYLON.Vector3(
          player.position.x - Math.sin(player.rotation.y) * 1.1 + 0.5,
          0,
          player.position.z - Math.cos(player.rotation.y) * 1.1
        );
        localPetMesh.position = BABYLON.Vector3.Lerp(localPetMesh.position, petGoal, 0.1);
        localPetMesh.rotation.y = player.rotation.y;
      }

      player.position.x = BABYLON.Scalar.Clamp(player.position.x, -GAME_CONFIG.worldLimit, GAME_CONFIG.worldLimit);
      player.position.z = BABYLON.Scalar.Clamp(player.position.z, -GAME_CONFIG.worldLimit, GAME_CONFIG.worldLimit);
      camera.target = BABYLON.Vector3.Lerp(camera.target, player.position.add(new BABYLON.Vector3(0, 0.9, 0)), 0.18);

      broadcastMyPosition(isMoving);

      if (activeEditorMode) {
        const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.45);
        const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.45);
        if (getEditableLotAt(gx, gz)) {
          ghostBox.isVisible = true;
          ghostBox.position.set(gx, 0.5, gz);
        } else {
          ghostBox.isVisible = false;
        }
      } else {
        ghostBox.isVisible = false;
      }

      let found = null;
      for (const item of ALL_INTERACTABLES) {
        const dist = BABYLON.Vector2.Distance(new BABYLON.Vector2(player.position.x, player.position.z), new BABYLON.Vector2(item.x, item.z));
        const radius = item.isWaterFountain ? 1.8 : (item.isBench ? 2.1 : (item.isLot ? 7.8 : Math.max(item.width, item.depth) * 0.72 + 2.4));
        if (dist <= radius) { found = item; break; }
      }
      nearbyTarget = found;
      const prompt = document.getElementById("interact-prompt");
      if (found) {
        document.getElementById("interact-target").textContent = found.name;
        prompt.classList.remove("hidden");
      } else {
        prompt.classList.add("hidden");
      }
    }

    scene.render();
    document.getElementById("fps").textContent = `${Math.round(engine.getFps())} FPS`;
  });

  window.addEventListener("resize", () => engine.resize());
})();
