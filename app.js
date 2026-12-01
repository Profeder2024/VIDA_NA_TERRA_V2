(() => {
  "use strict";

  // =========================================================================
  // 1. CONFIGURAÇÃO DO FIREBASE (Projeto: vida-na-terra-babylon3d)
  // =========================================================================
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCS2fCO5E-CEM0RTGuykwGPQc5Pe3eP-O0",
    authDomain: "vida-na-terra-babylon3d.firebaseapp.com",
    databaseURL: "https://vida-na-terra-babylon3d-default-rtdb.firebaseio.com",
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
    targetSurvivedDays: 12,
    maxWorkShiftsPerDay: 3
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
    { id: "escola", name: "ESCOLA ESTADUAL PÉROLA", tag: "1 AULA/DIA, DIPLOMA & DOCÊNCIA", x: -16, z: -15, width: 11, depth: 8, height: 5.5, color: "#e6b84c", roofColor: "#2b3a42", description: "Assista a 1 aula por ciclo Dia/Noite para somar 25 presenças e conquistar seu Diploma Oficial, ou trabalhe como Professor(a)!" },
    { id: "mercado", name: "SUPERMERCADO CENTRAL", tag: "CAIXA, ESTOQUE & CARRINHO", x: 16, z: -15, width: 11, depth: 8, height: 4.5, color: "#d96b43", roofColor: "#334155", description: "Compre com carrinho ou sacola, trabalhe carregando caixas de estoque ou opere a caixa registradora (até 3 empregos diferentes/dia)!" },
    { id: "restaurante", name: "RESTAURANTE & ÁGUA", tag: "ALIMENTAÇÃO & HIDRATAÇÃO", x: 16, z: 2, width: 9, depth: 7, height: 4.6, color: "#ea580c", roofColor: "#431407", description: "Sente-se à mesa do restaurante para fazer sua refeição completa e beber água mineral diariamente!" },
    { id: "farmacia", name: "FARMÁCIA & DROGARIA", tag: "SAÚDE, ANTIGRIPAL & VACINA", x: 5, z: 16, width: 8, depth: 7, height: 4.8, color: "#10b981", roofColor: "#064e3b", description: "Compre antigripal, máscara, tome injeção imunizante ou trabalhe no balcão!" },
    { id: "roupas", name: "LOJA DE ROUPAS & ESTILO", tag: "MODA, REPARO & EMPREGO", x: -5, z: 16, width: 8, depth: 7, height: 4.8, color: "#ec4899", roofColor: "#831843", description: "Renove roupas velhas/rasgadas, compre trajes executivos ou trabalhe na loja!" },
    { id: "petshop", name: "PET SHOP & PASSEADOR", tag: "ADOÇÃO & PASSEIO COM CÃES", x: 26, z: 14, width: 8, depth: 7, height: 4.6, color: "#f97316", roofColor: "#7c2d12", description: "Adote um pet 3D ou trabalhe como Passeador(a) de Cães levando o cãozinho na guia pela praça!" },
    { id: "construtora", name: "CONSTRUTORA & ENGENHARIA", tag: "PROFISSÃO CONSTRUTOR & EPIs", x: 34, z: -6, width: 10, depth: 7, height: 5.2, color: "#eab308", roofColor: "#422006", description: "Registre-se como Construtor(a) Civil (com uso obrigatório de EPIs na obra) ou trabalhe em obras públicas!" },
    { id: "deposito", name: "DEPÓSITO & CONSTRUÇÃO", tag: "MATERIAIS DE OBRA (INV. 1)", x: 34, z: -18, width: 11, depth: 8, height: 4.8, color: "#f59e0b", roofColor: "#1e293b", description: "Compre tijolos, telhas, portas, janelas, cercas de segurança e tintas para sua casa." },
    { id: "moveis", name: "LOJA DE MÓVEIS & LAR", tag: "EMPREGO & MÓVEIS (INV. 2)", x: 34, z: -32, width: 11, depth: 8, height: 5.0, color: "#9333ea", roofColor: "#3b0764", description: "Trabalhe carregando móveis ou compre cama, sofá, geladeira e TV!" },
    { id: "carros", name: "CONCESSIONÁRIA & AUTO", tag: "3 CARROS EM EXPOSIÇÃO & VENDAS", x: -34, z: -34, width: 12, depth: 8, height: 5.2, color: "#dc2626", roofColor: "#450a0a", description: "Lave os 3 carros em exposição, venda veículos (com Diploma) ou compre seu carro próprio!" },
    { id: "fabrica", name: "FÁBRICA DE ELETRÔNICOS", tag: "INDÚSTRIA & BANCADAS (3 VAGAS)", x: -34, z: -18, width: 12, depth: 9, height: 6.0, color: "#475569", roofColor: "#0f172a", description: "Opere a bancada eletrônica da linha de montagem com 3 postos de trabalho simultâneos." },
    { id: "oficina", name: "OFICINA MECÂNICA", tag: "TROCA DE PNEU NO CARRO (2 VAGAS)", x: 16, z: -32, width: 11, depth: 8, height: 4.8, color: "#0284c7", roofColor: "#0f172a", description: "Trabalhe como mecânico(a) trocando os pneus do carro no box com chave de roda." },
    { id: "hotel", name: "HOTEL & POUSADA", tag: "HOSPEDAGEM, CAMA & REFEIÇÃO", x: -16, z: -32, width: 10, depth: 8, height: 6.2, color: "#8b5cf6", roofColor: "#1e1b4b", description: "Deite-se na cama do Hotel para dormir protegido do ladrão noturno e amanhecer no próximo dia!" },
    { id: "banco", name: "BANCO & SEGURANÇA", tag: "POUPANÇA, CAIXA & VIGILÂNCIA", x: 34, z: 25, width: 11, depth: 8, height: 5.8, color: "#0f766e", roofColor: "#134e4a", description: "Guarde dinheiro na Poupança (+3%/dia), trabalhe nos guichês ou atue como Segurança Patrimonial!" },
    { id: "escritorio", name: "ESCRITÓRIO ADMINISTRATIVO", tag: "GESTÃO & CONTABILIDADE (2 VAGAS)", x: -34, z: 18, width: 11, depth: 8, height: 5.6, color: "#334155", roofColor: "#0f172a", description: "Sente-se na mesa para digitar no computador e carimbar documentos!" },
    { id: "cultura", name: "CENTRO CULTURAL & MÚSICA", tag: "ARTE, VIOLÃO & PALCO", x: 0, z: 26, width: 11, depth: 7, height: 5.2, color: "#db2777", roofColor: "#831843", description: "Suba ao palco cultural para tocar violão e celebrar a cultura comunitária." },
    { id: "prefeitura", name: "PREFEITURA MUNICIPAL", tag: "AUXILIAR ADM., SEGURANÇA & CESTA", x: -17, z: 16, width: 10, depth: 8, height: 6, color: "#5b8fb9", roofColor: "#1e293b", description: "Trabalhe como Auxiliar Administrativo, Segurança Municipal ou solicite Cesta Básica de emergência!" },
    { id: "hospital", name: "UNIDADE DE SAÚDE", tag: "SAÚDE, INJEÇÃO & EMERGÊNCIA", x: 17, z: 25, width: 10, depth: 8, height: 5, color: "#e2e8f0", roofColor: "#b91c1c", description: "Check-up gratuito, aplicação de Injeção/Vacina imunizante ou atendimento de emergência." },
    { id: "igreja", name: "IGREJA & AÇÃO SOCIAL", tag: "FÉ, VALORES & CONVIVÊNCIA", x: -34, z: 2, width: 8, depth: 11, height: 6.5, color: "#f8fafc", roofColor: "#7c2d12", description: "Espaço voluntário de espiritualidade, oração, reflexão e solidariedade comunitária." },
    { id: "esporte", name: "ARENA ESPORTE & LAZER", tag: "ESPORTE & FUTEBOL", x: 34, z: 5, width: 10, depth: 10, height: 0.12, isFlatArena: true, color: "#16a34a", roofColor: "#15803d", description: "Entre em campo livremente para chutar a bola no gol e recuperar sua disposição física!" },
    { id: "fazenda", name: "FAZENDA & AGRICULTURA", tag: "GRANDE LAVOURA & HORTALIÇAS (3 VAGAS)", x: 0, z: -32, width: 10, depth: 7, height: 5.0, color: "#b91c1c", roofColor: "#fefce8", description: "Trabalhe capinando com enxada na grande lavoura ou agache-se para colher hortaliças frescas." }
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
      cert: "Diploma Oficial — Escola Estadual Pérola"
    }
  ];

  // =========================================================================
  // 3. ÁUDIO SINTÉTICO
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
    cashBeep() { playTone(1450, 0.08, "square", 0); },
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
    wrenchSound() { playTone(310, 0.06, "square", 0); playTone(420, 0.06, "square", 0.07); },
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
    lastSchoolDay: 0,
    workShiftsDay: 1,
    workedJobsToday: [],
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

  function getWorkedJobsToday() {
    if (playerState.workShiftsDay !== playerState.dayCount) {
      playerState.workShiftsDay = playerState.dayCount;
      playerState.workedJobsToday = [];
    }
    if (!Array.isArray(playerState.workedJobsToday)) {
      playerState.workedJobsToday = [];
    }
    return playerState.workedJobsToday;
  }

  let roomWorldState = {
    lots: {},
    stations: {}
  };

  function calculateBalanceIndex() {
    const V = Math.max(1, Math.min(100, playerState.life));
    const P = Math.max(1, Math.min(100, (playerState.econPoints / 500) * 100));
    return Math.round((2 * V * P) / (V + P));
  }

  function calculateFinalGrade() {
    const attPts = Math.min(12, (playerState.schoolAttendance / GAME_CONFIG.requiredSchoolDays) * 12);
    const quizPts = Math.min(8, (playerState.completedMissions.length / 3) * 8);
    const eduScore = Math.min(20, attPts + quizPts);

    const daysPts = Math.min(14, ((playerState.dayCount - 1) / GAME_CONFIG.targetSurvivedDays) * 14);
    const routineBonus = (playerState.ateToday ? 3 : 0) + (playerState.drankToday ? 3 : 0);
    const lifeTimeScore = Math.min(20, daysPts + routineBonus);

    let healthScore = (playerState.life / 100) * 12;
    if (playerState.isSick) healthScore -= 3;
    healthScore -= Math.min(4, (playerState.faintCount || 0) * 2);
    if (playerState.pet) {
      healthScore += (playerState.pet.fedToday && playerState.pet.healthy) ? 3 : 1;
    } else {
      healthScore += 1.5;
    }
    healthScore = Math.max(0, Math.min(15, healthScore));

    const netWorth = (playerState.money + playerState.savings) - (playerState.loanDebt + playerState.peerDebt);
    let finScore = Math.max(0, Math.min(20, (netWorth / 3500) * 20));
    if (playerState.loanDebt === 0 && playerState.peerDebt === 0) finScore += 5;
    finScore = Math.max(0, Math.min(25, finScore));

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
  function flushSaveProgressNow() {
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

    db.collection(FIREBASE_COLLECTION).doc(docId).set(payload, { merge: true })
      .then(() => {
        const cloudEl = document.getElementById("hud-cloud-status");
        if (cloudEl) {
          cloudEl.textContent = "☁️ Firebase: Sincronizado";
          cloudEl.style.color = "#4ade80";
        }
      })
      .catch(() => {});
  }

  function saveProgress(immediate = false) {
    if (!firebaseReady || !db || !currentUser || !currentRoomId) return;
    clearTimeout(firebaseSyncTimer);
    if (immediate) {
      flushSaveProgressNow();
    } else {
      // Agrupa alterações rápidas para economizar cota de gravações do Firestore
      firebaseSyncTimer = setTimeout(flushSaveProgressNow, 4000);
    }
  }

  window.addEventListener("beforeunload", () => {
    flushSaveProgressNow();
  });

  const statusStrip = document.createElement("div");
  statusStrip.style.cssText = `
    position: fixed; top: 82px; right: 16px; z-index: 15;
    background: rgba(15, 23, 42, 0.88); border: 1px solid rgba(255,255,255,0.18);
    padding: 9px 14px; border-radius: 12px; color: #f8fafc;
    font-family: Inter, sans-serif; font-size: 12px; font-weight: 600;
    display: flex; flex-direction: column; gap: 4px; backdrop-filter: blur(8px);
    box-shadow: 0 8px 20px rgba(0,0,0,0.3); max-width: 310px;
  `;
  statusStrip.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;font-weight:700;">
      <span id="time-icon">☀️</span><span id="time-clock">Dia 1 • 08:00</span>
    </div>
    <div id="hud-school-freq" style="color:#93c5fd;">🎓 Aula: ⏳ (0/25) | Empregos: 0/3</div>
    <div id="hud-bank-info" style="color:#6ee7b7;">🏦 Poupança: R$ 0,00</div>
    <div id="hud-meal-reminder" style="color:#fbbf24;">🍽️ Comida & Água: Pendente</div>
    <div id="hud-virus-alert" style="color:#f472b6;display:none;">🦠 Alerta Viral na Cidade!</div>
    <div id="hud-cloud-status" style="color:${firebaseReady ? "#4ade80" : "#94a3b8"};font-size:11px;">
      ${firebaseReady ? "☁️ Firebase: Conectado" : "💾 Modo Local"}
    </div>
  `;
  document.body.appendChild(statusStrip);

  function updateHUD(immediateSave = false) {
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
      const aulaHoje = playerState.lastSchoolDay >= playerState.dayCount ? "✅" : "⏳";
      const trabHoje = getWorkedJobsToday().length;
      freqEl.style.color = playerState.hasDiploma ? "#4ade80" : "#93c5fd";
      freqEl.textContent = playerState.hasDiploma
        ? `🎓 Diploma Oficial! | Empregos: ${trabHoje}/${GAME_CONFIG.maxWorkShiftsPerDay}`
        : `🎓 Aula: ${aulaHoje} (${playerState.schoolAttendance}/25) | Empregos: ${trabHoje}/${GAME_CONFIG.maxWorkShiftsPerDay}`;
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
        virusEl.textContent = "🤧 VOCÊ ESTÁ GRIPADO! Vá à Farmácia ou Saúde.";
      } else if (playerState.hasMask) {
        virusEl.style.display = "block";
        virusEl.textContent = "😷 Protegido com Máscara/Vacina!";
      } else if (virusCloudActive) {
        virusEl.style.display = "block";
        virusEl.textContent = "🦠 Nuvem viral circulando! Proteja-se na Farmácia/Saúde.";
      } else {
        virusEl.style.display = "none";
      }
    }

    updateLocalAvatarAppearance();
    saveProgress(immediateSave);
  }

  let triggerFaintCallback = null;
  function modifyStats({ money = 0, life = 0, econPoints = 0, immediateSave = false }) {
    playerState.money = Math.max(0, Math.round((playerState.money + money) * 100) / 100);
    playerState.life = Math.max(0, Math.min(100, playerState.life + life));
    playerState.econPoints = Math.max(0, playerState.econPoints + econPoints);

    if (playerState.life > 30 && playerState.ateToday && playerState.drankToday) {
      playerState.isWeak = false;
    } else if (playerState.life < 30) {
      playerState.isWeak = true;
    }

    updateHUD(immediateSave);
    if (playerState.life <= 0 && typeof triggerFaintCallback === "function") {
      triggerFaintCallback();
    }
  }

  // =========================================================================
  // 5. MOTOR 3D BABYLON.JS, CARROS 3D DETALHADOS E ADEREÇOS COM COLISÃO TOTAL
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

  function buildDetailedCarMesh(prefix, bodyHex, glassHex = "#bae6fd") {
    const carNode = new BABYLON.TransformNode(`${prefix}-root`, scene);
    const bodyMat = makeMat(`${prefix}-bodyMat`, bodyHex, "#ffffff");
    const darkMat = makeMat(`${prefix}-darkMat`, "#1e293b");
    const tireMat = makeMat(`${prefix}-tireMat`, "#09090b");
    const rimMat = makeMat(`${prefix}-rimMat`, "#e2e8f0", "#ffffff");
    const glassMat = new BABYLON.StandardMaterial(`${prefix}-glassMat`, scene);
    glassMat.diffuseColor = BABYLON.Color3.FromHexString(glassHex);
    glassMat.specularColor = new BABYLON.Color3(1, 1, 1);
    glassMat.alpha = 0.82;

    const headLightMat = new BABYLON.StandardMaterial(`${prefix}-hlMat`, scene);
    headLightMat.diffuseColor = new BABYLON.Color3(1, 0.98, 0.8);
    headLightMat.emissiveColor = new BABYLON.Color3(0.7, 0.65, 0.35);

    const tailLightMat = new BABYLON.StandardMaterial(`${prefix}-tlMat`, scene);
    tailLightMat.diffuseColor = new BABYLON.Color3(0.95, 0.1, 0.1);
    tailLightMat.emissiveColor = new BABYLON.Color3(0.55, 0.05, 0.05);

    const chassis = BABYLON.MeshBuilder.CreateBox(`${prefix}-chassis`, { width: 1.95, height: 0.56, depth: 3.9 }, scene);
    chassis.parent = carNode; chassis.position.set(0, 0.58, 0); chassis.material = bodyMat; chassis.checkCollisions = true;

    const hood = BABYLON.MeshBuilder.CreateBox(`${prefix}-hood`, { width: 1.88, height: 0.16, depth: 1.15 }, scene);
    hood.parent = carNode; hood.position.set(0, 0.88, 1.25); hood.rotation.x = 0.07; hood.material = bodyMat;

    const trunk = BABYLON.MeshBuilder.CreateBox(`${prefix}-trunk`, { width: 1.88, height: 0.16, depth: 0.75 }, scene);
    trunk.parent = carNode; trunk.position.set(0, 0.88, -1.45); trunk.material = bodyMat;

    const cabinRoof = BABYLON.MeshBuilder.CreateBox(`${prefix}-roof`, { width: 1.66, height: 0.12, depth: 1.75 }, scene);
    cabinRoof.parent = carNode; cabinRoof.position.set(0, 1.42, -0.15); cabinRoof.material = bodyMat;

    const cabinGlass = BABYLON.MeshBuilder.CreateBox(`${prefix}-glass`, { width: 1.62, height: 0.52, depth: 1.85 }, scene);
    cabinGlass.parent = carNode; cabinGlass.position.set(0, 1.12, -0.12); cabinGlass.material = glassMat;

    const frontBumper = BABYLON.MeshBuilder.CreateBox(`${prefix}-fBumper`, { width: 2.02, height: 0.22, depth: 0.2 }, scene);
    frontBumper.parent = carNode; frontBumper.position.set(0, 0.42, 1.95); frontBumper.material = darkMat;
    const rearBumper = BABYLON.MeshBuilder.CreateBox(`${prefix}-rBumper`, { width: 2.02, height: 0.22, depth: 0.2 }, scene);
    rearBumper.parent = carNode; rearBumper.position.set(0, 0.42, -1.95); rearBumper.material = darkMat;

    const grille = BABYLON.MeshBuilder.CreateBox(`${prefix}-grille`, { width: 0.85, height: 0.22, depth: 0.06 }, scene);
    grille.parent = carNode; grille.position.set(0, 0.62, 1.96); grille.material = darkMat;

    [-0.68, 0.68].forEach((lx, i) => {
      const hl = BABYLON.MeshBuilder.CreateBox(`${prefix}-hl-${i}`, { width: 0.36, height: 0.18, depth: 0.08 }, scene);
      hl.parent = carNode; hl.position.set(lx, 0.66, 1.95); hl.material = headLightMat;

      const tl = BABYLON.MeshBuilder.CreateBox(`${prefix}-tl-${i}`, { width: 0.42, height: 0.18, depth: 0.08 }, scene);
      tl.parent = carNode; tl.position.set(lx, 0.68, -1.95); tl.material = tailLightMat;

      const mirror = BABYLON.MeshBuilder.CreateBox(`${prefix}-mir-${i}`, { width: 0.2, height: 0.12, depth: 0.14 }, scene);
      mirror.parent = carNode; mirror.position.set(lx * 1.45, 0.96, 0.62); mirror.material = bodyMat;
    });

    const wheelCoords = [
      { x: -0.96, z: 1.22 },
      { x: 0.96, z: 1.22 },
      { x: -0.96, z: -1.22 },
      { x: 0.96, z: -1.22 }
    ];
    wheelCoords.forEach((wc, wi) => {
      const tire = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-tire-${wi}`, { height: 0.26, diameter: 0.72, tessellation: 18 }, scene);
      tire.parent = carNode; tire.position.set(wc.x, 0.36, wc.z); tire.rotation.z = Math.PI / 2; tire.material = tireMat;

      const rim = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-rim-${wi}`, { height: 0.28, diameter: 0.42, tessellation: 14 }, scene);
      rim.parent = carNode; rim.position.set(wc.x, 0.36, wc.z); rim.rotation.z = Math.PI / 2; rim.material = rimMat;
    });

    return carNode;
  }

  function createSignTexture(text) {
    const tex = new BABYLON.DynamicTexture(`tex-${text}-${Math.random()}`, { width: 512, height: 128 }, scene, false);
    const ctx = tex.getContext();
    ctx.fillStyle = "#fefce8";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.font = "bold 26px Inter, Arial, sans-serif";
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
  fountain.position.y = 0.32; fountain.material = makeMat("stoneMat", "#94a3b8"); fountain.checkCollisions = true;

  const water = BABYLON.MeshBuilder.CreateCylinder("water", { diameter: 3.8, height: 0.7 }, scene);
  water.position.y = 0.35; water.material = makeMat("waterMat", "#38bdf8", "#ffffff");

  // BEBEDOURO PÚBLICO NA PRAÇA (COM COLISÃO)
  const drinkerGroup = new BABYLON.TransformNode("publicDrinker", scene);
  drinkerGroup.position.set(FOUNTAIN_DRINKER.x, 0, FOUNTAIN_DRINKER.z);
  const drinkerCol = BABYLON.MeshBuilder.CreateCylinder("drinkerCol", { height: 1.05, diameter: 0.36 }, scene);
  drinkerCol.parent = drinkerGroup; drinkerCol.position.y = 0.52; drinkerCol.material = makeMat("drinkerSteel", "#cbd5e1", "#ffffff"); drinkerCol.checkCollisions = true;
  const drinkerBasin = BABYLON.MeshBuilder.CreateCylinder("drinkerBasin", { height: 0.14, diameter: 0.56 }, scene);
  drinkerBasin.parent = drinkerGroup; drinkerBasin.position.y = 1.06; drinkerBasin.material = makeMat("drinkerBasinMat", "#0284c7", "#ffffff");
  const drinkerJet = BABYLON.MeshBuilder.CreateCylinder("drinkerJet", { height: 0.22, diameter: 0.06 }, scene);
  drinkerJet.parent = drinkerGroup; drinkerJet.position.set(0, 1.18, 0.06); drinkerJet.rotation.x = 0.35; drinkerJet.material = makeMat("jetMat", "#7dd3fc", "#ffffff");

  const roadMat = makeMat("roadMat", "#334155");
  const roadNS = BABYLON.MeshBuilder.CreateBox("roadNS", { width: 7.5, height: 0.06, depth: 145 }, scene);
  roadNS.position.y = 0.03; roadNS.material = roadMat; roadNS.receiveShadows = true;

  const roadEW = BABYLON.MeshBuilder.CreateBox("roadEW", { width: 145, height: 0.06, depth: 7.5 }, scene);
  roadEW.position.y = 0.035; roadEW.material = roadMat; roadEW.receiveShadows = true;

  // 4 BANCOS DA PRAÇA + POSTES DE LUZ (COM COLISÃO)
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
    seat.parent = benchGroup; seat.position.y = 0.48; seat.material = benchMat; seat.checkCollisions = true;
    const backrest = BABYLON.MeshBuilder.CreateBox(`back-${i}`, { width: 2.2, height: 0.52, depth: 0.12 }, scene);
    backrest.parent = benchGroup; backrest.position.set(0, 0.78, -0.3); backrest.material = benchMat;

    [-0.85, 0.85].forEach((lx, li) => {
      const leg = BABYLON.MeshBuilder.CreateBox(`bleg-${i}-${li}`, { width: 0.15, height: 0.48, depth: 0.65 }, scene);
      leg.parent = benchGroup; leg.position.set(lx, 0.24, 0); leg.material = lampPostMat;
    });

    const pole = BABYLON.MeshBuilder.CreateCylinder(`pole-${i}`, { height: 4.2, diameter: 0.16 }, scene);
    pole.position.set(bInfo.x * 1.42, 2.1, bInfo.z * 1.42); pole.material = lampPostMat; pole.checkCollisions = true;
    const bulb = BABYLON.MeshBuilder.CreateSphere(`bulb-${i}`, { diameter: 0.45 }, scene);
    bulb.position.set(bInfo.x * 1.42, 4.25, bInfo.z * 1.42); bulb.material = lampBulbMat;
  });

  // PRÉDIOS DA CIDADE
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

      if (b.id === "igreja") {
        const eastFaceX = b.x + (b.width / 2) + 0.08;

        const door = BABYLON.MeshBuilder.CreateBox("igreja-door", { width: 0.14, height: 2.5, depth: 1.8 }, scene);
        door.position.set(eastFaceX, 1.25, b.z);
        door.material = makeMat("igreja-doorMat", "#451a03");

        [-3.0, 3.0].forEach((offsetZ, wIdx) => {
          const win = BABYLON.MeshBuilder.CreateBox(`igreja-win-${wIdx}`, { width: 0.12, height: 1.6, depth: 1.2 }, scene);
          win.position.set(eastFaceX, 2.3, b.z + offsetZ);
          win.material = windowMat;
        });

        const sign = BABYLON.MeshBuilder.CreateBox("igreja-sign", { width: 5.8, height: 0.95, depth: 0.14 }, scene);
        sign.position.set(eastFaceX + 0.05, 4.3, b.z);
        sign.rotation.y = -Math.PI / 2;
        const signMat = new BABYLON.StandardMaterial("igreja-signMat", scene);
        signMat.diffuseTexture = createSignTexture("IGREJA");
        sign.material = signMat;

        const crossGroup = new BABYLON.TransformNode("igreja-cross", scene);
        crossGroup.position.set(eastFaceX - 0.1, b.height + 1.5, b.z);
        const crossMat = makeMat("crossGoldMat", "#eab308", "#ffffff");

        const crossVertical = BABYLON.MeshBuilder.CreateBox("crossV", { width: 0.22, height: 2.3, depth: 0.22 }, scene);
        crossVertical.parent = crossGroup;
        crossVertical.material = crossMat;

        const crossHorizontal = BABYLON.MeshBuilder.CreateBox("crossH", { width: 0.22, height: 0.22, depth: 1.4 }, scene);
        crossHorizontal.parent = crossGroup;
        crossHorizontal.position.y = 0.45;
        crossHorizontal.material = crossMat;
      } else {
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

        const sign = BABYLON.MeshBuilder.CreateBox(`${b.id}-sign`, { width: Math.min(b.width * 0.88, 6.2), height: 0.9, depth: 0.14 }, scene);
        sign.position.set(b.x, Math.min(b.height - 0.75, 4.1), frontZ);
        if (facingCenter > 0) sign.rotation.y = Math.PI;
        const signMat = new BABYLON.StandardMaterial(`${b.id}-signMat`, scene);
        signMat.diffuseTexture = createSignTexture(b.name);
        sign.material = signMat;
      }
    }
  });

  // =========================================================================
  // ADEREÇOS 3D DINÂMICOS COM COLISÃO TOTAL
  // =========================================================================
  const schoolDeskGroup = new BABYLON.TransformNode("schoolDesk", scene);
  schoolDeskGroup.position.set(-16, 0, -9.6);
  const sChairSeat = BABYLON.MeshBuilder.CreateBox("sChairSeat", { width: 0.65, height: 0.1, depth: 0.65 }, scene);
  sChairSeat.parent = schoolDeskGroup; sChairSeat.position.set(0, 0.45, 0.45); sChairSeat.material = makeMat("sWood", "#92400e"); sChairSeat.checkCollisions = true;
  const sChairBack = BABYLON.MeshBuilder.CreateBox("sChairBack", { width: 0.65, height: 0.5, depth: 0.08 }, scene);
  sChairBack.parent = schoolDeskGroup; sChairBack.position.set(0, 0.72, 0.75); sChairBack.material = makeMat("sWood2", "#92400e");
  const sTableTop = BABYLON.MeshBuilder.CreateBox("sTableTop", { width: 0.95, height: 0.08, depth: 0.65 }, scene);
  sTableTop.parent = schoolDeskGroup; sTableTop.position.set(0, 0.76, -0.2); sTableTop.material = makeMat("sTop", "#fef3c7"); sTableTop.checkCollisions = true;
  const sTableLeg = BABYLON.MeshBuilder.CreateBox("sTableLeg", { width: 0.85, height: 0.74, depth: 0.12 }, scene);
  sTableLeg.parent = schoolDeskGroup; sTableLeg.position.set(0, 0.37, -0.2); sTableLeg.material = makeMat("sLeg", "#334155"); sTableLeg.checkCollisions = true;

  const blackboard = BABYLON.MeshBuilder.CreateBox("blackboardPerola", { width: 2.6, height: 1.25, depth: 0.14 }, scene);
  blackboard.position.set(-19.2, 1.5, -10.8); blackboard.material = makeMat("bbMat", "#064e3b"); blackboard.checkCollisions = true;

  const marketCashCounter = BABYLON.MeshBuilder.CreateBox("marketCashCounter", { width: 3.4, height: 0.88, depth: 0.95 }, scene);
  marketCashCounter.position.set(14.5, 0.44, -9.8); marketCashCounter.material = makeMat("mCashMat", "#1e293b"); marketCashCounter.checkCollisions = true;
  [13.5, 15.5].forEach((cx, ci) => {
    const reg = BABYLON.MeshBuilder.CreateBox(`cashReg-${ci}`, { width: 0.45, height: 0.34, depth: 0.42 }, scene);
    reg.position.set(cx, 1.05, -9.8); reg.material = makeMat(`regMat-${ci}`, "#cbd5e1"); reg.checkCollisions = true;
  });
  const stockPallet = BABYLON.MeshBuilder.CreateBox("stockPallet", { width: 1.6, height: 0.75, depth: 1.2 }, scene);
  stockPallet.position.set(19.2, 0.38, -9.8); stockPallet.material = makeMat("palletMat", "#b45309"); stockPallet.checkCollisions = true;

  const shopDog = new BABYLON.TransformNode("shopResidentDog", scene);
  shopDog.position.set(24.5, 0, 9.4);
  const sdBody = BABYLON.MeshBuilder.CreateBox("sdBody", { width: 0.42, height: 0.5, depth: 0.65 }, scene);
  sdBody.parent = shopDog; sdBody.position.y = 0.28; sdBody.material = makeMat("sdMat", "#d97706"); sdBody.checkCollisions = true;
  const sdHead = BABYLON.MeshBuilder.CreateBox("sdHead", { width: 0.28, height: 0.26, depth: 0.26 }, scene);
  sdHead.parent = shopDog; sdHead.position.set(0, 0.56, 0.28); sdHead.material = sdBody.material;
  const sdTag = createFloatingLabelMesh("sdTag", "🐶 Totó (Pet Shop)", "rgba(234,88,12,0.88)");
  sdTag.parent = shopDog; sdTag.position.y = 1.05;

  const prefDesk = BABYLON.MeshBuilder.CreateBox("prefDesk", { width: 3.4, height: 0.85, depth: 1.1 }, scene);
  prefDesk.position.set(-17, 0.42, 10.8); prefDesk.material = makeMat("prefDeskMat", "#1e3a8a"); prefDesk.checkCollisions = true;
  [-18, -16].forEach((px, pi) => {
    const pMon = BABYLON.MeshBuilder.CreateBox(`prefMon-${pi}`, { width: 0.8, height: 0.52, depth: 0.1 }, scene);
    pMon.position.set(px - 0.2, 1.12, 11.0); pMon.material = makeMat(`pMonMat-${pi}`, "#0f172a");
    const pDocs = BABYLON.MeshBuilder.CreateBox(`prefDocs-${pi}`, { width: 0.48, height: 0.08, depth: 0.6 }, scene);
    pDocs.position.set(px + 0.35, 0.86, 10.7); pDocs.material = makeMat(`pDocMat-${pi}`, "#f8fafc");
  });

  const clinicChair = BABYLON.MeshBuilder.CreateBox("clinicChair", { width: 0.9, height: 0.65, depth: 1.2 }, scene);
  clinicChair.position.set(17, 0.32, 19.6); clinicChair.material = makeMat("clinicMat", "#38bdf8"); clinicChair.checkCollisions = true;

  const dealerShowcaseCars = [
    { x: -37.2, z: -27.4, color: "#2563eb" },
    { x: -34.0, z: -27.4, color: "#e2e8f0" },
    { x: -30.8, z: -27.4, color: "#eab308" }
  ];
  dealerShowcaseCars.forEach((dc, idx) => {
    const car = buildDetailedCarMesh(`dealerCar-${idx}`, dc.color);
    car.position.set(dc.x, 0, dc.z);
    car.rotation.y = Math.PI / 10;
  });

  const ownedCarNode = buildDetailedCarMesh("ownedCarNode", "#dc2626");
  ownedCarNode.setEnabled(false);

  const storeSofaDemo = BABYLON.MeshBuilder.CreateBox("storeSofaDemo", { width: 2.0, height: 0.85, depth: 0.95 }, scene);
  storeSofaDemo.position.set(34, 0.42, -26.5); storeSofaDemo.material = makeMat("sofaDemoMat", "#0284c7"); storeSofaDemo.checkCollisions = true;

  const restTable = BABYLON.MeshBuilder.CreateCylinder("restTable", { height: 0.82, diameter: 1.4 }, scene);
  restTable.position.set(10.3, 0.41, 2); restTable.material = makeMat("restTabMat", "#fef3c7"); restTable.checkCollisions = true;
  const restStool = BABYLON.MeshBuilder.CreateCylinder("restStool", { height: 0.52, diameter: 0.58 }, scene);
  restStool.position.set(9.2, 0.26, 2); restStool.material = makeMat("restStoolMat", "#92400e"); restStool.checkCollisions = true;
  const restPlate = BABYLON.MeshBuilder.CreateCylinder("restPlate", { height: 0.04, diameter: 0.42 }, scene);
  restPlate.position.set(10.0, 0.84, 2); restPlate.material = makeMat("restPlateMat", "#ffffff");

  const hotelBedFrame = BABYLON.MeshBuilder.CreateBox("hotelBedFrame", { width: 1.65, height: 0.62, depth: 2.25 }, scene);
  hotelBedFrame.position.set(-16, 0.31, -26.2); hotelBedFrame.material = makeMat("hBedFrame", "#451a03"); hotelBedFrame.checkCollisions = true;
  const hotelMattress = BABYLON.MeshBuilder.CreateBox("hotelMattress", { width: 1.48, height: 0.22, depth: 2.08 }, scene);
  hotelMattress.position.set(-16, 0.65, -26.2); hotelMattress.material = makeMat("hMattress", "#f8fafc");
  const hotelPillow = BABYLON.MeshBuilder.CreateBox("hotelPillow", { width: 0.9, height: 0.14, depth: 0.42 }, scene);
  hotelPillow.position.set(-16, 0.8, -27.0); hotelPillow.material = makeMat("hPillow", "#ddd6fe");

  const factoryBench = BABYLON.MeshBuilder.CreateBox("factoryBench", { width: 5.5, height: 0.88, depth: 1.15 }, scene);
  factoryBench.position.set(-34, 0.44, -11.5); factoryBench.material = makeMat("fBenchMat", "#334155"); factoryBench.checkCollisions = true;
  [-36, -34, -32].forEach((bx, bi) => {
    const circuitBox = BABYLON.MeshBuilder.CreateBox(`circuit-${bi}`, { width: 0.65, height: 0.16, depth: 0.5 }, scene);
    circuitBox.position.set(bx, 0.94, -11.5); circuitBox.material = makeMat(`circMat-${bi}`, "#10b981");
  });

  const garageCar = buildDetailedCarMesh("garageCar", "#0284c7");
  garageCar.position.set(16, 0, -24.8);
  garageCar.rotation.y = Math.PI / 2;

  const garageBench = BABYLON.MeshBuilder.CreateBox("garageBench", { width: 4.5, height: 0.88, depth: 0.95 }, scene);
  garageBench.position.set(16, 0.44, -27.2); garageBench.material = makeMat("gBenchMat", "#0369a1"); garageBench.checkCollisions = true;

  [13.4, 18.6].forEach((tx, ti) => {
    const spareTire = BABYLON.MeshBuilder.CreateCylinder(`spareTire-${ti}`, { height: 0.28, diameter: 0.72, tessellation: 16 }, scene);
    spareTire.position.set(tx, 0.14, -24.8); spareTire.material = makeMat(`spareTireMat-${ti}`, "#18181b"); spareTire.checkCollisions = true;
  });

  const farmFenceMat = makeMat("farmFenceMat", "#78350f");
  const leafGreenMat = makeMat("leafGreenMat", "#15803d");
  const leafBrightMat = makeMat("leafBrightMat", "#22c55e");
  const veggieTomatoMat = makeMat("veggieTomatoMat", "#ef4444");
  const veggiePumpkinMat = makeMat("veggiePumpkinMat", "#f97316");

  [-6.8, 6.8].forEach((fenceX, fSide) => {
    const sideRail = BABYLON.MeshBuilder.CreateBox(`farmSideFence-${fSide}`, { width: 0.16, height: 0.75, depth: 6.0 }, scene);
    sideRail.position.set(fenceX, 0.38, -39.2); sideRail.material = farmFenceMat; sideRail.checkCollisions = true;
  });

  [-4.4, 0, 4.4].forEach((fx, fi) => {
    const soil = BABYLON.MeshBuilder.CreateBox(`farmSoil-${fi}`, { width: 3.8, height: 0.18, depth: 5.2 }, scene);
    soil.position.set(fx, 0.09, -39.2);
    soil.material = makeMat(`soilMat-${fi}`, "#3f1d0b");
    soil.receiveShadows = true;

    for (let row = -1.9; row <= 1.9; row += 1.25) {
      for (let col = -1.2; col <= 1.2; col += 1.2) {
        const plantX = fx + col;
        const plantZ = -39.2 + row;
        const bush = BABYLON.MeshBuilder.CreateSphere(`plantBush-${fi}-${row}-${col}`, { diameter: 0.68, segments: 8 }, scene);
        bush.position.set(plantX, 0.34, plantZ);
        bush.scaling.set(1.15, 0.72, 1.15);
        bush.material = (fi % 2 === 0) ? leafGreenMat : leafBrightMat;

        const fruit = BABYLON.MeshBuilder.CreateSphere(`plantFruit-${fi}-${row}-${col}`, { diameter: 0.22, segments: 6 }, scene);
        fruit.position.set(plantX + 0.14, 0.44, plantZ + 0.1);
        fruit.material = (fi === 1) ? veggiePumpkinMat : veggieTomatoMat;
      }
    }
  });

  const atmBody = BABYLON.MeshBuilder.CreateBox("atmMachine", { width: 1.35, height: 2.1, depth: 0.85 }, scene);
  atmBody.position.set(34, 1.05, 19.5); atmBody.material = makeMat("atmMat", "#1e293b"); atmBody.checkCollisions = true;
  const atmScreen = BABYLON.MeshBuilder.CreateBox("atmScreen", { width: 0.9, height: 0.65, depth: 0.08 }, scene);
  atmScreen.position.set(34, 1.35, 19.08);
  const atmScreenMat = new BABYLON.StandardMaterial("atmScreenMat", scene);
  atmScreenMat.diffuseColor = new BABYLON.Color3(0.2, 0.9, 0.6);
  atmScreenMat.emissiveColor = new BABYLON.Color3(0.1, 0.6, 0.35);
  atmScreen.material = atmScreenMat;

  const officeDesk = BABYLON.MeshBuilder.CreateBox("officeDesk", { width: 3.2, height: 0.85, depth: 1.2 }, scene);
  officeDesk.position.set(-34, 0.42, 12.6); officeDesk.material = makeMat("deskMat", "#78350f"); officeDesk.checkCollisions = true;
  [-35, -33].forEach((ox, oi) => {
    const mon = BABYLON.MeshBuilder.CreateBox(`monStand-${oi}`, { width: 0.85, height: 0.56, depth: 0.1 }, scene);
    mon.position.set(ox - 0.25, 1.15, 12.8); mon.material = makeMat(`monMat-${oi}`, "#0f172a");
    const docs = BABYLON.MeshBuilder.CreateBox(`docStack-${oi}`, { width: 0.5, height: 0.08, depth: 0.65 }, scene);
    docs.position.set(ox + 0.35, 0.86, 12.5); docs.material = makeMat(`docMat-${oi}`, "#f8fafc");
    const chair = BABYLON.MeshBuilder.CreateBox(`offChair-${oi}`, { width: 0.62, height: 0.52, depth: 0.62 }, scene);
    chair.position.set(ox, 0.26, 11.7); chair.material = makeMat(`offChairMat-${oi}`, "#1e293b"); chair.checkCollisions = true;
  });

  const cultureStage = BABYLON.MeshBuilder.CreateBox("cultureStage", { width: 6.4, height: 0.48, depth: 2.8 }, scene);
  cultureStage.position.set(0, 0.24, 21.2); cultureStage.material = makeMat("stageMat", "#831843"); cultureStage.checkCollisions = true;
  const stageMic = BABYLON.MeshBuilder.CreateCylinder("stageMic", { height: 1.45, diameter: 0.06 }, scene);
  stageMic.position.set(0.8, 1.12, 20.6); stageMic.material = makeMat("micMat", "#cbd5e1");

  const goalMat = makeMat("goalMat", "#ffffff");
  [-4.2, 4.2].forEach((gzOff, gi) => {
    const crossbar = BABYLON.MeshBuilder.CreateBox(`goalTop-${gi}`, { width: 3.2, height: 0.14, depth: 0.14 }, scene);
    crossbar.position.set(34, 1.8, 5 + gzOff); crossbar.material = goalMat;
    [-1.55, 1.55].forEach((gxOff, pi) => {
      const post = BABYLON.MeshBuilder.CreateBox(`goalPost-${gi}-${pi}`, { width: 0.14, height: 1.8, depth: 0.14 }, scene);
      post.position.set(34 + gxOff, 0.9, 5 + gzOff); post.material = goalMat; post.checkCollisions = true;
    });
  });
  const soccerBall = BABYLON.MeshBuilder.CreateSphere("soccerBall", { diameter: 0.46, segments: 12 }, scene);
  soccerBall.position.set(34, 0.23, 5);
  soccerBall.material = makeMat("ballMat", "#ffffff", "#ffffff");
  let ballVel = new BABYLON.Vector3(0, 0, 0);

  const lotMat = makeMat("lotMat", "#65a30d");
  const lotOwnedMat = makeMat("lotOwnedMat", "#a3e635");
  const lotMeshes = {};
  const lotSigns = {};

  LOTS.forEach((lot) => {
    const mesh = BABYLON.MeshBuilder.CreateBox(lot.id, { width: lot.width, height: 0.08, depth: lot.depth }, scene);
    mesh.position.set(lot.x, 0.04, lot.z); mesh.material = lotMat;
    lotMeshes[lot.id] = mesh;

    const board = BABYLON.MeshBuilder.CreateBox(`${lot.id}-board`, { width: 2.8, height: 0.65, depth: 0.12 }, scene);
    board.position.set(lot.x - 5.5, 1.3, lot.z - 6.8); board.checkCollisions = true;
    const bMat = new BABYLON.StandardMaterial(`${lot.id}-bMat`, scene);
    bMat.diffuseTexture = createSignTexture(`LOTE #${lot.index + 1} • LIVRE`);
    board.material = bMat;
    lotSigns[lot.id] = bMat;
  });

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
  // 6. AVATARES (3 MULHERES + 3 HOMENS), EPIs E TODOS OS PROPS 3D DE AÇÃO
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

    const safetyVest = BABYLON.MeshBuilder.CreateBox(`${prefix}-vest`, { width: preset.gender === "F" ? 0.54 : 0.62, height: 0.64, depth: 0.31 }, scene);
    safetyVest.parent = root; safetyVest.position.y = 1.12;
    safetyVest.material = makeMat(`${prefix}-vestMat`, "#f97316", "#ffffff");
    safetyVest.isVisible = false;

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

    const guitarProp = new BABYLON.TransformNode(`${prefix}-guitar`, scene);
    guitarProp.parent = root; guitarProp.position.set(0, 1.05, 0.26); guitarProp.rotation.z = 0.45;
    const gBody = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-gBody`, { height: 0.12, diameter: 0.46 }, scene);
    gBody.parent = guitarProp; gBody.rotation.x = Math.PI / 2; gBody.material = makeMat(`${prefix}-gMat`, "#b45309");
    const gNeck = BABYLON.MeshBuilder.CreateBox(`${prefix}-gNeck`, { width: 0.08, height: 0.65, depth: 0.06 }, scene);
    gNeck.parent = guitarProp; gNeck.position.set(0, 0.45, 0); gNeck.material = makeMat(`${prefix}-gnMat`, "#451a03");
    guitarProp.setEnabled(false);

    const bookProp = BABYLON.MeshBuilder.CreateBox(`${prefix}-book`, { width: 0.36, height: 0.06, depth: 0.28 }, scene);
    bookProp.parent = root; bookProp.position.set(0, 1.05, 0.38); bookProp.rotation.x = 0.45;
    bookProp.material = makeMat(`${prefix}-bookMat`, "#2563eb");
    bookProp.setEnabled(false);

    const hoeProp = new BABYLON.TransformNode(`${prefix}-hoe`, scene);
    hoeProp.parent = rightArm; hoeProp.position.set(0, -0.48, 0.25);
    const hoeHandle = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-hoeH`, { height: 1.25, diameter: 0.05 }, scene);
    hoeHandle.parent = hoeProp; hoeHandle.rotation.x = Math.PI / 2; hoeHandle.material = makeMat(`${prefix}-hoeMat`, "#78350f");
    const hoeBlade = BABYLON.MeshBuilder.CreateBox(`${prefix}-hoeB`, { width: 0.28, height: 0.2, depth: 0.04 }, scene);
    hoeBlade.parent = hoeProp; hoeBlade.position.set(0, -0.06, 0.6); hoeBlade.material = makeMat(`${prefix}-hoeBMat`, "#94a3b8");
    hoeProp.setEnabled(false);

    const lugWrenchProp = new BABYLON.TransformNode(`${prefix}-lugWrench`, scene);
    lugWrenchProp.parent = rightArm; lugWrenchProp.position.set(0, -0.52, 0.18);
    const lwBar1 = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-lw1`, { height: 0.58, diameter: 0.045 }, scene);
    lwBar1.parent = lugWrenchProp; lwBar1.rotation.x = Math.PI / 2; lwBar1.material = makeMat(`${prefix}-lwMat`, "#cbd5e1", "#ffffff");
    const lwBar2 = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-lw2`, { height: 0.46, diameter: 0.045 }, scene);
    lwBar2.parent = lugWrenchProp; lwBar2.rotation.z = Math.PI / 2; lwBar2.material = lwBar1.material;
    lugWrenchProp.setEnabled(false);

    const stampProp = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-stamp`, { height: 0.16, diameter: 0.1 }, scene);
    stampProp.parent = rightArm; stampProp.position.set(0, -0.52, 0.06);
    stampProp.material = makeMat(`${prefix}-stampMat`, "#dc2626");
    stampProp.setEnabled(false);

    const cargoBoxProp = BABYLON.MeshBuilder.CreateBox(`${prefix}-cargoBox`, { width: 0.46, height: 0.36, depth: 0.38 }, scene);
    cargoBoxProp.parent = root; cargoBoxProp.position.set(0, 1.15, 0.38);
    cargoBoxProp.material = makeMat(`${prefix}-cargoMat`, "#d97706");
    cargoBoxProp.setEnabled(false);

    const cartProp = new BABYLON.TransformNode(`${prefix}-cart`, scene);
    cartProp.parent = root; cartProp.position.set(0, 0.45, 0.72);
    const cartBasket = BABYLON.MeshBuilder.CreateBox(`${prefix}-cartB`, { width: 0.46, height: 0.34, depth: 0.56 }, scene);
    cartBasket.parent = cartProp; cartBasket.position.y = 0.22; cartBasket.material = makeMat(`${prefix}-cartMat`, "#94a3b8", "#ffffff");
    const cartHandle = BABYLON.MeshBuilder.CreateBox(`${prefix}-cartH`, { width: 0.46, height: 0.06, depth: 0.06 }, scene);
    cartHandle.parent = cartProp; cartHandle.position.set(0, 0.44, -0.28); cartHandle.material = makeMat(`${prefix}-cartHMat`, "#ef4444");
    cartProp.setEnabled(false);

    const bagProp = BABYLON.MeshBuilder.CreateBox(`${prefix}-bag`, { width: 0.24, height: 0.3, depth: 0.14 }, scene);
    bagProp.parent = rightArm; bagProp.position.set(0, -0.56, 0);
    bagProp.material = makeMat(`${prefix}-bagMat`, "#16a34a");
    bagProp.setEnabled(false);

    const securityGearProp = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-secGear`, { height: 0.24, diameter: 0.08 }, scene);
    securityGearProp.parent = rightArm; securityGearProp.position.set(0, -0.52, 0.08);
    securityGearProp.material = makeMat(`${prefix}-secMat`, "#09090b", "#38bdf8");
    securityGearProp.setEnabled(false);

    const walkerDogProp = new BABYLON.TransformNode(`${prefix}-walkDog`, scene);
    walkerDogProp.parent = root; walkerDogProp.position.set(0.55, 0, 0.85);
    const wdBody = BABYLON.MeshBuilder.CreateBox(`${prefix}-wdBody`, { width: 0.28, height: 0.24, depth: 0.46 }, scene);
    wdBody.parent = walkerDogProp; wdBody.position.y = 0.22; wdBody.material = makeMat(`${prefix}-wdMat`, "#b45309");
    const wdHead = BABYLON.MeshBuilder.CreateBox(`${prefix}-wdHead`, { width: 0.24, height: 0.22, depth: 0.22 }, scene);
    wdHead.parent = walkerDogProp; wdHead.position.set(0, 0.38, 0.24); wdHead.material = wdBody.material;
    const wdLeash = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-wdLeash`, { height: 0.9, diameter: 0.025 }, scene);
    wdLeash.parent = walkerDogProp; wdLeash.position.set(-0.12, 0.65, -0.25); wdLeash.rotation.x = -0.55;
    wdLeash.material = makeMat(`${prefix}-leashMat`, "#ef4444");
    walkerDogProp.setEnabled(false);

    const syringeProp = BABYLON.MeshBuilder.CreateCylinder(`${prefix}-syringe`, { height: 0.24, diameter: 0.06 }, scene);
    syringeProp.parent = rightArm; syringeProp.position.set(0, -0.45, 0.14); syringeProp.rotation.x = Math.PI / 2;
    syringeProp.material = makeMat(`${prefix}-syrMat`, "#e0f2fe", "#ffffff");
    syringeProp.setEnabled(false);

    return {
      root, head, leftArm, rightArm, leftLeg, rightLeg, shirtMat, pantsMat, hardHat, safetyVest,
      props: {
        guitarProp, bookProp, hoeProp, lugWrenchProp, stampProp, cargoBoxProp,
        cartProp, bagProp, securityGearProp, walkerDogProp, syringeProp
      }
    };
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
  player.ellipsoid = new BABYLON.Vector3(0.36, 0.9, 0.36);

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
  let activeEditorMode = null;
  let shoppingCarryType = "";
  let shoppingCarryTimer = 0;

  function updateLocalAvatarAppearance() {
    if (!localAvatar) return;
    const wearingEPI = activeEditorMode === "build";
    localAvatar.hardHat.isVisible = Boolean(playerState.isBuilder || wearingEPI);
    if (localAvatar.safetyVest) localAvatar.safetyVest.isVisible = wearingEPI;

    const worn = playerState.clothesDurability < 25;
    const isSec = activeJob && activeJob.type === "security_guard";
    const sHex = isSec ? "#0f172a" : (worn ? "#64748b" : (playerState.shirtColor || "#0284c7"));
    const pHex = isSec ? "#09090b" : (worn ? "#475569" : (playerState.pantsColor || "#1e293b"));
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
      if (!rtdb) {
        roomWorldState.stations = data.stations || {};
      }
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
      // Estações de trabalho em tempo real (desocupam automaticamente se aluno fechar a aba e não gastam cota do Firestore)
      rtdb.ref(`salas/${roomId}/stations`).on("value", (snap) => {
        roomWorldState.stations = snap.val() || {};
      });

      const presenceRef = rtdb.ref(`salas/${roomId}/players`);
      presenceRef.child(playerState.uid).onDisconnect().remove();

      presenceRef.on("value", (snap) => {
        const all = snap.val() || {};
        const activeUids = new Set(Object.keys(all));
        const onlineEl = document.getElementById("online-count");
        if (onlineEl) onlineEl.textContent = activeUids.size;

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
            rp.avatar.hardHat.isVisible = Boolean(pData.isBuilder || pData.wearingEPI);
            if (rp.avatar.safetyVest) rp.avatar.safetyVest.isVisible = Boolean(pData.wearingEPI);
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
    if (now - lastPosBroadcast < 140) return;
    lastPosBroadcast = now;

    rtdb.ref(`salas/${currentRoomId}/players/${playerState.uid}`).set({
      uid: playerState.uid,
      name: playerState.name,
      avatarId: playerState.avatarId,
      shirtColor: playerState.clothesDurability < 25 ? "#64748b" : playerState.shirtColor,
      isBuilder: playerState.isBuilder,
      wearingEPI: activeEditorMode === "build",
      hasDiploma: playerState.hasDiploma,
      pet: playerState.pet || null,
      actionType: activeJob ? activeJob.type : (shoppingCarryType ? `carry_${shoppingCarryType}` : ""),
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
  // 8. CONSTRUÇÃO COMPARTILHADA COM EPIs E COLISÃO SEM PRENDER O JOGADOR ([B])
  // =========================================================================
  const placedMeshesMap = new Map();
  const placedFurnitureMap = new Map();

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
    updateLocalAvatarAppearance();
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
      hotbar.innerHTML = `<div style="width:100%;text-align:center;color:#fbbf24;font-weight:800;font-size:11px;">🦺 EPIs EQUIPADOS • MODO OBRA</div>${itemsHtml}<div style="width:100%;text-align:center;font-size:11px;color:#cbd5e1;"><strong>[ESPAÇO]</strong> Colocar • <strong>[X]</strong> Remover • <strong>[C]</strong> Cor • <strong>[G]</strong> Desprender • <strong>[B]</strong> Fechar</div>`;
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
      hotbar.innerHTML = `<div style="width:100%;text-align:center;color:#d8b4fe;font-weight:800;font-size:11px;">MÓVEIS & ELETRODOMÉSTICOS</div>${itemsHtml}<div style="width:100%;text-align:center;font-size:11px;color:#cbd5e1;"><strong>[ESPAÇO]</strong> Posicionar • <strong>[X]</strong> Guardar • <strong>[G]</strong> Desprender • <strong>[M]</strong> Fechar</div>`;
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
          mesh.checkCollisions = (blk.type !== "porta" && blk.type !== "grama");
          placedMeshesMap.set(k, mesh);
        });

        (lData.furniture || []).forEach((f) => {
          const cat = FURNITURE_CATALOG[f.type] || FURNITURE_CATALOG.cama;
          const k = `${f.gx},${f.gz}`;
          const mesh = BABYLON.MeshBuilder.CreateBox(`furn-${k}`, { width: cat.width, height: cat.height, depth: cat.depth }, scene);
          mesh.position.set(f.gx, cat.height / 2, f.gz);
          mesh.material = makeMat(`fmat-${k}`, cat.color);
          mesh.checkCollisions = true;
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

  function nudgePlayerOutOfPlacedSpot(gx, gz) {
    const dx = player.position.x - gx;
    const dz = player.position.z - gz;
    if (Math.abs(dx) < 0.95 && Math.abs(dz) < 0.95) {
      player.position.x -= Math.sin(player.rotation.y) * 1.1;
      player.position.z -= Math.cos(player.rotation.y) * 1.1;
      player.position.y = 1.0;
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
    const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.65);
    const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.65);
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
    nudgePlayerOutOfPlacedSpot(gx, gz);
    await saveLotToRoom(lot.id, { ...lData, blocks });
    modifyStats({ life: 1, econPoints: isContractor ? 8 : 4 });
    sfx.build(); renderHotbar();
    if (isContractor) notify("👷 Bloco assentado na obra do cliente! (+8 pts de colaboração)");
  }

  async function placeFurnitureItem() {
    const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.75);
    const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.75);
    const editable = getEditableLotAt(gx, gz);
    if (!editable || editable.isContractor) return notify("⚠️ Apenas o proprietário pode posicionar móveis dentro do próprio lote.");

    const fKey = FURNITURE_KEYS[selectedFurnitureIndex];
    const cat = FURNITURE_CATALOG[fKey];
    const count = (playerState.furnitureInventory && playerState.furnitureInventory[fKey]) || 0;
    if (count <= 0) { sfx.alert(); return notify(`⚠️ Sem ${cat.name}! Compre na Loja de Móveis.`); }

    const furn = (editable.lData.furniture || []).filter((f) => !(f.gx === gx && f.gz === gz));
    furn.push({ gx, gz, type: fKey });
    playerState.furnitureInventory[fKey] = count - 1;
    nudgePlayerOutOfPlacedSpot(gx, gz);
    await saveLotToRoom(editable.lot.id, { ...editable.lData, furniture: furn });
    modifyStats({ life: cat.lifeBonus, econPoints: 10 });
    sfx.build(); renderHotbar();
    notify(`🛋️ ${cat.name} posicionado!`);
  }

  async function removeLastItemAtCursor() {
    const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.65);
    const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.65);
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
  // 9. POSTOS DE TRABALHO MÚLTIPLOS + ANIMAÇÕES CORPORAIS E PROPS 3D
  // =========================================================================
  let activeJob = null;
  let currentLockedStationId = null;

  function applyPoseAndPropsToAvatar(av, act, t, isMoving, carryType = "") {
    if (!av) return;
    const p = av.props;
    if (p) {
      p.guitarProp.setEnabled(act === "guitar_play");
      p.bookProp.setEnabled(act === "sit_read" || act === "teach_class");
      p.hoeProp.setEnabled(act === "farm_hoe");
      if (p.lugWrenchProp) {
        p.lugWrenchProp.setEnabled(act === "mechanic_tire");
        if (act === "mechanic_tire") p.lugWrenchProp.rotation.y = t * 10;
      }
      p.stampProp.setEnabled(act === "office_type_stamp" || act === "prefecture_admin");
      p.cargoBoxProp.setEnabled(act === "market_carry_box");
      p.cartProp.setEnabled(carryType === "cart");
      p.bagProp.setEnabled(carryType === "bag");
      p.securityGearProp.setEnabled(act === "security_guard");
      p.walkerDogProp.setEnabled(act === "dog_walker");
      p.syringeProp.setEnabled(act === "vaccine_injection");
    }

    if (act === "sleep_bed") {
      av.root.position.set(0, -0.32, 0);
      av.root.rotation.x = -Math.PI / 2;
      av.leftArm.rotation.x = 0.15;
      av.rightArm.rotation.x = 0.15;
      return;
    }

    av.root.rotation.x = act === "farm_harvest" ? 0.55 : (act === "mechanic_tire" ? 0.25 : 0);
    const isSitting = ["sit_study", "sit_eat", "sit_read", "office_type_stamp", "prefecture_admin", "pray_kneel"].includes(act);
    av.root.position.y = isSitting ? -1.22 : ((act === "farm_harvest" || act === "mechanic_tire") ? -1.36 : -0.95);

    if (isSitting) {
      av.leftLeg.rotation.x = -1.45;
      av.rightLeg.rotation.x = -1.45;
    } else if (act === "farm_harvest" || act === "mechanic_tire") {
      av.leftLeg.rotation.x = -1.2;
      av.rightLeg.rotation.x = -1.2;
    } else if (act === "dog_walker") {
      av.leftLeg.rotation.x = Math.sin(t * 9) * 0.55;
      av.rightLeg.rotation.x = -Math.sin(t * 9) * 0.55;
    } else if (isMoving) {
      av.leftLeg.rotation.x = Math.sin(t * 10) * 0.6;
      av.rightLeg.rotation.x = -Math.sin(t * 10) * 0.6;
    } else {
      av.leftLeg.rotation.x = 0;
      av.rightLeg.rotation.x = 0;
    }

    switch (act) {
      case "sit_study":
        av.rightArm.rotation.x = -0.95 + Math.sin(t * 9) * 0.22;
        av.leftArm.rotation.x = -0.85;
        av.head.rotation.x = 0.25 + Math.sin(t * 4) * 0.06;
        break;
      case "teach_class":
        av.leftArm.rotation.x = -0.95;
        av.rightArm.rotation.x = -1.35 + Math.sin(t * 10) * 0.35;
        av.head.rotation.y = Math.sin(t * 3) * 0.2;
        break;
      case "sit_eat":
        av.rightArm.rotation.x = -1.1 + Math.sin(t * 7) * 0.55;
        av.leftArm.rotation.x = -0.7;
        av.head.rotation.x = 0.15 + Math.sin(t * 7) * 0.12;
        break;
      case "sit_read":
        av.leftArm.rotation.x = -0.95;
        av.rightArm.rotation.x = -0.95;
        av.head.rotation.x = 0.35;
        break;
      case "office_type_stamp":
      case "prefecture_admin":
        if (Math.floor(t) % 2 === 0) {
          av.leftArm.rotation.x = -1.05 + Math.sin(t * 22) * 0.18;
          av.rightArm.rotation.x = -1.05 + Math.cos(t * 22) * 0.18;
        } else {
          av.rightArm.rotation.x = -0.65 - Math.abs(Math.sin(t * 8)) * 0.75;
        }
        break;
      case "market_carry_box":
        av.leftArm.rotation.x = -1.15;
        av.rightArm.rotation.x = -1.15;
        av.leftLeg.rotation.x = Math.sin(t * 8) * 0.45;
        av.rightLeg.rotation.x = -Math.sin(t * 8) * 0.45;
        break;
      case "market_cashier":
        av.rightArm.rotation.x = -1.0 + Math.sin(t * 14) * 0.4;
        av.leftArm.rotation.x = -0.85;
        break;
      case "security_guard":
        av.rightArm.rotation.x = -0.95;
        av.leftArm.rotation.x = 0.1;
        av.head.rotation.y = Math.sin(t * 2.5) * 0.35;
        break;
      case "dog_walker":
        av.rightArm.rotation.x = -0.65;
        av.leftArm.rotation.x = -Math.sin(t * 9) * 0.45;
        if (p && p.walkerDogProp) p.walkerDogProp.position.y = Math.abs(Math.sin(t * 12)) * 0.08;
        break;
      case "vaccine_injection":
        av.rightArm.rotation.x = -1.25 + Math.sin(t * 6) * 0.2;
        av.leftArm.rotation.x = -0.45;
        break;
      case "farm_hoe":
        av.rightArm.rotation.x = -0.45 - Math.abs(Math.sin(t * 6.5)) * 1.25;
        av.leftArm.rotation.x = -0.35 - Math.abs(Math.sin(t * 6.5)) * 0.95;
        av.root.rotation.x = Math.abs(Math.sin(t * 6.5)) * 0.24;
        break;
      case "farm_harvest":
        av.leftArm.rotation.x = -1.25 + Math.sin(t * 9) * 0.4;
        av.rightArm.rotation.x = -1.25 + Math.cos(t * 9) * 0.4;
        av.head.rotation.x = 0.25;
        break;
      case "guitar_play":
        av.leftArm.rotation.x = -1.15;
        av.leftArm.rotation.z = -0.25;
        av.rightArm.rotation.x = -0.95 + Math.sin(t * 14) * 0.38;
        av.head.rotation.z = Math.sin(t * 4) * 0.12;
        break;
      case "factory_bench":
        av.leftArm.rotation.x = -1.05 + Math.sin(t * 15) * 0.25;
        av.rightArm.rotation.x = -1.05 + Math.cos(t * 15) * 0.25;
        break;
      case "mechanic_tire":
        av.rightArm.rotation.x = -1.25 + Math.sin(t * 16) * 0.35;
        av.leftArm.rotation.x = -1.1 + Math.cos(t * 16) * 0.3;
        break;
      case "car_wash":
        av.rightArm.rotation.x = -1.3 + Math.sin(t * 11) * 0.5;
        av.leftArm.rotation.x = -1.0 + Math.cos(t * 11) * 0.4;
        break;
      case "pray_kneel":
        av.leftArm.rotation.x = -1.15;
        av.rightArm.rotation.x = -1.15;
        av.head.rotation.x = 0.28;
        break;
      default:
        if (carryType === "cart") {
          av.leftArm.rotation.x = -0.95;
          av.rightArm.rotation.x = -0.95;
        } else if (act === "work") {
          av.rightArm.rotation.x = -1.1 + Math.sin(t * 12) * 0.45;
          av.leftArm.rotation.x = -0.9 + Math.cos(t * 12) * 0.35;
        } else if (isMoving) {
          av.leftArm.rotation.x = -Math.sin(t * 10) * 0.5;
          av.rightArm.rotation.x = Math.sin(t * 10) * 0.5;
        } else {
          av.leftArm.rotation.x *= 0.8;
          av.rightArm.rotation.x *= 0.8;
        }
        break;
    }
  }

  function resetAvatarPose() {
    localAvatar.root.rotation.set(0, 0, 0);
    localAvatar.root.position.set(0, -0.95, 0);
    localAvatar.head.rotation.set(0, 0, 0);
    localAvatar.rightArm.rotation.set(0, 0, 0);
    localAvatar.leftArm.rotation.set(0, 0, 0);
    localAvatar.rightLeg.rotation.set(0, 0, 0);
    localAvatar.leftLeg.rotation.set(0, 0, 0);
    applyPoseAndPropsToAvatar(localAvatar, "", 0, false, shoppingCarryType);
    updateLocalAvatarAppearance();
  }

  function startInstantAction({ type, targetPos, faceAngle, duration = 3.2, startMsg, onComplete }) {
    document.getElementById("action-modal").classList.add("hidden");
    if (targetPos) player.position.set(targetPos.x, 1.0, targetPos.z);
    if (typeof faceAngle === "number") player.rotation.y = faceAngle;
    activeJob = { type, elapsed: 0, duration, tickTimer: 0, onComplete };
    if (startMsg) notify(startMsg);
  }

  async function tryLockAndStartWork({ jobTypeId, stationId, stationLabel, type, targetPos, faceAngle, duration = 12.6, requiresFormalClothes = false, requiresDiploma = false, startMsg, onComplete }) {
    const workedToday = getWorkedJobsToday();
    if (workedToday.length >= GAME_CONFIG.maxWorkShiftsPerDay) {
      sfx.alert();
      return notify(`⚠️ Você já trabalhou em ${GAME_CONFIG.maxWorkShiftsPerDay} empregos no Dia ${playerState.dayCount}! Aguarde amanhecer o Dia ${playerState.dayCount + 1}.`);
    }
    if (workedToday.includes(jobTypeId)) {
      sfx.alert();
      return notify(`⚠️ Você já trabalhou neste emprego hoje! Escolha outro entre os ${GAME_CONFIG.maxWorkShiftsPerDay} empregos do período.`);
    }
    if (playerState.life < 20 || playerState.isWeak) {
      sfx.alert();
      return notify("⚠️ Você está FRACO(A) demais para trabalhar! Coma e beba água primeiro.");
    }
    if (requiresDiploma && !playerState.hasDiploma) {
      sfx.alert();
      return notify("🎓 Este cargo exige o Diploma Oficial da Escola Estadual Pérola (25 dias de aula + 3º Quiz)!");
    }
    if (requiresFormalClothes && playerState.clothesDurability < 25) {
      sfx.alert();
      return notify("👕 Sua roupa está velha/rasgada! Compre ou repare sua roupa na Loja de Roupas.");
    }

    const existing = roomWorldState.stations[stationId];
    if (existing && existing.uid !== playerState.uid && (Date.now() - (existing.ts || 0)) < 30000) {
      sfx.alert();
      return notify(`⚠️ O posto "${stationLabel}" está ocupado por ${existing.name} no momento!`);
    }

    currentLockedStationId = stationId;
    const lockObj = { uid: playerState.uid, name: playerState.name, ts: Date.now() };
    roomWorldState.stations[stationId] = lockObj;

    // Usa o Realtime Database para travar/destravar vagas instantaneamente (com limpeza automática ao desconectar)
    if (firebaseReady && rtdb && currentRoomId) {
      const stRef = rtdb.ref(`salas/${currentRoomId}/stations/${stationId}`);
      stRef.onDisconnect().remove();
      stRef.set(lockObj).catch(() => {});
    } else if (firebaseReady && db && currentRoomId) {
      db.collection("vida_na_terra_salas").doc(currentRoomId).set({
        stations: { [stationId]: lockObj }
      }, { merge: true }).catch(() => {});
    }

    document.getElementById("action-modal").classList.add("hidden");
    player.position.set(targetPos.x, 1.0, targetPos.z);
    player.rotation.y = faceAngle;
    activeJob = { type, elapsed: 0, duration, tickTimer: 0, onComplete };
    updateLocalAvatarAppearance();
    notify(startMsg);
  }

  function releaseCurrentStation() {
    if (!currentLockedStationId) return;
    const sid = currentLockedStationId;
    currentLockedStationId = null;
    delete roomWorldState.stations[sid];

    if (firebaseReady && rtdb && currentRoomId) {
      rtdb.ref(`salas/${currentRoomId}/stations/${sid}`).remove().catch(() => {});
    } else if (firebaseReady && db && currentRoomId) {
      db.collection("vida_na_terra_salas").doc(currentRoomId).set({
        stations: { [sid]: firebase.firestore.FieldValue.delete() }
      }, { merge: true }).catch(() => {});
    }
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
        player.position.set(17, 1.0, 18.2);
        const fee = Math.min(120, playerState.money);
        playerState.money = Math.round((playerState.money - fee) * 100) / 100;
        playerState.faintCount = (playerState.faintCount || 0) + 1;
        playerState.life = 35;
        playerState.isWeak = true;
        updateHUD(true);
        notify(`🏥 Atendimento de emergência concluído (taxa R$ ${fee.toFixed(2)}). Vá comer, beber água ou ir à Farmácia!`);
      }
    };
  };

  function updateActiveJobAnimation(delta) {
    activeJob.elapsed += delta;
    activeJob.tickTimer += delta;
    const t = activeJob.elapsed;

    if (activeJob.type === "dog_walker") {
      const ang = t * 0.9;
      player.position.x = 22 + Math.cos(ang) * 4.5;
      player.position.z = 7 + Math.sin(ang) * 4.5;
      player.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
      if (activeJob.tickTimer >= 1.4) { activeJob.tickTimer = 0; sfx.petSound(); }
    } else if (activeJob.type === "market_carry_box") {
      player.position.z = -8.6 + Math.sin(t * 2.5) * 0.8;
      player.rotation.y = Math.cos(t * 2.5) >= 0 ? 0 : Math.PI;
      if (activeJob.tickTimer >= 0.9) { activeJob.tickTimer = 0; sfx.workTick(); }
    } else if (activeJob.type === "market_cashier") {
      if (activeJob.tickTimer >= 0.75) { activeJob.tickTimer = 0; sfx.cashBeep(); }
    } else if (activeJob.type === "office_type_stamp" || activeJob.type === "prefecture_admin") {
      if (Math.floor(t) % 2 === 0) {
        if (activeJob.tickTimer >= 0.25) { activeJob.tickTimer = 0; sfx.typeKey(); }
      } else {
        if (activeJob.tickTimer >= 0.75) { activeJob.tickTimer = 0; sfx.stamp(); }
      }
    } else if (activeJob.type === "farm_hoe") {
      if (activeJob.tickTimer >= 0.65) { activeJob.tickTimer = 0; sfx.hoeHit(); }
    } else if (activeJob.type === "mechanic_tire") {
      if (activeJob.tickTimer >= 0.45) { activeJob.tickTimer = 0; sfx.wrenchSound(); }
    } else if (activeJob.type === "guitar_play") {
      if (activeJob.tickTimer >= 0.9) { activeJob.tickTimer = 0; sfx.guitarStrum(); }
    } else if (activeJob.type === "sit_study" || activeJob.type === "sit_read" || activeJob.type === "teach_class") {
      if (activeJob.tickTimer >= 1.0) { activeJob.tickTimer = 0; sfx.pageTurn(); }
    } else if (activeJob.type === "sleep_bed") {
      if (activeJob.tickTimer >= 1.6) { activeJob.tickTimer = 0; sfx.snore(); }
    } else if (activeJob.type === "soccer_kick") {
      if (t >= 1.1 && ballVel.lengthSquared() < 0.01) {
        ballVel = new BABYLON.Vector3((Math.random() - 0.5) * 3.5, 2.2, 11.5);
        sfx.kick();
      }
    } else if (activeJob.type === "car_wash") {
      if (activeJob.tickTimer >= 0.7) { activeJob.tickTimer = 0; sfx.washSound(); }
    } else if (activeJob.tickTimer >= 0.85) {
      activeJob.tickTimer = 0;
      sfx.workTick();
    }

    applyPoseAndPropsToAvatar(localAvatar, activeJob.type, t, false, shoppingCarryType);
  }

  // =========================================================================
  // 10. CICLO DIA/NOITE, NUVEM VIRAL E LADRÃO NOTURNO
  // =========================================================================
  let simHour = 8.0;
  let lastCheckedHour = 8;

  function onNewDayStarts() {
    playerState.dayCount = (playerState.dayCount || 1) + 1;
    playerState.workShiftsDay = playerState.dayCount;
    playerState.workedJobsToday = [];

    if (!playerState.ateToday || !playerState.drankToday) {
      playerState.isWeak = true;
      modifyStats({ life: -15 });
      notify(`🌅 Dia ${playerState.dayCount} começou, mas você não comeu/bebeu ontem (-15 VIDA)! Aula e 3 empregos liberados.`);
    } else {
      notify(`🌅 Amanheceu o Dia ${playerState.dayCount}! Sua aula diária e seus 3 empregos do período foram liberados.`);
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
      notify("🤧 Sua gripe piorou por falta de remédio (-10 VIDA). Vá à Farmácia ou Unidade de Saúde!");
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
    }
    if (playerState.loanDebt > 0) {
      playerState.loanDebt = Math.round(playerState.loanDebt * 1.02 * 100) / 100;
    }
    updateHUD(true);
  }

  function advanceToNextMorning() {
    simHour = 7.0;
    lastCheckedHour = 7;
    onNewDayStarts();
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
        notify("🦠 ALERTA SANITÁRIO: Uma nuvem viral surgiu na cidade! Tome vacina/injeção na Saúde ou compre máscara na Farmácia.");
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

    if (shoppingCarryTimer > 0) {
      shoppingCarryTimer -= delta;
      if (shoppingCarryTimer <= 0) {
        shoppingCarryType = "";
        resetAvatarPose();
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
    const workedToday = getWorkedJobsToday();
    const turnosHoje = workedToday.length;
    const jaFezEsteEmpregoHoje = workedToday.includes(baseId);
    const atingiuLimiteDiario = turnosHoje >= GAME_CONFIG.maxWorkShiftsPerDay;
    const baseDuration = opts.duration || 4.2;
    const tripledDuration = Math.round(baseDuration * 3 * 10) / 10;

    posList.forEach((pos, idx) => {
      const sid = `${baseId}_${idx}`;
      const occ = roomWorldState.stations[sid];
      const isBusy = occ && occ.uid !== playerState.uid && (Date.now() - (occ.ts || 0)) < 30000;
      const locked = isBusy || atingiuLimiteDiario || jaFezEsteEmpregoHoje;

      let subText = `Turno longo de ${tripledDuration.toFixed(0)}s • Restam ${GAME_CONFIG.maxWorkShiftsPerDay - turnosHoje} emprego(s) hoje`;
      let badgeText = `+R$ ${rewardMoney} | +${rewardPts} pts`;

      if (jaFezEsteEmpregoHoje) {
        subText = `Você já cumpriu este emprego hoje (escolha outro diferente!)`;
        badgeText = "CONCLUÍDO HOJE";
      } else if (atingiuLimiteDiario) {
        subText = `Limite de ${GAME_CONFIG.maxWorkShiftsPerDay} empregos no Dia ${playerState.dayCount} atingido`;
        badgeText = `${turnosHoje}/${GAME_CONFIG.maxWorkShiftsPerDay} HOJE`;
      } else if (isBusy) {
        subText = `Ocupado agora por ${occ.name}`;
        badgeText = `OCUPADO (${occ.name.split(" ")[0]})`;
      }

      addActionBtn(
        body,
        `${roleTitle} — Vaga #${idx + 1}`,
        subText,
        badgeText,
        () => {
          tryLockAndStartWork({
            jobTypeId: baseId,
            stationId: sid,
            stationLabel: `${roleTitle} #${idx + 1}`,
            type: opts.animType || "work",
            targetPos: pos,
            faceAngle: typeof pos.faceAngle === "number" ? pos.faceAngle : (opts.faceAngle || 0),
            duration: tripledDuration,
            requiresFormalClothes: Boolean(opts.formal),
            requiresDiploma: Boolean(opts.diploma),
            startMsg: `💼 Trabalhando em ${roleTitle} (Vaga #${idx + 1}) — Emprego ${turnosHoje + 1}/${GAME_CONFIG.maxWorkShiftsPerDay} (${tripledDuration.toFixed(0)}s)...`,
            onComplete: () => {
              const list = getWorkedJobsToday();
              if (!list.includes(baseId)) list.push(baseId);
              playerState.clothesDurability = Math.max(0, playerState.clothesDurability - clothesWear);
              modifyStats({ money: rewardMoney, econPoints: rewardPts, life: opts.lifeCost || -10, immediateSave: true });
              sfx.coin();
              notify(`💵 Emprego ${list.length}/${GAME_CONFIG.maxWorkShiftsPerDay} do Dia ${playerState.dayCount} concluído: +R$ ${rewardMoney},00 e +${rewardPts} pts!`);
            }
          });
        },
        locked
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
        startInstantAction({
          type: "sit_eat", targetPos: { x: 0, z: -2.4 }, faceAngle: Math.PI, duration: 2.0,
          startMsg: "💧 Bebendo água fresca no bebedouro...",
          onComplete: () => {
            playerState.drankToday = true;
            modifyStats({ life: 6 }); sfx.drinkWater();
            notify("💧 Hidratação concluída! (+6 VIDA).");
          }
        });
      });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "escola") {
      const jaEstudouHoje = playerState.lastSchoolDay >= playerState.dayCount;

      const info = document.createElement("div");
      info.className = "quiz-box";
      info.innerHTML = `<strong>📊 Escola Estadual Pérola — Frequência: ${playerState.schoolAttendance} / 25 aulas</strong><br><small>${playerState.hasDiploma ? "🎓 Diploma Oficial Conquistado! Você já pode lecionar como Professor(a) na Escola Estadual Pérola." : "Limite de 1 aula por ciclo Dia/Noite do jogo. Conclua os 25 dias de aula e os 3 Quizzes para emitir seu Diploma Oficial!"}</small>`;
      body.appendChild(info);

      addActionBtn(
        body,
        jaEstudouHoje
          ? `Aula do Dia ${playerState.dayCount} Concluída (Volte no Dia ${playerState.dayCount + 1})`
          : "Sentar na Carteira e Estudar (+1 Presença Diária)",
        jaEstudouHoje
          ? "Você já assistiu à sua aula deste ciclo Dia/Noite."
          : "Senta na carteira escolar 3D e registra a presença de hoje",
        jaEstudouHoje ? "1/1 HOJE" : "+1 Aula | +15 pts",
        () => {
          if (playerState.lastSchoolDay >= playerState.dayCount) {
            sfx.alert();
            return notify(`⚠️ Você já assistiu à aula do Dia ${playerState.dayCount}! Aguarde amanhecer o Dia ${playerState.dayCount + 1}.`);
          }
          startInstantAction({
            type: "sit_study",
            targetPos: { x: -16, z: -8.6 },
            faceAngle: Math.PI,
            duration: 3.2,
            startMsg: "📚 Estudando na Escola Estadual Pérola...",
            onComplete: () => {
              playerState.schoolAttendance += 1;
              playerState.lastSchoolDay = playerState.dayCount;
              modifyStats({ econPoints: 15, life: 2, immediateSave: true });
              sfx.success();
              notify(`🎓 Aula do Dia ${playerState.dayCount} concluída! Frequência: ${playerState.schoolAttendance}/25.`);
            }
          });
        },
        jaEstudouHoje
      );

      renderStationWorkButtons(
        body,
        "escola_perola_prof",
        "Professor(a) — Escola Estadual Pérola (Exige Diploma)",
        [{ x: -19.2, z: -9.8 }, { x: -18.0, z: -9.8 }],
        420,
        70,
        3,
        { animType: "teach_class", diploma: true, formal: true, lifeCost: -8, faceAngle: Math.PI }
      );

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
                  modifyStats({ econPoints: qz.rewardPoints, life: 5, immediateSave: true });
                  sfx.success();
                  if (qz.id === "quiz-nivel-3") {
                    playerState.hasDiploma = true;
                    playerState.diplomaDate = new Date().toLocaleDateString("pt-BR");
                    updateHUD(true);
                    modal.classList.add("hidden");
                    sendRoomChat("conquistou o DIPLOMA OFICIAL da Escola Estadual Pérola! 🎓🎉", true);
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

    if (target.id === "prefeitura") {
      renderStationWorkButtons(
        body,
        "prefeitura_aux_adm",
        "Auxiliar Administrativo — Prefeitura Municipal",
        [{ x: -18, z: 9.8 }, { x: -16, z: 9.8 }],
        215,
        35,
        3,
        { animType: "prefecture_admin", formal: true, lifeCost: -8, faceAngle: 0 }
      );
      renderStationWorkButtons(
        body,
        "prefeitura_seguranca",
        "Segurança / Guarda Municipal",
        [{ x: -14.2, z: 10.2 }],
        225,
        35,
        6,
        { animType: "security_guard", lifeCost: -9, faceAngle: Math.PI }
      );

      const total = playerState.money + playerState.savings;
      addActionBtn(body, "Solicitar Cesta Básica de Emergência", total < 50 ? "Disponível pois seu saldo está abaixo de R$ 50" : "Exclusivo para quem ficou sem recursos", total < 50 ? "GRATUITO | +28 VIDA" : "BLOQUEADO", () => {
        playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
        modifyStats({ life: 28 }); sfx.success(); modal.classList.add("hidden");
      }, total >= 50);
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "mercado") {
      addActionBtn(body, "🛒 Comprar Cesta de Mantimentos (Sair com Carrinho de Compras)", "Abastece alimentação/água e você sai empurrando um carrinho 3D", "-R$ 65 | +18 VIDA", () => {
        if (playerState.money < 65) return notify("⚠️ Saldo insuficiente.");
        playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
        shoppingCarryType = "cart";
        shoppingCarryTimer = 25;
        modifyStats({ money: -65, life: 18 }); sfx.cashBeep();
        notify("🛒 Compras realizadas! Você está empurrando o carrinho de compras.");
        modal.classList.add("hidden");
      });
      addActionBtn(body, "🛍️ Comprar Lanche & Água Rápida (Sair com Sacola)", "Abastece alimentação/água com sacola de compras na mão", "-R$ 35 | +12 VIDA", () => {
        if (playerState.money < 35) return notify("⚠️ Saldo insuficiente.");
        playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
        shoppingCarryType = "bag";
        shoppingCarryTimer = 25;
        modifyStats({ money: -35, life: 12 }); sfx.cashBeep();
        notify("🛍️ Compra rápida concluída! Você está carregando a sacola.");
        modal.classList.add("hidden");
      });

      renderStationWorkButtons(
        body,
        "mercado_caixa",
        "Operador(a) de Caixa Registradora",
        [{ x: 13.5, z: -8.8 }, { x: 15.5, z: -8.8 }],
        195,
        30,
        4,
        { animType: "market_cashier", lifeCost: -8, faceAngle: Math.PI }
      );
      renderStationWorkButtons(
        body,
        "mercado_estoque",
        "Repositor(a) — Carregar Caixas de Estoque",
        [{ x: 17.8, z: -8.6 }, { x: 20.6, z: -8.6 }],
        185,
        28,
        10,
        { animType: "market_carry_box", lifeCost: -11, faceAngle: 0 }
      );
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "petshop") {
      renderStationWorkButtons(
        body,
        "petshop_walker",
        "🐶 Passeador(a) de Cães (Leva o cãozinho na guia pela praça)",
        [{ x: 23.2, z: 9.2 }, { x: 26.8, z: 9.2 }],
        175,
        32,
        6,
        { animType: "dog_walker", lifeCost: -7, duration: 5.5 }
      );

      if (!playerState.pet) {
        PET_CATALOG.forEach((p) => {
          addActionBtn(body, `Adotar ${p.name}`, "Segue seu avatar 3D pela cidade e soma pontos de bem-estar!", `-R$ ${p.price}`, () => {
            if (playerState.money < p.price) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
            const petName = prompt(`Qual nome você quer dar para seu ${p.name}?`, "Rex") || "Amigão";
            playerState.pet = { typeId: p.id, name: petName.slice(0, 16), fedToday: true, healthy: true };
            modifyStats({ money: -p.price, life: 10, econPoints: 20, immediateSave: true });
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

    if (target.id === "hospital") {
      addActionBtn(body, "💉 Tomar Injeção / Vacina Imunizante", "Recebe aplicação de seringa 3D, cura virose e garante imunidade prolongada", "-R$ 25 | Cura + Imunidade", () => {
        if (playerState.money < 25) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        startInstantAction({
          type: "vaccine_injection", targetPos: { x: 17, z: 18.4 }, faceAngle: Math.PI, duration: 3.0,
          startMsg: "💉 Aplicando injeção/vacina imunizante na Unidade de Saúde...",
          onComplete: () => {
            playerState.isSick = false;
            playerState.hasMask = true;
            virusImmunityTimer = 240;
            modifyStats({ money: -25, life: 20 }); sfx.heal();
            notify("💉 Vacina aplicada! Você está curado e imunizado contra a nuvem viral.");
          }
        });
      });
      addActionBtn(body, "Check-up Preventivo Gratuito", "Consulta clínica e cura de virose", "GRATUITO | +15 VIDA", () => {
        playerState.isSick = false; modifyStats({ life: 15 }); sfx.heal(); modal.classList.add("hidden");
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
      addActionBtn(body, "💉 Injeção Antiviral Rápida na Farmácia", "Aplicação intramuscular para imunidade e recuperação rápida", "-R$ 40 | Imunidade +18 VIDA", () => {
        if (playerState.money < 40) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        startInstantAction({
          type: "vaccine_injection", targetPos: { x: 5, z: 11.2 }, faceAngle: 0, duration: 2.8,
          startMsg: "💉 Aplicando injeção antiviral na Farmácia...",
          onComplete: () => {
            playerState.isSick = false;
            playerState.hasMask = true;
            virusImmunityTimer = 200;
            modifyStats({ money: -40, life: 18 }); sfx.heal();
            notify("💉 Injeção aplicada com sucesso!");
          }
        });
      });
      addActionBtn(body, "😷 Máscara & Kit Imunidade", "Protege contra a nuvem viral circulante", "-R$ 30 | Imunidade Ativa", () => {
        if (playerState.money < 30) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
        playerState.hasMask = true;
        virusImmunityTimer = 180;
        modifyStats({ money: -30, life: 5 }); sfx.heal();
        notify("😷 Proteção ativada!");
        modal.classList.add("hidden");
      });
      renderStationWorkButtons(body, "farmacia_balcao", "Atendente / Farmacêutico", [{ x: 4, z: 11.2 }, { x: 6, z: 11.2 }], 220, 35, 4, { formal: true, lifeCost: -8 });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "banco") {
      addActionBtn(body, "Depositar R$ 200 na Poupança", "Rende +3%/dia e protege contra assalto noturno", "Depositar R$ 200", () => {
        const amt = Math.min(200, playerState.money);
        if (amt <= 0) return notify("⚠️ Sem saldo na carteira.");
        modifyStats({ money: -amt, econPoints: 8 });
        playerState.savings = Math.round((playerState.savings + amt) * 100) / 100;
        sfx.coin(); updateHUD(true); openInteractionModal(target);
      });
      addActionBtn(body, "Sacar R$ 200 da Poupança", `Saldo Poupança: R$ ${playerState.savings.toFixed(2)}`, "Sacar R$ 200", () => {
        const amt = Math.min(200, playerState.savings);
        if (amt <= 0) return notify("⚠️ Poupança zerada.");
        playerState.savings = Math.round((playerState.savings - amt) * 100) / 100;
        modifyStats({ money: amt });
        sfx.coin(); updateHUD(true); openInteractionModal(target);
      });
      renderStationWorkButtons(body, "banco_seguranca", "Segurança Patrimonial do Banco", [{ x: 31.5, z: 18.8 }, { x: 36.5, z: 18.8 }], 230, 36, 5, { animType: "security_guard", lifeCost: -9, faceAngle: Math.PI });
      renderStationWorkButtons(body, "banco_guiche", "Atendimento Bancário (Traje Formal)", [{ x: 33, z: 18.5 }, { x: 35, z: 18.5 }], 200, 30, 3, { formal: true, lifeCost: -8 });
      renderStationWorkButtons(body, "banco_analista", "Analista Financeiro (Diploma + Traje Formal)", [{ x: 34, z: 18.5 }], 380, 60, 3, { diploma: true, formal: true, lifeCost: -7 });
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
          notify(`👔 Você vestiu ${c.name}!`);
          modal.classList.add("hidden");
        });
      });

      renderStationWorkButtons(body, "loja_roupas", "Consultor(a) de Moda", [{ x: -6, z: 11.2 }, { x: -4, z: 11.2 }], 190, 30, 3, { formal: true, lifeCost: -8 });
      modal.classList.remove("hidden");
      return;
    }

    if (target.id === "construtora") {
      addActionBtn(
        body,
        playerState.isBuilder ? "✅ Você já é Construtor(a) Civil Registrado(a)" : "👷 Registrar-se como Construtor(a) Civil",
        "Habilita você a ser contratado(a) por colegas para construir nos terrenos deles (com EPIs)!",
        playerState.isBuilder ? "ATIVO" : "GRATUITO | Crachá 👷",
        () => {
          if (playerState.isBuilder) return notify("👷 Você já possui registro de Construtor(a)!");
          playerState.isBuilder = true;
          updateHUD(true);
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

    if (target.isLot) {
      const lData = roomWorldState.lots[target.id];
      const isMine = lData && lData.ownerUid === playerState.uid;

      if (!lData || !lData.ownerUid) {
        addActionBtn(body, `Comprar Escritura do ${target.name}`, "Terreno 14x14m permanente nas 3 aulas", "-R$ 950 | +50 pts", async () => {
          if (playerState.ownedLotId) return notify("⚠️ Você já possui um terreno!");
          if (playerState.money < 950) { sfx.alert(); return notify("⚠️ Saldo insuficiente (R$ 950,00)."); }
          playerState.ownedLotId = target.id;
          modifyStats({ money: -950, econPoints: 50, life: 5, immediateSave: true });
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
          notify("📜 Terreno adquirido! Use [B] para vestir os EPIs e construir!");
          modal.classList.add("hidden");
        });
      } else if (isMine) {
        addActionBtn(body, "Construir no Meu Terreno [Tecla B] (Veste EPIs)", "Equipa capacete e colete refletivo para assentar blocos", "Tecla [B]", () => {
          activeEditorMode = "build"; renderHotbar(); modal.classList.add("hidden");
        });
        addActionBtn(body, "Mobiliar Minha Casa [Tecla M]", "Posiciona cama, sofá, geladeira, fogão e TV", "Tecla [M]", () => {
          activeEditorMode = "furniture"; renderHotbar(); modal.classList.add("hidden");
        });
        addActionBtn(body, "Descansar / Dormir na Minha Casa (Avança para o Próximo Dia)", "Passa a noite protegido do ladrão noturno e libera novo dia", "Gratuito | +25 VIDA", () => {
          startInstantAction({
            type: "sleep_bed", targetPos: { x: target.x, z: target.z }, faceAngle: 0, duration: 3.4,
            startMsg: "😴 Descansando na sua residência até amanhecer...",
            onComplete: () => { advanceToNextMorning(); modifyStats({ life: 25 }); sfx.heal(); }
          });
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
            modifyStats({ money: -pay, econPoints: 20, immediateSave: true });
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
          addActionBtn(body, "👷 Abrir Ferramentas de Obra (Contrato Ativo + EPIs)", "Você foi contratado para construir neste terreno!", "Tecla [B]", () => {
            activeEditorMode = "build"; renderHotbar(); modal.classList.add("hidden");
          });
        }
        if (lData.forSalePrice && lData.forSalePrice > 0) {
          addActionBtn(body, `Comprar Imóvel de ${lData.ownerName}`, "Transfere escritura, casa construída e móveis para você!", `-R$ ${lData.forSalePrice}`, async () => {
            if (playerState.ownedLotId) return notify("⚠️ Você já possui um terreno!");
            if (playerState.money < lData.forSalePrice) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
            const price = lData.forSalePrice;
            modifyStats({ money: -price, econPoints: 45, immediateSave: true });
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
      renderStationWorkButtons(body, "fabrica_linha", "Bancada da Linha de Montagem", [{ x: -36, z: -10.3 }, { x: -34, z: -10.3 }, { x: -32, z: -10.3 }], 210, 35, 10, { animType: "factory_bench", faceAngle: Math.PI });
    } else if (target.id === "fazenda") {
      renderStationWorkButtons(body, "fazenda_canteiro", "Capinar Canteiro com Enxada (Grande Lavoura)", [{ x: -4.4, z: -36.5 }, { x: 0, z: -36.5 }, { x: 4.4, z: -36.5 }], 185, 30, 10, { animType: "farm_hoe", faceAngle: Math.PI });
      addActionBtn(body, "Agachar e Colher Hortaliças Frescas", "Agacha-se na grande lavoura e colhe hortaliças com as mãos", "Gratuito | Comida OK | +10 VIDA", () => {
        startInstantAction({
          type: "farm_harvest", targetPos: { x: 0, z: -36.8 }, faceAngle: Math.PI, duration: 3.4,
          startMsg: "🥬 Agachado(a) colhendo hortaliças frescas na grande lavoura...",
          onComplete: () => { playerState.ateToday = true; modifyStats({ life: 10 }); sfx.heal(); }
        });
      });
    } else if (target.id === "oficina") {
      renderStationWorkButtons(
        body,
        "oficina_box",
        "Trocar Pneu do Carro com Chave de Roda",
        [
          { x: 14.8, z: -23.5, faceAngle: Math.PI },
          { x: 17.2, z: -23.5, faceAngle: Math.PI }
        ],
        235,
        38,
        12,
        { animType: "mechanic_tire" }
      );
    } else if (target.id === "moveis") {
      renderStationWorkButtons(body, "moveis_doca", "Entrega de Móveis", [{ x: 32, z: -25.2 }, { x: 36, z: -25.2 }], 180, 28, 9, { faceAngle: Math.PI });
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
      renderStationWorkButtons(
        body,
        "carros_lava",
        "Lavagem Automotiva (3 Carros em Exposição)",
        [
          { x: -38.6, z: -27.4, faceAngle: Math.PI / 2 },
          { x: -32.2, z: -27.4, faceAngle: -Math.PI / 2 }
        ],
        160,
        24,
        9,
        { animType: "car_wash" }
      );
      renderStationWorkButtons(
        body,
        "carros_vendas",
        "Consultor(a) de Vendas (Com Diploma)",
        [
          { x: -35.6, z: -25.0, faceAngle: Math.PI },
          { x: -32.4, z: -25.0, faceAngle: Math.PI }
        ],
        360,
        55,
        4,
        { diploma: true, formal: true, lifeCost: -8 }
      );
      if (!playerState.hasCar) {
        addActionBtn(body, "Comprar Carro Próprio (Modelo Esportivo Vermelho)", "Estaciona na frente do seu terreno", "-R$ 3.500 | +120 pts", () => {
          if (!playerState.ownedLotId) return notify("⚠️ Compre um terreno primeiro!");
          if (playerState.money < 3500) { sfx.alert(); return notify("⚠️ Saldo insuficiente."); }
          playerState.hasCar = true; modifyStats({ money: -3500, econPoints: 120, life: 10, immediateSave: true });
          syncWorldVisualsFromRoom(); sfx.success(); modal.classList.add("hidden");
        });
      }
    } else if (target.id === "escritorio") {
      renderStationWorkButtons(body, "escritorio_mesa", "Digitar & Carimbar Documentos (Traje Formal)", [{ x: -35, z: 11.1 }, { x: -33, z: 11.1 }], 200, 30, 3, { animType: "office_type_stamp", formal: true, lifeCost: -8, faceAngle: 0 });
      renderStationWorkButtons(body, "escritorio_gestor", "Gestor(a) Contábil (Diploma + Traje Formal)", [{ x: -34, z: 11.1 }], 390, 65, 3, { animType: "office_type_stamp", diploma: true, formal: true, lifeCost: -7, faceAngle: 0 });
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
      addActionBtn(body, "Sentar à Mesa: Prato Feito + Água Mineral", "Senta na mesa do restaurante e faz a refeição do dia", "-R$ 45 | +22 VIDA", () => {
        if (playerState.money < 45) return notify("⚠️ Saldo insuficiente.");
        startInstantAction({
          type: "sit_eat", targetPos: { x: 8.6, z: 2 }, faceAngle: Math.PI / 2, duration: 3.4,
          startMsg: "🍽️ Sentado(a) à mesa almoçando e bebendo água...",
          onComplete: () => {
            playerState.ateToday = true; playerState.drankToday = true; playerState.isWeak = false;
            modifyStats({ money: -45, life: 22 }); sfx.heal();
          }
        });
      });
    } else if (target.id === "hotel") {
      addActionBtn(body, "Deitar na Cama e Dormir (Avança para o Próximo Dia)", "Deita na cama 3D do Hotel, protege do ladrão noturno e libera novo dia", "-R$ 60 | +25 VIDA", () => {
        if (playerState.money < 60) return notify("⚠️ Saldo insuficiente.");
        startInstantAction({
          type: "sleep_bed", targetPos: { x: -16, z: -24.5 }, faceAngle: Math.PI, duration: 3.8,
          startMsg: "😴 Deitado(a) na cama do Hotel dormindo até amanhecer...",
          onComplete: () => { advanceToNextMorning(); modifyStats({ money: -60, life: 25 }); sfx.heal(); }
        });
      });
    } else if (target.id === "cultura") {
      addActionBtn(body, "Subir ao Palco e Tocar Violão", "Sobe no palco cultural e toca acordes ao vivo", "Gratuito | +18 VIDA", () => {
        startInstantAction({
          type: "guitar_play", targetPos: { x: 0, z: 19.3 }, faceAngle: Math.PI, duration: 4.0,
          startMsg: "🎸 Tocando violão no palco do Centro Cultural...",
          onComplete: () => { modifyStats({ life: 18, econPoints: 15 }); }
        });
      });
    } else if (target.id === "igreja") {
      addActionBtn(body, "Momento de Oração e Reflexão", "Ajoelha-se em reflexão e renovação interior", "Voluntário | +16 VIDA", () => {
        startInstantAction({
          type: "pray_kneel", targetPos: { x: -29.2, z: 2 }, faceAngle: -Math.PI / 2, duration: 3.2,
          startMsg: "🙏 Em momento de oração e paz...",
          onComplete: () => { modifyStats({ life: 16 }); sfx.chime(); }
        });
      });
    } else if (target.id === "esporte") {
      addActionBtn(body, "Chutar Bola no Gol na Arena", "Corre em campo e chuta a bola em direção ao gol", "Gratuito | +20 VIDA", () => {
        soccerBall.position.set(34, 0.23, 5);
        ballVel = new BABYLON.Vector3(0, 0, 0);
        startInstantAction({
          type: "soccer_kick", targetPos: { x: 34, z: 3.4 }, faceAngle: 0, duration: 2.6,
          startMsg: "⚽ Batendo uma bola na Arena Esportiva...",
          onComplete: () => { modifyStats({ life: 20 }); }
        });
      });
    } else if (target.isBench) {
      const book = BOOK_TITLES[Math.floor(Math.random() * BOOK_TITLES.length)];
      addActionBtn(body, `Sentar e Ler "${book}" no Banco`, "Senta-se no banco da praça com livro na mão", "Gratuito | +14 VIDA", () => {
        startInstantAction({
          type: "sit_read", targetPos: { x: target.x + Math.sin(target.sitAngle) * 0.75, z: target.z + Math.cos(target.sitAngle) * 0.75 }, faceAngle: target.sitAngle, duration: 3.4,
          startMsg: `📖 Lendo "${book}" no banco da praça...`,
          onComplete: () => { modifyStats({ life: 14, econPoints: 10 }); }
        });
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
      modifyStats({ money: offer.amount, immediateSave: true });
      sfx.coin();
      notify(`💸 Você recebeu um PIX de R$ ${offer.amount.toFixed(2)} de ${offer.fromName} (${offer.reason || "Transferência"})!`);
    } else if (offer.type === "lot_sold") {
      playerState.ownedLotId = null;
      modifyStats({ money: offer.amount, econPoints: 30, immediateSave: true });
      sfx.coin();
      notify(`🏡 ${offer.fromName} comprou seu imóvel (${offer.lotName}) por R$ ${offer.amount.toFixed(2)}!`);
    } else if (offer.type === "loan_offer") {
      const accept = confirm(`🤝 ${offer.fromName} ofereceu um empréstimo de R$ ${offer.amount.toFixed(2)} (total a devolver: R$ ${offer.totalToRepay.toFixed(2)}). Deseja aceitar?`);
      if (accept) {
        playerState.peerDebt += offer.totalToRepay;
        playerState.peerCreditorUid = offer.fromUid;
        playerState.peerCreditorName = offer.fromName;
        modifyStats({ money: offer.amount, immediateSave: true });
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
        modifyStats({ money: -val, econPoints: 25, immediateSave: true });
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
        modifyStats({ money: -amt, immediateSave: true });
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
        modifyStats({ money: -amt, immediateSave: true });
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
    document.getElementById("modal-desc").textContent = "Pontuação composta por Educação na E.E. Pérola (20), Vivência/Dias (20), Saúde/Pet (15), Finanças (25) e Moradia/Colaboração (20).";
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
    document.getElementById("diploma-room").textContent = `${currentRoomName || "Turma Oficial"} — Escola Estadual Pérola`;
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
    updateHUD(true);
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
  document.getElementById("btn-sair-sala").onclick = () => {
    flushSaveProgressNow();
    location.reload();
  };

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
  // 14. CONTROLES DE TECLADO (INCLUINDO [G] DESPRENDER) E LOOP PRINCIPAL 3D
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
    if (k === "g") {
      player.position.x -= Math.sin(player.rotation.y) * 1.4;
      player.position.z -= Math.cos(player.rotation.y) * 1.4;
      player.position.y = 1.0;
      notify("🔓 Posição desbloqueada!");
    }
    if (k === "p" && playerState.pet) {
      modifyStats({ life: 5 });
      sfx.petSound();
      notify(`🐾 Você brincou com ${playerState.pet.name}! (+5 VIDA)`);
    }
    if (k === "b") {
      activeEditorMode = activeEditorMode === "build" ? null : "build";
      renderHotbar();
      if (activeEditorMode === "build") notify("🦺 EPIs vestidos (Capacete + Colete Refletivo)! Obra liberada.");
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
    const nowSec = performance.now() / 1000;

    if (ballVel.lengthSquared() > 0.001) {
      soccerBall.position.addInPlace(ballVel.scale(delta));
      ballVel.y -= 9.8 * delta;
      if (soccerBall.position.y <= 0.23) {
        soccerBall.position.y = 0.23;
        ballVel.y = Math.abs(ballVel.y) * 0.45;
        ballVel.x *= 0.88;
        ballVel.z *= 0.88;
      }
      if (soccerBall.position.z > 9.1 && Math.abs(soccerBall.position.x - 34) < 1.5) {
        sfx.success();
        notify("⚽ GOOOL NA ARENA ESPORTIVA!");
        ballVel = new BABYLON.Vector3(0, 0, -4);
      }
    } else if (started && Math.hypot(player.position.x - soccerBall.position.x, player.position.z - soccerBall.position.z) < 0.85) {
      const pushDir = soccerBall.position.subtract(player.position);
      pushDir.y = 0;
      if (pushDir.lengthSquared() > 0.001) {
        pushDir.normalize();
        ballVel = new BABYLON.Vector3(pushDir.x * 7.5, 1.8, pushDir.z * 7.5);
        sfx.kick();
      }
    }

    remotePlayers.forEach((rp) => {
      rp.root.position = BABYLON.Vector3.Lerp(rp.root.position, rp.targetPos, 0.2);
      rp.root.rotation.y = rp.targetRot;
      const act = (rp.data && rp.data.actionType) || "";
      const carry = act.startsWith("carry_") ? act.replace("carry_", "") : "";
      const cleanAct = act.startsWith("carry_") ? "" : act;
      applyPoseAndPropsToAvatar(rp.avatar, cleanAct, nowSec, Boolean(rp.data && rp.data.moving), carry);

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
          notify("🤧 Você atravessou a nuvem viral e pegou gripe! Vá à Unidade de Saúde (Vacina) ou Farmácia.");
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
      updateActiveJobAnimation(delta);
      broadcastMyPosition(activeJob.type === "dog_walker" || activeJob.type === "market_carry_box");

      if (activeJob.elapsed >= activeJob.duration) {
        const fin = activeJob;
        activeJob = null;
        resetAvatarPose();
        try {
          fin.onComplete();
        } finally {
          releaseCurrentStation();
        }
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
        walkCycle += delta * (running ? 1.4 : 0.9);
      }

      applyPoseAndPropsToAvatar(localAvatar, "", walkCycle, isMoving, shoppingCarryType);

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
        const gx = Math.round(player.position.x + Math.sin(player.rotation.y) * 1.65);
        const gz = Math.round(player.position.z + Math.cos(player.rotation.y) * 1.65);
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
