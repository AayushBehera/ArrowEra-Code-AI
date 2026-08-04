const API = '/api/generate';

const state = {
  history: [],
  maxTokens: 512,
  temperature: 0.3,
  model: 'gpt2',
  thinking: false,
};

// ── DOM refs ──
const chatArea = document.getElementById('chat-area');
const welcome = document.getElementById('welcome');
const promptInput = document.getElementById('prompt-input');
const sendBtn = document.getElementById('send-btn');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const tokenVal = document.getElementById('token-val');
const tokenRange = document.getElementById('token-range');
const modelSelect = document.getElementById('model-select');
const workflowPanel = document.getElementById('workflow-panel');

// ── Init ──
checkHealth();
setInterval(checkHealth, 15000);

tokenRange.addEventListener('input', () => {
  state.maxTokens = +tokenRange.value;
  tokenVal.textContent = state.maxTokens;
});

modelSelect.addEventListener('change', () => { state.model = modelSelect.value; });

promptInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

promptInput.addEventListener('input', () => {
  promptInput.style.height = 'auto';
  promptInput.style.height = Math.min(promptInput.scrollHeight, 160) + 'px';
});

// ── Health check ──
async function checkHealth() {
  try {
    const r = await fetch('/health');
    const d = await r.json();
    if (d.status === 'ready') {
      statusDot.className = 'status-dot ready';
      statusText.textContent = `Ready · ${d.model || 'model'}`;
    } else {
      statusDot.className = 'status-dot loading';
      statusText.textContent = 'Loading model…';
    }
  } catch {
    statusDot.className = 'status-dot';
    statusText.textContent = 'Offline';
  }
}

// ── Send ──
async function sendMessage(text) {
  const prompt = (text || promptInput.value).trim();
  if (!prompt || state.thinking) return;

  hideWelcome();
  appendMessage('user', prompt);
  promptInput.value = '';
  promptInput.style.height = 'auto';

  state.history.push({ role: 'user', content: prompt });
  updateWorkflow('thinking');

  const thinkingId = appendThinking();
  state.thinking = true;
  sendBtn.disabled = true;

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        max_tokens: state.maxTokens,
        temperature: state.temperature,
        use_reasoning: true,
      }),
    });

    removeThinking(thinkingId);

    if (!res.ok) throw new Error(`Server error ${res.status}`);
    const data = await res.json();
    const reply = data.text || '(no response)';

    appendMessage('ai', reply);
    state.history.push({ role: 'assistant', content: reply });
    updateWorkflow('done');
    saveHistory();
  } catch (err) {
    removeThinking(thinkingId);
    appendMessage('ai', `⚠️ Error: ${err.message}`);
    updateWorkflow('idle');
  } finally {
    state.thinking = false;
    sendBtn.disabled = false;
    promptInput.focus();
  }
}

// ── Render ──
function hideWelcome() {
  if (welcome) welcome.style.display = 'none';
}

function appendMessage(role, text) {
  const row = document.createElement('div');
  row.className = `message-row ${role}`;

  const avatar = document.createElement('div');
  avatar.className = `avatar ${role}`;
  avatar.textContent = role === 'user' ? '👤' : '🤖';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = renderMarkdown(text);

  // Add copy buttons to code blocks
  bubble.querySelectorAll('pre').forEach(pre => {
    const lang = pre.dataset.lang || 'code';
    const header = document.createElement('div');
    header.className = 'code-header';
    header.innerHTML = `<span>${lang}</span><button class="copy-btn" onclick="copyCode(this)">Copy</button>`;
    pre.parentNode.insertBefore(header, pre);
  });

  row.appendChild(avatar);
  row.appendChild(bubble);
  chatArea.appendChild(row);
  chatArea.scrollTop = chatArea.scrollHeight;
}

function appendThinking() {
  const id = 'think-' + Date.now();
  const row = document.createElement('div');
  row.className = 'message-row ai';
  row.id = id;
  row.innerHTML = `
    <div class="avatar ai">🤖</div>
    <div class="bubble">
      <div class="thinking">
        <div class="dots"><span></span><span></span><span></span></div>
        Reasoning…
      </div>
    </div>`;
  chatArea.appendChild(row);
  chatArea.scrollTop = chatArea.scrollHeight;
  return id;
}

function removeThinking(id) {
  document.getElementById(id)?.remove();
}

// ── Markdown renderer (minimal) ──
function renderMarkdown(text) {
  // Code blocks
  text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const l = lang || 'text';
    return `<pre data-lang="${l}"><code class="lang-${l}">${escHtml(code.trim())}</code></pre>`;
  });
  // Inline code
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  // Headers
  text = text.replace(/^### (.+)$/gm, '<h4 style="margin:10px 0 4px;font-size:14px">$1</h4>');
  text = text.replace(/^## (.+)$/gm, '<h3 style="margin:12px 0 6px;font-size:15px">$1</h3>');
  text = text.replace(/^# (.+)$/gm, '<h2 style="margin:14px 0 8px;font-size:17px">$1</h2>');
  // Lists
  text = text.replace(/^[-*] (.+)$/gm, '<li style="margin-left:16px">$1</li>');
  // Paragraphs
  text = text.split('\n\n').map(p => p.startsWith('<') ? p : `<p>${p}</p>`).join('');
  return text;
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function copyCode(btn) {
  const code = btn.closest('.code-header').nextElementSibling?.querySelector('code')?.innerText || '';
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy', 1500);
  });
}

// ── Workflow panel ──
const wfNodes = [
  { icon: '🧠', name: 'Reasoning Engine', desc: 'Chain-of-thought prompt enhancement', id: 'reasoning' },
  { icon: '🤖', name: 'LLM Inference', desc: 'Local model generation', id: 'llm' },
  { icon: '📂', name: 'File Tool', desc: 'Read/write workspace files', id: 'file' },
  { icon: '🖥️', name: 'Terminal', desc: 'Execute shell commands', id: 'terminal' },
  { icon: '🔍', name: 'Search', desc: 'Semantic code search', id: 'search' },
  { icon: '💾', name: 'Memory', desc: 'Short & long-term context', id: 'memory' },
];

function renderWorkflow() {
  const body = document.getElementById('wf-body');
  body.innerHTML = wfNodes.map((n, i) => `
    <div class="wf-node" id="wf-${n.id}">
      <div class="wf-node-header">
        <span class="wf-node-icon">${n.icon}</span>
        <span class="wf-node-name">${n.name}</span>
        <span class="wf-node-status">idle</span>
      </div>
      <div class="wf-node-desc">${n.desc}</div>
    </div>
    ${i < wfNodes.length - 1 ? '<div class="wf-connector">↓</div>' : ''}
  `).join('');
}

function updateWorkflow(phase) {
  wfNodes.forEach(n => {
    const el = document.getElementById(`wf-${n.id}`);
    if (!el) return;
    el.className = 'wf-node';
    el.querySelector('.wf-node-status').textContent = 'idle';
  });

  if (phase === 'thinking') {
    ['reasoning', 'llm'].forEach(id => {
      const el = document.getElementById(`wf-${id}`);
      if (el) { el.className = 'wf-node running'; el.querySelector('.wf-node-status').textContent = 'running'; }
    });
  } else if (phase === 'done') {
    wfNodes.forEach(n => {
      const el = document.getElementById(`wf-${n.id}`);
      if (el) { el.className = 'wf-node done'; el.querySelector('.wf-node-status').textContent = 'done'; }
    });
    setTimeout(() => updateWorkflow('idle'), 3000);
  }
}

function toggleWorkflow() {
  workflowPanel.classList.toggle('open');
}

// ── Sidebar toggle ──
document.getElementById('toggle-sidebar').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});

// ── New chat ──
function newChat() {
  state.history = [];
  chatArea.innerHTML = '';
  if (welcome) { welcome.style.display = 'flex'; chatArea.appendChild(welcome); }
  updateWorkflow('idle');
}

// ── History ──
function saveHistory() {
  try {
    const sessions = JSON.parse(localStorage.getItem('chat_sessions') || '[]');
    const first = state.history.find(m => m.role === 'user')?.content || 'Chat';
    sessions.unshift({ title: first.slice(0, 40), ts: Date.now(), messages: state.history });
    localStorage.setItem('chat_sessions', JSON.stringify(sessions.slice(0, 20)));
    renderHistory();
  } catch {}
}

function renderHistory() {
  const list = document.getElementById('history-list');
  if (!list) return;
  const sessions = JSON.parse(localStorage.getItem('chat_sessions') || '[]');
  list.innerHTML = sessions.slice(0, 8).map((s, i) =>
    `<div class="history-item" onclick="loadSession(${i})" title="${s.title}">💬 ${s.title}</div>`
  ).join('');
}

function loadSession(i) {
  const sessions = JSON.parse(localStorage.getItem('chat_sessions') || '[]');
  const s = sessions[i];
  if (!s) return;
  state.history = s.messages;
  chatArea.innerHTML = '';
  if (welcome) welcome.style.display = 'none';
  s.messages.forEach(m => appendMessage(m.role === 'user' ? 'user' : 'ai', m.content));
}

// ── Suggestions ──
function suggest(text) { sendMessage(text); }

// ── Boot ──
renderWorkflow();
renderHistory();
