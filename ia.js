// ═══════════════════════════════════════════════════════════
// heart.ia — Integração com o Backend (Node.js)
// ═══════════════════════════════════════════════════════════


// Escapa HTML para que nada digitado (ou devolvido pela IA) vire código na página
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Formatação simples e segura para as respostas da IA: **negrito** e quebras de linha
function formatarResposta(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function appendMsg(text, who = 'user') {
  const chat = document.getElementById('iaChat');
  if (!chat) return;
  const div = document.createElement('div');
  div.className = `ia-msg ia-${who}`;
  const bubble = document.createElement('div');
  bubble.className = 'ia-bubble';
  if (who === 'bot') bubble.innerHTML = formatarResposta(text);
  else bubble.textContent = text;
  div.appendChild(bubble);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function showTyping() {
  const chat = document.getElementById('iaChat');
  if (!chat || document.getElementById('iaTyping')) return;
  const div = document.createElement('div');
  div.className = 'ia-msg ia-bot ia-typing';
  div.id = 'iaTyping';
  div.innerHTML = `<div class="ia-bubble"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function removeTyping() {
  document.getElementById('iaTyping')?.remove();
}

let iaOcupada = false; // evita enviar duas mensagens ao mesmo tempo

function setIAOcupada(ocupada) {
  iaOcupada = ocupada;
  const input = document.getElementById('iaInput');
  const botao = document.querySelector('.ia-send');
  if (input) input.disabled = ocupada;
  if (botao) botao.disabled = ocupada;
  if (!ocupada && input) input.focus();
}

async function sendIAMessage() {
  if (iaOcupada) return;

  const input = document.getElementById('iaInput');
  if (!input) return;
  const msg = input.value.trim();
  if (!msg) return;

  // Mostra a mensagem do usuário na tela
  appendMsg(msg, 'user');
  input.value = '';
  showTyping();
  setIAOcupada(true);

  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg })
    });

    // O servidor pode devolver algo que não é JSON (ex.: página de erro)
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || 'Erro na resposta do servidor');
    }

    removeTyping();
    appendMsg(data.reply, 'bot');

  } catch (err) {
    removeTyping();
    console.error('Erro heart.ia:', err);

    // "Failed to fetch" = o navegador nem chegou no servidor
    const semConexao = err instanceof TypeError;
    appendMsg(
      semConexao
        ? 'Não consegui me conectar ao servidor. O backend está rodando? 💚'
        : `${err.message} 💚`,
      'bot'
    );
  } finally {
    setIAOcupada(false);
  }
}

function quickAsk(text) {
  const input = document.getElementById('iaInput');
  if (!input) return;
  input.value = text;
  sendIAMessage();
}

// Bloqueia o recarregamento da página ao enviar o formulário
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('iaForm');
  if (form) {
    form.addEventListener('submit', function(e) {
      e.preventDefault(); // <--- É isso que impede o recarregamento
      sendIAMessage();
    });
  }
});