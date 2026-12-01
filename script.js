// ═══════════════════════════════════════════════════════════════════
// P.U.L.S.E — JavaScript Principal (VERSÃO DEFINITIVA E CORRIGIDA)
// ═══════════════════════════════════════════════════════════════════

// ─── 01. CONSTANTES E UTILITÁRIOS ───
function safeParse(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || null;
  } catch (e) {
    console.warn(`Erro ao ler ${key} do localStorage. Resetando...`);
    localStorage.removeItem(key);
    return null;
  }
}

const API_URL = 'http://localhost:3000';
let toastTimeout = null;

function showToast(msg, tipo = 'info', duration = 3000) {
  const t = document.getElementById('toast');
  if (!t) return;
  if (toastTimeout) clearTimeout(toastTimeout);
  t.textContent = msg;
  t.className = 'toast show'; 
  if (tipo !== 'info') t.classList.add(`toast-${tipo}`);
  toastTimeout = setTimeout(() => t.classList.remove('show'), duration);
}

async function apiRequest(endpoint, method = 'GET', body = null) {
  const token = localStorage.getItem('pulse_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  
  const config = { method, headers };
  if (body) config.body = JSON.stringify(body);

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    
    // Tratamento de Sessão Expirada
    if (response.status === 401) {
      localStorage.removeItem('pulse_token');
      localStorage.removeItem('pulse_session');
      showToast('Sua sessão expirou. Faça login novamente.', 'warning');
      setTimeout(() => window.location.href = 'index.html', 2000);
      throw new Error('Sessão expirada');
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Erro no servidor');
    return data;
  } catch (error) {
    if (error.message === 'Failed to fetch') {
      showToast('❌ Servidor indisponível. Verifique sua conexão.', 'error');
    } else if (error.message !== 'Sessão expirada') {
      showToast('❌ ' + error.message, 'error');
    }
    throw error;
  }
}

// ─── 02. SISTEMA DE TEMA ───
function getSystemTheme() {
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  const resolved = theme === 'system' ? getSystemTheme() : theme;
  document.body.setAttribute('data-theme', resolved);
  const icons = { system: '💻', light: '☀️', dark: '🌙' };
  const iconEl = document.getElementById('currentThemeIcon');
  if (iconEl) iconEl.textContent = icons[theme] || '💻';
  document.querySelectorAll('.theme-option').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.theme === theme);
  });
}

function setTheme(theme) {
  localStorage.setItem('pulse_theme', theme);
  applyTheme(theme);
  closeThemeMenu();
  showToast('🎨 Tema alterado', 'success');

  if (typeof carregarHistoricoHumor === 'function') {
    carregarHistoricoHumor();
  }
}



function toggleThemeMenu(e) { if (e) e.stopPropagation(); document.getElementById('themeSelector')?.classList.toggle('open'); }
function closeThemeMenu() { document.getElementById('themeSelector')?.classList.remove('open'); }
function initTheme() { applyTheme(localStorage.getItem('pulse_theme') || 'system'); }

// ─── 03. AUTENTICAÇÃO E GAMIFICAÇÃO ───
function protegerRotas() {
  const token = localStorage.getItem('pulse_token');
  const path = window.location.pathname;
  const page = path.split('/').pop() || 'index.html';
  const paginasPublicas = ['index.html', '404.html', ''];

  if (!token && !paginasPublicas.includes(page)) {
    const isSubfolder = path.includes('/humor/') || path.includes('/autocuidado/') || 
                        path.includes('/rotina/') || path.includes('/forum/') || 
                        path.includes('/nutricao/');
    const redirectURL = isSubfolder ? '../index.html?acesso=negado' : 'index.html?acesso=negado';
    window.location.href = redirectURL;
  }
}

function openAuthModal(tab = 'login') {
  document.getElementById('authModal')?.classList.add('open');
  document.getElementById('userDropdown')?.classList.remove('open');
  switchModalTab(tab);
}

function closeAuthModal() { document.getElementById('authModal')?.classList.remove('open'); }

function switchModalTab(tab) {
  document.querySelectorAll('.auth-modal .auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-modal .auth-panel').forEach(p => p.classList.remove('active'));
  
  if (tab === 'login') {
    document.querySelector('.auth-modal .auth-tab[data-tab="login"]')?.classList.add('active');
    document.getElementById('modalLoginPanel')?.classList.add('active');
  } else {
    document.querySelector('.auth-modal .auth-tab[data-tab="register"]')?.classList.add('active');
    document.getElementById('modalRegisterPanel')?.classList.add('active');
  }
}

function atualizarGamificacao(session) {
  const xp = session.xp || 0;
  const streak = session.streak || 0;

  let nivel = 1; let nomeNivel = "Semente"; let icone = "🌱"; let proximoXp = 100;

  if (xp >= 1000) { nivel = 5; nomeNivel = "Floresta"; icone = "🌲"; proximoXp = 1000; }
  else if (xp >= 600) { nivel = 4; nomeNivel = "Árvore"; icone = "🌳"; proximoXp = 1000; }
  else if (xp >= 300) { nivel = 3; nomeNivel = "Planta"; icone = "🪴"; proximoXp = 600; }
  else if (xp >= 100) { nivel = 2; nomeNivel = "Broto"; icone = "🌿"; proximoXp = 300; }

  const xpAnterior = nivel === 1 ? 0 : (nivel === 2 ? 100 : (nivel === 3 ? 300 : 600));
  const progresso = ((xp - xpAnterior) / (proximoXp - xpAnterior)) * 100;

  if (document.getElementById('userLevelIcon')) document.getElementById('userLevelIcon').textContent = icone;
  if (document.getElementById('userLevelName')) document.getElementById('userLevelName').textContent = `Nível ${nivel} - ${nomeNivel}`;
  if (document.getElementById('userStreak')) document.getElementById('userStreak').textContent = `🔥 ${streak} ${streak === 1 ? 'dia' : 'dias'}`;
  if (document.getElementById('userXpBar')) document.getElementById('userXpBar').style.width = `${Math.min(progresso, 100)}%`;
  if (document.getElementById('userXpText')) document.getElementById('userXpText').textContent = `${xp} / ${proximoXp} XP`;
}

function updateAuthUI() {
  const session = safeParse('pulse_session') || {};
  const isLoggedIn = session.loggedIn === true;

  if (document.getElementById('avatarIcon')) document.getElementById('avatarIcon').textContent = isLoggedIn ? '😊' : '👤';
  if (document.getElementById('userStatus')) document.getElementById('userStatus').classList.toggle('logged-in', isLoggedIn);

  const loggedOut = document.getElementById('dropdownLoggedOut');
  const loggedIn = document.getElementById('dropdownLoggedIn');
  
  if (loggedOut) loggedOut.style.display = isLoggedIn ? 'none' : 'flex';
  if (loggedIn) loggedIn.style.display = isLoggedIn ? 'flex' : 'none';

  if (isLoggedIn) {
    if (document.getElementById('dropdownUserName')) document.getElementById('dropdownUserName').textContent = session.name;
    if (document.getElementById('dropdownUserEmail')) document.getElementById('dropdownUserEmail').textContent = session.email;
    if (document.getElementById('dropdownAvatar')) document.getElementById('dropdownAvatar').textContent = session.name.charAt(0).toUpperCase();
    
    atualizarGamificacao(session);
  }
}

async function handleModalRegister(e) {
  e.preventDefault();
  const name = document.getElementById('modalRegName').value.trim();
  const email = document.getElementById('modalRegEmail').value.trim().toLowerCase();
  const password = document.getElementById('modalRegPassword').value;
  const course = document.getElementById('modalRegCourse').value.trim();

  if (!name || !email || !password) return showToast('⚠️ Preencha todos os campos!', 'warning');

  try {
    const data = await apiRequest('/api/auth/register', 'POST', { name, email, password, course });
    localStorage.setItem('pulse_token', data.token);
    localStorage.setItem('pulse_session', JSON.stringify({ 
      name: data.user.name, 
      email: data.user.email, 
      xp: data.user.xp || 0, 
      streak: data.user.streak || 1, 
      loggedIn: true 
    }));
    
    showToast('🎉 Conta criada com sucesso!', 'success');
    closeAuthModal();
    updateAuthUI(); 
    alternarHome(); 
  } catch (err) {}
}

async function handleModalLogin(e) {
  e.preventDefault();
  const email = document.getElementById('modalLoginEmail').value.trim().toLowerCase();
  const password = document.getElementById('modalLoginPassword').value;

  if (!email || !password) return showToast('⚠️ Preencha e-mail e senha!', 'warning');

  try {
    const data = await apiRequest('/api/auth/login', 'POST', { email, password });
    localStorage.setItem('pulse_token', data.token);
    localStorage.setItem('pulse_session', JSON.stringify({ 
      name: data.user.name, 
      email: data.user.email, 
      xp: data.user.xp || 0, 
      streak: data.user.streak || 1, 
      loggedIn: true 
    }));
    
    showToast('✅ Bem-vindo(a), ' + data.user.name + '!', 'success');
    closeAuthModal();
    updateAuthUI(); 
    alternarHome(); 
  } catch (err) {}
}

function handleLogout() {
  localStorage.removeItem('pulse_token');
  localStorage.removeItem('pulse_session');
  document.getElementById('userDropdown')?.classList.remove('open');
  showToast('👋 Até logo!', 'info');
  setTimeout(() => window.location.href = 'index.html', 1000);
}

function alternarHome() {
  const token = localStorage.getItem('pulse_token');
  const homeVisitante = document.getElementById('homeVisitante');
  const homeLogado = document.getElementById('homeLogado');

  if (homeVisitante && homeLogado) {
    if (token) {
      homeVisitante.style.display = 'none';
      homeLogado.style.display = 'block';
      const session = safeParse('pulse_session') || {};
      if (document.getElementById('welcomeName') && session.name) {
        document.getElementById('welcomeName').textContent = session.name;
      }
    } else {
      homeVisitante.style.display = 'block';
      homeLogado.style.display = 'none';
    }
  }
}

// ─── 04. NAVEGAÇÃO ───
function toggleUserDropdown() { document.getElementById('userDropdown')?.classList.toggle('open'); }

function closeAllDropdowns(except = null) {
  document.querySelectorAll('.dropdown-menu').forEach(menu => {
    if (menu !== except) {
      menu.classList.remove('show');
      const link = menu.closest('.dropdown')?.querySelector('.nav-link');
      if (link) link.setAttribute('aria-expanded', 'false');
    }
  });
}

// ─── 05. HUMOR ───
function initHumor() {
  const btns = document.querySelectorAll('.humor-btn');
  if (!btns.length) return;
  let selectedMood = null;
  let selectedLabel = "Nenhum humor selecionado";

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedMood = btn.dataset.mood;
      selectedLabel = btn.dataset.label;
      const labelEl = document.getElementById('selectedLabel');
      if (labelEl) labelEl.textContent = `Selecionado: ${selectedLabel}`;
    });
  });

  document.getElementById('saveHumor')?.addEventListener('click', async () => {
    if (!selectedMood) return showToast('⚠️ Selecione um humor primeiro!', 'warning');
    
    const textoBoas = document.getElementById('coisaBoa')?.value || 'Nada relatado';
    const textoRuins = document.getElementById('coisaRuim')?.value || 'Nada relatado';
    const notaCompleta = `✨ Boas: ${textoBoas} | 💭 Ruins: ${textoRuins}`;

    try {
      const res = await apiRequest('/api/data/mood', 'POST', { mood: selectedLabel, note: notaCompleta, date: new Date().toISOString() });
      showToast(`✅ Humor salvo! +${res.xpGanho} XP`, 'success');
      
      const session = safeParse('pulse_session');
      if (session) {
        session.xp = (session.xp || 0) + res.xpGanho;
        localStorage.setItem('pulse_session', JSON.stringify(session));
        updateAuthUI();
      }
      
      if (document.getElementById('coisaBoa')) document.getElementById('coisaBoa').value = '';
      if (document.getElementById('coisaRuim')) document.getElementById('coisaRuim').value = '';
      btns.forEach(b => b.classList.remove('selected'));
      selectedMood = null;
      if (document.getElementById('selectedLabel')) document.getElementById('selectedLabel').textContent = 'Nenhum humor selecionado';
      
      carregarHistoricoHumor(); 
      atualizarEstatisticasGlobais();
    } catch (err) { console.error(err); }
  });
  carregarHistoricoHumor();
}

function getEmojiHumor(mood) {
  const emojis = { 'Ótimo': '😄', 'Bem': '🙂', 'Neutro': '😐', 'Mal': '😔', 'Muito mal': '😢' };
  return emojis[mood] || '📝';
}

async function carregarHistoricoHumor() {
  const container = document.getElementById('humorHistory');
  if (!container) return;

  try {
    const historico = await apiRequest('/api/data/mood', 'GET');
    if (historico.length === 0) {
      container.innerHTML = '<p style="color:var(--texto-suave);font-size:0.88rem;">Nenhum registro ainda.</p>';
      return;
    }
    container.innerHTML = '';
    historico.forEach(item => {
      const dataFormatada = new Date(item.date).toLocaleDateString('pt-BR');
      const emojiCorreto = getEmojiHumor(item.mood);
      
      const div = document.createElement('div');
      div.className = 'humor-log-item';
      
      // Criação segura dos elementos (Proteção contra XSS)
      const spanEmoji = document.createElement('span');
      spanEmoji.className = 'humor-log-emoji';
      spanEmoji.textContent = emojiCorreto;
      
      const divInfo = document.createElement('div');
      divInfo.style.flex = '1';
      
      const divMood = document.createElement('div');
      divMood.style.cssText = 'font-weight:700;color:var(--texto);';
      divMood.textContent = item.mood;
      
      const divData = document.createElement('div');
      divData.style.cssText = 'font-size:0.8rem;color:var(--texto-suave);';
      divData.textContent = dataFormatada;
      
      const divNote = document.createElement('div');
      divNote.style.cssText = 'font-size:0.8rem;font-style:italic;margin-top:4px;';
      divNote.textContent = item.note;
      
      divInfo.appendChild(divMood);
      divInfo.appendChild(divData);
      divInfo.appendChild(divNote);
      
      const btnDel = document.createElement('button');
      btnDel.className = 'btn-delete-mood';
      btnDel.textContent = '🗑️';
      btnDel.title = 'Apagar registro';
      btnDel.setAttribute('aria-label', 'Apagar registro');
      btnDel.addEventListener('click', () => abrirModalDelete(item.id));
      
      div.appendChild(spanEmoji);
      div.appendChild(divInfo);
      div.appendChild(btnDel);
      
      container.appendChild(div);
    });
    renderizarGraficoHumor(historico);
    
// ═══════════════════════════════════════════════════════════════════
// 📊 FASE 1 — GRÁFICO E ESTATÍSTICAS DO HUMOR (Chart.js)
// ═══════════════════════════════════════════════════════════════════
let meuGraficoHumor = null;
let historicoHumorGlobal = []; // Guarda todos os dados para podermos filtrar
let periodoAtivo = 7; // Padrão: 7 dias

function renderizarGraficoHumor(historico) {
  historicoHumorGlobal = historico || []; // Salva os dados globais
  aplicarFiltroEHumor(periodoAtivo); // Aplica o filtro atual
}

function filtrarHumor(periodo) {
  periodoAtivo = periodo;
  
  // Atualiza a classe dos botões
  document.querySelectorAll('.filtro-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.periodo == String(periodo)) btn.classList.add('active');
  });

  aplicarFiltroEHumor(periodo);
}

function aplicarFiltroEHumor(periodo) {
  const container = document.getElementById('humorChart');
  const statsContainer = document.getElementById('humorStats');
  if (!container) return;

  // 1. Filtrar os dados com base no período escolhido
  let dadosFiltrados = [...historicoHumorGlobal];
  
  if (periodo !== 'all') {
    const limiteData = new Date();
    limiteData.setDate(limiteData.getDate() - Number(periodo));
    dadosFiltrados = dadosFiltrados.filter(item => new Date(item.date) >= limiteData);
  }

  // Inverte para o gráfico ficar do mais antigo para o mais novo
  dadosFiltrados.reverse();

  // 2. Se não houver dados, mostra mensagem
  if (dadosFiltrados.length === 0) {
    container.innerHTML = '<p style="color:var(--texto-suave);font-size:0.88rem;text-align:center;padding:40px 0;">Nenhum registro encontrado neste período.</p>';
    statsContainer.innerHTML = '';
    if (meuGraficoHumor) meuGraficoHumor.destroy();
    return;
  }

  // 3. Calcular Estatísticas
  const mapaHumor = { 'Ótimo': 5, 'Bem': 4, 'Neutro': 3, 'Mal': 2, 'Muito mal': 1 };
  const valores = dadosFiltrados.map(item => mapaHumor[item.mood] || 3);
  
  const soma = valores.reduce((a, b) => a + b, 0);
  const media = (soma / valores.length).toFixed(1);
  
  // Descobrir a tendência (comparando primeira metade com a segunda metade)
  let tendenciaHTML = '<span style="color:var(--texto-suave);">Estável ➡️</span>';
  if (valores.length > 1) {
    const meio = Math.floor(valores.length / 2);
    const mediaInicio = valores.slice(0, meio).reduce((a, b) => a + b, 0) / meio;
    const mediaFim = valores.slice(meio).reduce((a, b) => a + b, 0) / (valores.length - meio);
    
    if (mediaFim > mediaInicio + 0.2) tendenciaHTML = '<span style="color:#22C55E;">Subindo 📈</span>';
    else if (mediaFim < mediaInicio - 0.2) tendenciaHTML = '<span style="color:#EF4444;">Descendo 📉</span>';
  }

  // Renderizar Estatísticas
  statsContainer.innerHTML = `
    <div class="stat-card" style="padding:16px;">
      <div style="font-size:1.5rem;">📊</div>
      <div style="font-family:'Nunito',sans-serif; font-weight:900; font-size:1.4rem; color:var(--texto);">${media}</div>
      <div style="font-size:0.75rem; color:var(--texto-suave); text-transform:uppercase;">Média de Humor</div>
    </div>
    <div class="stat-card" style="padding:16px;">
      <div style="font-size:1.5rem;">📝</div>
      <div style="font-family:'Nunito',sans-serif; font-weight:900; font-size:1.4rem; color:var(--texto);">${dadosFiltrados.length}</div>
      <div style="font-size:0.75rem; color:var(--texto-suave); text-transform:uppercase;">Registros</div>
    </div>
    <div class="stat-card" style="padding:16px;">
      <div style="font-size:1.5rem;">📈</div>
      <div style="font-family:'Nunito',sans-serif; font-weight:900; font-size:1.1rem; margin-top:4px;">${tendenciaHTML}</div>
      <div style="font-size:0.75rem; color:var(--texto-suave); text-transform:uppercase; margin-top:8px;">Tendência</div>
    </div>
  `;

  // 4. Desenhar o Gráfico
  const labels = dadosFiltrados.map(item => {
    const d = new Date(item.date);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  if (!document.getElementById('humorChartCanvas')) {
    container.innerHTML = '<canvas id="humorChartCanvas"></canvas>';
  }

  const isDark = document.body.getAttribute('data-theme') === 'dark';
  const corTexto = isDark ? '#CBD5E1' : '#5A6478';
  const corGrade = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)';
  const corLinha = isDark ? '#FB7185' : '#FF7F6A';
  const corFundoGradiente = isDark ? 'rgba(251, 113, 133, 0.2)' : 'rgba(255, 127, 106, 0.2)';

  if (meuGraficoHumor) meuGraficoHumor.destroy();

  const ctx = document.getElementById('humorChartCanvas').getContext('2d');
  let gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, corFundoGradiente);
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  meuGraficoHumor = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Nível de Humor',
        data: valores,
        borderColor: corLinha,
        backgroundColor: gradient,
        borderWidth: 3,
        pointBackgroundColor: corLinha,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              const emojis = { 5: '😄 Ótimo', 4: '🙂 Bem', 3: '😐 Neutro', 2: '😔 Mal', 1: '😢 Muito mal' };
              return `Humor: ${emojis[context.parsed.y]}`;
            }
          }
        }
      },
      scales: {
        y: {
          min: 0,
          max: 6,
          ticks: {
            color: corTexto,
            stepSize: 1,
            callback: function(value) { return { 1: '😢', 2: '😔', 3: '😐', 4: '🙂', 5: '😄' }[value] || ''; }
          },
          grid: { color: corGrade, drawBorder: false }
        },
        x: {
          ticks: { color: corTexto, maxRotation: 45, minRotation: 45 },
          grid: { display: false }
        }
      }
    }
  });
}
    
  } catch (err) { console.error("Erro ao carregar histórico", err); }
}

// ─── 06. MOTIVAÇÃO ───
function initMotivacao() {
  const elementoTexto = document.getElementById('motivacaoTexto'); 
  if (!elementoTexto) return;
  const frases = [
    "Você não precisa dar conta de tudo hoje. Um passo de cada vez já é progresso.",
    "O descanso também faz parte do processo de aprendizagem.",
    "Respire fundo. A sua saúde mental vale mais do que qualquer nota.",
    "Pequenas pausas durante os estudos aumentam a sua concentração.",
    "Seja gentil consigo mesmo(a). Você está fazendo o seu melhor.",
    "Lembre-se: pedir ajuda não é sinal de fraqueza, é sinal de sabedoria."
  ];
  elementoTexto.textContent = `"${frases[Math.floor(Math.random() * frases.length)]}"`;
}

// ─── 07. RESPIRAÇÃO ───
function initRespiracao() {
  const circle = document.getElementById('breathCircle');
  if (!circle) return;
  let running = false, cycle = 0, timer = null;
  const phases = [
    { label: 'Inspire... 🌬️', duration: 4000, cls: 'inhale' },
    { label: 'Segure... 🤫', duration: 7000, cls: '' },
    { label: 'Expire devagar... 😮‍💨', duration: 8000, cls: 'exhale' }
  ];
  function nextPhase(index) {
    if (!running) return;
    const phase = phases[index % 3];
    circle.className = 'breathing-circle ' + phase.cls;
    const phaseEl = document.getElementById('breathPhase');
    if (phaseEl) phaseEl.textContent = phase.label;
    if (index % 3 === 0 && index > 0) cycle++;
    const countEl = document.getElementById('breathCount');
    if (countEl) countEl.textContent = `Ciclo ${cycle + 1} de 4`;
    if (cycle >= 4) {
      running = false; clearTimeout(timer); cycle = 0;
      circle.className = 'breathing-circle'; circle.textContent = 'Toque para começar';
      if (phaseEl) phaseEl.textContent = '✅ Exercício completo!';
      if (countEl) countEl.textContent = '';
      return;
    }
    timer = setTimeout(() => nextPhase(index + 1), phase.duration);
  }
  circle.addEventListener('click', () => {
    if (running) {
      running = false; clearTimeout(timer); cycle = 0;
      circle.className = 'breathing-circle'; circle.textContent = 'Toque para começar';
      document.getElementById('breathPhase').textContent = 'Exercício interrompido.';
      document.getElementById('breathCount').textContent = '';
      return;
    }
    running = true; cycle = 0; circle.textContent = '●'; nextPhase(0);
  });
}

// ─── 08. POMODORO (Corrigido) ───
function initPomodoro() {
  const display = document.getElementById('pomodoroTime');
  if (!display) return;
  let endTime = null, running = false, interval = null, isBreak = false;

  function updateDisplay() {
    if (!endTime) return;
    const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
    display.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
    if (remaining <= 0 && running) {
      clearInterval(interval); running = false;
      if (!isBreak) {
        apiRequest('/api/data/pomodoro', 'POST', { date: new Date().toISOString() })
          .then(res => {
            showToast(`🍅 Sessão completa! +${res.xpGanho} XP`, 'success');
            const session = safeParse('pulse_session');
            if (session) { session.xp = (session.xp || 0) + res.xpGanho; localStorage.setItem('pulse_session', JSON.stringify(session)); updateAuthUI(); }
          }).catch(()=>{});
        isBreak = true; endTime = Date.now() + (5 * 60 * 1000);
        document.getElementById('pomodoroStatus').textContent = 'Pausa curta ☕';
        document.getElementById('pomodoroStart').textContent = '▶ Iniciar pausa';
      } else {
        showToast('✅ Pausa terminada! De volta ao foco.', 'success');
        isBreak = false; endTime = null; display.textContent = '25:00';
        document.getElementById('pomodoroStatus').textContent = 'Sessão de foco';
        document.getElementById('pomodoroStart').textContent = '▶ Iniciar';
      }
      atualizarEstatisticasGlobais();
    }
  }

  document.getElementById('pomodoroStart')?.addEventListener('click', function() {
    if (running) {
      clearInterval(interval); running = false; this.textContent = '▶ Continuar'; 
      const [m, s] = display.textContent.split(':').map(Number);
      endTime = Date.now() + (m * 60 + s) * 1000; 
    } else {
      running = true;
      if (!endTime) endTime = Date.now() + (isBreak ? 5 : 25) * 60 * 1000;
      interval = setInterval(updateDisplay, 1000); 
      this.textContent = '⏸ Pausar'; 
    }
  });

  document.getElementById('pomodoroReset')?.addEventListener('click', () => {
    clearInterval(interval); running = false; isBreak = false; endTime = null;
    display.textContent = '25:00';
    document.getElementById('pomodoroStatus').textContent = 'Sessão de foco';
    document.getElementById('pomodoroStart').textContent = '▶ Iniciar';
  });
}

// ─── 09. GRATIDÃO ───
function initGratidao() {
  document.getElementById('saveGratidao')?.addEventListener('click', async () => {
    const g1 = document.getElementById('gratidao1')?.value;
    const g2 = document.getElementById('gratidao2')?.value;
    const g3 = document.getElementById('gratidao3')?.value;
    if (!g1 && !g2 && !g3) return showToast('⚠️ Escreva pelo menos uma gratidão!', 'warning');
    try {
      const res = await apiRequest('/api/data/gratitude', 'POST', { g1, g2, g3, date: new Date().toISOString() });
      showToast(`💛 Gratidões salvas! +${res.xpGanho} XP`, 'success');
      const session = safeParse('pulse_session');
      if (session) { session.xp = (session.xp || 0) + res.xpGanho; localStorage.setItem('pulse_session', JSON.stringify(session)); updateAuthUI(); }
      ['gratidao1', 'gratidao2', 'gratidao3'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    } catch (err) { console.error(err); }
  });
}

// ─── 10. FÓRUM ───
window.likePost = function(btn) {
  const span = btn.querySelector('span');
  if (span) { span.textContent = parseInt(span.textContent) + 1; btn.style.borderColor = 'var(--coral)'; btn.style.color = 'var(--coral)'; btn.disabled = true; showToast('👍 Curtido!', 'info'); }
};

function initForum() {
  const modal = document.getElementById('newPostModal');
  if (modal) {
    document.getElementById('openNewPost')?.addEventListener('click', () => modal.classList.add('open'));
    document.getElementById('closeModal')?.addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('cancelPost')?.addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('submitPost')?.addEventListener('click', () => {
      const title = document.getElementById('postTitle')?.value;
      if (!title) return showToast('Adicione um título!', 'warning');
      showToast('✅ Pergunta enviada!', 'success');
      modal.classList.remove('open');
      document.getElementById('postTitle').value = ''; document.getElementById('postBody').value = '';
    });
  }
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.filter;
      document.querySelectorAll('.forum-post').forEach(post => {
        post.style.display = (f === 'all' || post.dataset.category === f) ? '' : 'none';
      });
    });
  });
}

// ─── 11. NUTRIÇÃO ───
window.calcIMC = function() {
  const peso = parseFloat(document.getElementById('imcPeso').value);
  const alturaCm = parseFloat(document.getElementById('imcAltura').value);
  const out = document.getElementById('imcResult');
  if (!peso || !alturaCm) return showToast('⚠️ Preencha peso e altura!', 'warning');
  const altura = alturaCm / 100;
  const imc = peso / (altura * altura);
  let cls, cor;
  if (imc < 18.5) { cls = 'Abaixo do peso'; cor = '#FEF3C7'; }
  else if (imc < 25) { cls = 'Peso saudável ✅'; cor = '#D1FAE5'; }
  else if (imc < 30) { cls = 'Sobrepeso'; cor = '#FEF3C7'; }
  else { cls = 'Obesidade'; cor = '#FEE2E2'; }
  out.style.display = 'block'; out.style.background = cor;
  out.innerHTML = `
    <strong>Seu IMC:</strong>
    <div style="font-family:'Nunito',sans-serif;font-weight:900;font-size:1.8rem;color:var(--menta-vibrante);margin:6px 0;">${imc.toFixed(1)} kg/m²</div>
    <div style="font-weight:700;font-size:0.95rem;">${cls}</div>
    <p style="font-size:0.75rem;color:var(--texto-suave);margin-top:8px;">O IMC é uma estimativa populacional e não um diagnóstico. Consulte um nutricionista.</p>
  `;
};

// ─── 12. EXERCÍCIOS ───
function initExercicios() {
  const container = document.getElementById('tipoExercicio');
  if (!container) return;
  let selectedType = null;
  container.querySelectorAll('.emocao-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.emocao-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedType = btn.dataset.tipo;
    });
  });
  document.getElementById('saveExercicio')?.addEventListener('click', async () => {
    const duracao = parseInt(document.getElementById('exDuracao').value);
    if (!selectedType || !duracao) return showToast('⚠️ Selecione o tipo e a duração!', 'warning');
    const intensidade = document.getElementById('exIntensidade').value;
    const nota = document.getElementById('exNota').value;
    try {
      const res = await apiRequest('/api/data/exercise', 'POST', { tipo: selectedType, duracao, intensidade, nota, date: new Date().toISOString() });
      showToast(`💪 Treino salvo! +${res.xpGanho} XP`, 'success');
      const session = safeParse('pulse_session');
      if (session) { session.xp = (session.xp || 0) + res.xpGanho; localStorage.setItem('pulse_session', JSON.stringify(session)); updateAuthUI(); }
      document.getElementById('exDuracao').value = ''; document.getElementById('exNota').value = '';
      container.querySelectorAll('.emocao-btn').forEach(b => b.classList.remove('selected'));
      selectedType = null; atualizarEstatisticasGlobais();
    } catch (err) { console.error(err); }
  });
}

// ─── 13. CALENDÁRIO ───
let dataCalendario = new Date(); let diaSelecionado = null;
let lembretes = safeParse('pulse_lembretes') || {};

function getCorCategoria(cat) {
  const cores = { prova: '#FF7F6A', compromisso: '#5BC0BE', estudo: '#7EC9A8', pessoal: '#C8BEF0', outro: '#94A3B8' };
  return cores[cat] || cores.outro;
}
function renderizarCalendario() {
  const grid = document.getElementById('calGrid');
  const titulo = document.getElementById('calTitulo');
  if (!grid) return;
  grid.innerHTML = '';
  const ano = dataCalendario.getFullYear(); const mes = dataCalendario.getMonth();
  const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  titulo.textContent = `${meses[mes]} de ${ano}`;
  const primeiroDia = new Date(ano, mes, 1).getDay(); const diasNoMes = new Date(ano, mes + 1, 0).getDate(); const hoje = new Date();
  for (let i = 0; i < primeiroDia; i++) {
    const divVazia = document.createElement('div'); divVazia.className = 'cal-dia cal-dia-vazio'; grid.appendChild(divVazia);
  }
  for (let dia = 1; dia <= diasNoMes; dia++) {
    const divDia = document.createElement('div'); divDia.className = 'cal-dia'; divDia.textContent = dia;
    divDia.addEventListener('click', () => abrirPainel(dia));
    if (dia === hoje.getDate() && mes === hoje.getMonth() && ano === hoje.getFullYear()) divDia.classList.add('cal-hoje');
    const dataStr = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    if (lembretes[dataStr] && lembretes[dataStr].length > 0) {
      const dotsContainer = document.createElement('div'); dotsContainer.className = 'cal-dots';
      const dot = document.createElement('div'); dot.className = 'cal-mini-dot'; dot.style.backgroundColor = getCorCategoria(lembretes[dataStr][0].categoria);
      dotsContainer.appendChild(dot); divDia.appendChild(dotsContainer);
    }
    grid.appendChild(divDia);
  }
}
function mudarMes(delta) {
  dataCalendario = new Date(dataCalendario.getFullYear(), dataCalendario.getMonth() + delta, 1);
  const painelDia = document.getElementById('calPainel'); if (painelDia) painelDia.style.display = 'none';
  diaSelecionado = null; renderizarCalendario();
}
function abrirPainel(dia) {
  diaSelecionado = dia; const painel = document.getElementById('calPainel'); const tituloDia = document.getElementById('calDiaSelecionado'); const lista = document.getElementById('calLembretesLista');
  painel.style.display = 'block';
  const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  tituloDia.textContent = `📌 ${dia} de ${meses[dataCalendario.getMonth()]}`; lista.innerHTML = '';
  const dataStr = `${dataCalendario.getFullYear()}-${String(dataCalendario.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  if (lembretes[dataStr] && lembretes[dataStr].length > 0) {
    lembretes[dataStr].forEach(lembrete => {
      const item = document.createElement('div'); item.className = 'lembrete-item'; item.style.borderLeft = `4px solid ${getCorCategoria(lembrete.categoria)}`;
      const contentDiv = document.createElement('div'); contentDiv.style.flex = '1';
      const titulo = document.createElement('div'); titulo.style.fontWeight = '700'; titulo.style.fontSize = '0.9rem'; titulo.style.color = 'var(--texto)'; titulo.textContent = lembrete.titulo;
      const hora = document.createElement('div'); hora.style.fontSize = '0.8rem'; hora.style.color = 'var(--texto-suave)'; hora.textContent = lembrete.hora ? '🕐 ' + lembrete.hora : 'Sem hora definida';
      contentDiv.appendChild(titulo); contentDiv.appendChild(hora);
      const btnDel = document.createElement('button'); btnDel.className = 'lembrete-del'; btnDel.textContent = '🗑️'; btnDel.setAttribute('aria-label', 'Excluir lembrete');
      btnDel.addEventListener('click', () => excluirLembrete(dataStr, lembrete.id));
      item.appendChild(contentDiv); item.appendChild(btnDel); lista.appendChild(item);
    });
  } else { lista.innerHTML = '<p style="font-size:0.85rem;color:var(--texto-suave);margin-bottom:12px;">Nenhum lembrete para este dia.</p>'; }
}
function fecharPainel() { document.getElementById('calPainel').style.display = 'none'; diaSelecionado = null; }
function excluirLembrete(dataStr, id) {
  lembretes[dataStr] = lembretes[dataStr].filter(l => l.id !== id);
  if (lembretes[dataStr].length === 0) delete lembretes[dataStr];
  localStorage.setItem('pulse_lembretes', JSON.stringify(lembretes));
  showToast('🗑️ Lembrete removido', 'info');
  if (diaSelecionado) abrirPainel(diaSelecionado); renderizarCalendario();
}
function initCalendario() {
  const grid = document.getElementById('calGrid'); if (!grid) return; renderizarCalendario();
  document.getElementById('addLembrete')?.addEventListener('click', () => {
    const titulo = document.getElementById('lembreteTitulo').value.trim(); const hora = document.getElementById('lembreteHora').value; const categoria = document.getElementById('lembreteCategoria').value;
    if (!titulo) return showToast('⚠️ Digite um título para o lembrete!', 'warning');
    const dataStr = `${dataCalendario.getFullYear()}-${String(dataCalendario.getMonth() + 1).padStart(2, '0')}-${String(diaSelecionado).padStart(2, '0')}`;
    if (!lembretes[dataStr]) lembretes[dataStr] = [];
    lembretes[dataStr].push({ id: Date.now(), titulo, hora, categoria });
    localStorage.setItem('pulse_lembretes', JSON.stringify(lembretes));
    document.getElementById('lembreteTitulo').value = ''; document.getElementById('lembreteHora').value = '';
    showToast('✅ Lembrete salvo!', 'success');
    abrirPainel(diaSelecionado); renderizarCalendario();
  });
}

// ─── 14. ESTATÍSTICAS ───
async function atualizarEstatisticasGlobais() {
  try {
    const moods = safeParse('pulse_mood_history') || [];
    const water = safeParse('pulse_water_history') || [];
    const pomodoros = parseInt(localStorage.getItem('pulse_pomodoro_count')) || 0;
    const dropMood = document.getElementById('dropdownMoodCount'); const dropWater = document.getElementById('dropdownWaterCount'); const dropPomo = document.getElementById('dropdownPomodoroCount');
    if (dropMood) dropMood.textContent = moods.length; if (dropWater) dropWater.textContent = water.length; if (dropPomo) dropPomo.textContent = pomodoros;
    
    const exTotalEl = document.getElementById('exTotal');
    if (exTotalEl) {
      const treinos = safeParse('pulse_exercicios') || [];
      let totalMinutos = 0; let treinosEstaSemana = 0; const hoje = new Date();
      treinos.forEach(t => {
        totalMinutos += Number(t.duracao || 0);
        if (t.data) { const dataTreino = new Date(t.data); const diferencaDias = (hoje - dataTreino) / (1000 * 60 * 60 * 24); if (diferencaDias <= 7) treinosEstaSemana++; }
      });
      if (document.getElementById('exTotal')) document.getElementById('exTotal').textContent = treinos.length;
      if (document.getElementById('exMinutos')) document.getElementById('exMinutos').textContent = totalMinutos;
      if (document.getElementById('exSemana')) document.getElementById('exSemana').textContent = treinosEstaSemana;
      if (document.getElementById('exStreak')) document.getElementById('exStreak').textContent = treinos.length > 0 ? '1' : '0'; 
      const historicoContainer = document.getElementById('exHistorico');
      if (historicoContainer) {
        if (treinos.length === 0) {
          historicoContainer.innerHTML = '<p style="color:var(--texto-suave);font-size:0.88rem;">Nenhum treino registrado ainda. Comece agora! 💪</p>';
        } else {
          historicoContainer.innerHTML = ''; const ultimosTreinos = treinos.slice(-5).reverse();
          ultimosTreinos.forEach(treino => {
            const card = document.createElement('div'); card.style.cssText = 'background:var(--branco);border:1px solid var(--borda);border-radius:12px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;';
            const info = document.createElement('div'); const titulo = document.createElement('strong'); titulo.textContent = `${treino.tipo || 'Exercício'} - ${treino.duracao} min`;
            const subtitulo = document.createElement('p'); subtitulo.style.cssText = 'font-size:0.8rem;color:var(--texto-suave);margin:4px 0 0 0;'; subtitulo.textContent = treino.nota || 'Sem observações';
            info.appendChild(titulo); info.appendChild(subtitulo);
            const intensidade = document.createElement('span'); intensidade.textContent = treino.intensidade || 'Leve'; intensidade.style.cssText = 'font-size:0.75rem;background:var(--menta-claro);padding:4px 8px;border-radius:8px;';
            card.appendChild(info); card.appendChild(intensidade); historicoContainer.appendChild(card);
          });
        }
      }
    }
  } catch (err) { console.error("Erro nas estatísticas:", err); }
}

// ─── 15. MODAL DE EXCLUSÃO ───
let idParaDeletar = null;
function abrirModalDelete(id) {
  idParaDeletar = id;
  const modal = document.getElementById('deleteModal');
  if (modal) modal.classList.add('open');
}
function fecharModalDelete() {
  idParaDeletar = null;
  const modal = document.getElementById('deleteModal');
  if (modal) modal.classList.remove('open');
}
async function confirmarDelete() {
  if (!idParaDeletar) return;
  const btnConfirmar = document.getElementById('btnConfirmarDelete');
  if (btnConfirmar) { btnConfirmar.textContent = 'Apagando...'; btnConfirmar.disabled = true; }
  try {
    await apiRequest(`/api/data/mood/${idParaDeletar}`, 'DELETE');
    showToast('🗑️ Registro apagado com sucesso!', 'success');
    fecharModalDelete();
    carregarHistoricoHumor(); 
  } catch (err) { console.error("Erro ao deletar:", err); } 
  finally { if (btnConfirmar) { btnConfirmar.textContent = 'Sim, apagar'; btnConfirmar.disabled = false; } }
}

// ─── 16. INICIALIZADOR ───
document.addEventListener('DOMContentLoaded', function () {
  protegerRotas();
  initTheme();
  updateAuthUI();
  alternarHome();
  atualizarEstatisticasGlobais();

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('acesso') === 'negado') {
    setTimeout(() => { openAuthModal('login'); showToast('🔒 Faça login para acessar esta área!', 'warning'); window.history.replaceState({}, document.title, window.location.pathname); }, 100);
  }

  initHumor(); initMotivacao(); initRespiracao(); initPomodoro(); initGratidao(); initForum(); initExercicios(); initCalendario(); initEmocoes();

  document.querySelectorAll('.dropdown').forEach(dropdown => {
    const link = dropdown.querySelector('.nav-link'); const menu = dropdown.querySelector('.dropdown-menu');
    if (!link || !menu) return;
    link.addEventListener('click', function (e) {
      e.preventDefault(); const isOpen = menu.classList.contains('show'); closeAllDropdowns(isOpen ? null : menu);
      menu.classList.toggle('show', !isOpen); link.setAttribute('aria-expanded', !isOpen);
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.dropdown')) closeAllDropdowns();
    if (!e.target.closest('#themeSelector')) closeThemeMenu();
    const menu = document.getElementById('userMenu');
    if (menu && !menu.contains(e.target)) document.getElementById('userDropdown')?.classList.remove('open');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeAuthModal(); fecharModalDelete();
      document.getElementById('newPostModal')?.classList.remove('open');
      closeThemeMenu(); closeAllDropdowns();
    }
  });
});

// ═══════════════════════════════════════════════════════════════════
// 💭 MÓDULO: EMOÇÕES NEGATIVAS
// ═══════════════════════════════════════════════════════════════════
function initEmocoes() {
  const grid = document.getElementById('emocoesGrid');
  if (!grid) return; // Se não estiver na página de emoções, para aqui.

  let emocaoSelecionada = null;
  const botoes = grid.querySelectorAll('.emocao-btn');

  // 1. Lógica para selecionar a emoção
  botoes.forEach(btn => {
    btn.addEventListener('click', () => {
      botoes.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      emocaoSelecionada = btn.dataset.emocao;
      
      // Mostra a seção de preferências
      document.getElementById('prefsSection').style.display = 'block';
      
      // Rola a tela suavemente para as preferências
      document.getElementById('prefsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 2. Lógica para gerar sugestões
  document.getElementById('gerarSugestoes')?.addEventListener('click', () => {
    if (!emocaoSelecionada) {
      return showToast('⚠️ Selecione uma emoção primeiro!', 'warning');
    }

    // Coleta as preferências marcadas
    const checkboxes = document.querySelectorAll('#prefsGrid input[type="checkbox"]:checked');
    const preferencias = Array.from(checkboxes).map(cb => cb.value);

    // Dicionário de sugestões baseadas em evidências
    const sugestoes = {
      estresse: [
        "🧘 Faça 5 minutos de respiração 4-7-8 para acalmar o sistema nervoso.",
        "🚶 Dê uma caminhada curta de 10 minutos ao ar livre para reduzir o cortisol.",
        "📝 Divida as tarefas grandes em pequenas etapas para diminuir a sobrecarga."
      ],
      ansiedade: [
        "🌬️ Use a técnica de respiração quadrada (inspire 4s, segure 4s, expire 4s, segure 4s).",
        "🎵 Ouça uma playlist calma ou sons da natureza.",
        "🧠 Questione seus pensamentos catastróficos: 'Isso é um fato ou um medo?'"
      ],
      tristeza: [
        "☀️ Tome um pouco de sol e caminhe para aumentar a serotonina.",
        "💬 Converse com um amigo próximo ou alguém de confiança.",
        "🎬 Assista a algo que te faça rir (a risada libera endorfina)."
      ],
      raiva: [
        "🏃 Faça um exercício físico intenso para canalizar a energia.",
        "🧊 Lave o rosto com água fria para ativar o reflexo de imersão e acalmar.",
        "✍️ Escreva o que está sentindo em um papel (depois jogue fora)."
      ],
      desmotivacao: [
        "🎯 Estabeleça uma micro-meta para hoje (ex: estudar 10 minutos).",
        "🎁 Se dê uma pequena recompensa após concluir uma tarefa.",
        "📖 Lembre-se do porquê você começou esse curso/projeto."
      ],
      solidao: [
        "📞 Ligue para um familiar ou amigo (mesmo que seja só para dizer oi).",
        "🐶 Se tiver um pet, passe um tempo com ele. Se não, assista vídeos de animais.",
        "🌳 Vá a um espaço público (café, parque) para estar perto de pessoas."
      ]
    };

    // Filtra as sugestões e personaliza com base nas preferências
    const sugestoesBase = sugestoes[emocaoSelecionada] || [];
    let listaHTML = '';

    sugestoesBase.forEach(sugestao => {
      // Se o usuário marcou "musica" e a sugestão for sobre música, destaca.
      let destaque = '';
      if (preferencias.includes('musica') && sugestao.includes('música')) destaque = ' (Você gosta disso!)';
      if (preferencias.includes('caminhada') && sugestao.includes('caminhada')) destaque = ' (Você gosta disso!)';
      if (preferencias.includes('social') && sugestao.includes('conversar')) destaque = ' (Você gosta disso!)';
      if (preferencias.includes('exercicio') && sugestao.includes('exercício')) destaque = ' (Você gosta disso!)';
      
      listaHTML += `<div class="sugestao-item" style="padding:12px 0;border-bottom:1px solid var(--borda);"><span style="font-size:1.2rem;margin-right:8px;">✨</span> <span style="font-size:0.9rem;">${sugestao} <strong style="color:var(--coral);">${destaque}</strong></span></div>`;
    });

    // Mostra a seção de sugestões
    const secaoSugestoes = document.getElementById('sugestoesSection');
    secaoSugestoes.style.display = 'block';
    document.getElementById('sugestoesLista').innerHTML = listaHTML;
    
    // Rola a tela suavemente para as sugestões
    secaoSugestoes.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Salva no histórico
    salvarHistoricoEmocoes(emocaoSelecionada);
  });
}

// Função auxiliar para salvar o histórico local
function salvarHistoricoEmocoes(emocao) {
  const historico = safeParse('pulse_emocoes_history') || [];
  const hoje = new Date().toLocaleDateString('pt-BR');
  
  // Adiciona no início da lista
  historico.unshift({ emocao, data: hoje });
  
  // Mantém apenas os últimos 10 registros
  if (historico.length > 10) historico.pop();
  
  localStorage.setItem('pulse_emocoes_history', JSON.stringify(historico));
  renderizarHistoricoEmocoes();
}

function renderizarHistoricoEmocoes() {
  const container = document.getElementById('emocoesHistorico');
  if (!container) return;

  const historico = safeParse('pulse_emocoes_history') || [];
  
  if (historico.length === 0) {
    container.innerHTML = '<p style="color:var(--texto-suave);font-size:0.88rem;">Nenhum registro ainda. Escolha uma emoção acima para começar.</p>';
    return;
  }

  const mapaEmojis = { estresse: '😫', ansiedade: '😰', tristeza: '😢', raiva: '😠', desmotivacao: '😞', solidao: '😔' };

  container.innerHTML = historico.map(item => `
    <div style="display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--borda);">
      <span style="font-size:1.4rem;">${mapaEmojis[item.emocao] || '📝'}</span>
      <div style="flex:1;">
        <strong style="font-size:0.9rem; text-transform:capitalize;">${item.emocao}</strong>
        <div style="font-size:0.78rem; color:var(--texto-suave);">${item.data}</div>
      </div>
    </div>
  `).join('');
}