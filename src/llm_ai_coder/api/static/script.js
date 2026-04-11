document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chatHistory = document.getElementById('chat-history');
    const promptInput = document.getElementById('prompt-input');
    const sendBtn = document.getElementById('send-btn');
    const clearBtn = document.getElementById('clear-btn');
    const statusIndicator = document.getElementById('status-indicator');

    // Settings
    const useReasoningCb = document.getElementById('use-reasoning');
    const tempInput = document.getElementById('temperature');
    const tempVal = document.getElementById('temp-val');
    const tokensInput = document.getElementById('max-tokens');
    const tokensVal = document.getElementById('tokens-val');

    // Configure Marked.js for markdown
    marked.setOptions({
        highlight: function (code, lang) {
            if (lang && hljs.getLanguage(lang)) {
                return hljs.highlight(code, { language: lang }).value;
            }
            return hljs.highlightAuto(code).value;
        },
        breaks: true
    });

    // Event Listeners for settings
    tempInput.addEventListener('input', (e) => tempVal.textContent = e.target.value);
    tokensInput.addEventListener('input', (e) => tokensVal.textContent = e.target.value);

    // Auto-resize textarea
    promptInput.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        sendBtn.disabled = this.value.trim() === '';
    });

    // Handle Enter key (Shift+Enter for new line)
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!sendBtn.disabled) sendPrompt();
        }
    });

    sendBtn.addEventListener('click', sendPrompt);
    clearBtn.addEventListener('click', () => {
        chatHistory.innerHTML = '';
        document.querySelector('.header-placeholder').classList.remove('hidden');
    });

    // Initial Health Check
    checkServerHealth();
    setInterval(checkServerHealth, 10000);

    async function checkServerHealth() {
        try {
            const res = await fetch('/health');
            const data = await res.json();

            if (data.status === 'ready') {
                updateStatus('ready', `Model: ${data.model}`);
                promptInput.disabled = false;
            } else {
                updateStatus('loading', 'Model Loading...');
            }
        } catch (err) {
            updateStatus('error', 'Server offline');
            promptInput.disabled = true;
        }
    }

    function updateStatus(state, text) {
        statusIndicator.className = `status ${state}`;
        statusIndicator.querySelector('.text').textContent = text;
    }

    async function sendPrompt() {
        const prompt = promptInput.value.trim();
        if (!prompt) return;

        // Reset UI
        document.querySelector('.header-placeholder').classList.add('hidden');
        promptInput.value = '';
        promptInput.style.height = 'auto';
        sendBtn.disabled = true;

        // Add User Message
        addMessage(prompt, 'user');

        // Add Loading Indicator
        const loadingId = addLoadingIndicator();
        chatHistory.scrollTop = chatHistory.scrollHeight;

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: prompt,
                    max_tokens: parseInt(tokensInput.value),
                    temperature: parseFloat(tempInput.value),
                    use_reasoning: useReasoningCb.checked
                })
            });

            const data = await response.json();
            removeMessage(loadingId);

            if (response.ok) {
                // Parse markdown and add AI message
                const parsedHtml = marked.parse(data.text);
                addMessage(parsedHtml, 'ai', true);
            } else {
                addMessage(`❌ Error: ${data.detail}`, 'ai');
            }
        } catch (error) {
            removeMessage(loadingId);
            addMessage(`❌ Connection Error: Could not reach the AI Server.`, 'ai');
        }

        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    function addMessage(content, type, isHtml = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${type}`;

        msgDiv.innerHTML = `
            <div class="message-inner">
                <div class="content">
                    ${isHtml ? content : `<p>${escapeHtml(content)}</p>`}
                </div>
            </div>
        `;

        chatHistory.appendChild(msgDiv);
    }

    function addLoadingIndicator() {
        const id = 'loading-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ai`;
        msgDiv.id = id;

        msgDiv.innerHTML = `
            <div class="message-inner">
                <div class="content">
                    <div class="typing-indicator">
                        <span></span><span></span><span></span>
                    </div>
                </div>
            </div>
        `;

        chatHistory.appendChild(msgDiv);
        return id;
    }

    function removeMessage(id) {
        const element = document.getElementById(id);
        if (element) element.remove();
    }

    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;")
            .replace(/\n/g, "<br>");
    }
});
