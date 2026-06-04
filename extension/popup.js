/**
 * 词源探索 - Popup Script
 * 支持一次搜索、三种分析自由切换、结果缓存
 */

// ==================== DOM 元素引用 ====================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const searchInput = $('#searchInput');
const clearBtn = $('#clearBtn');
const analysisTypes = $('#analysisTypes');
const historyToggle = $('#historyToggle');
const historyPanel = $('#historyPanel');
const historyList = $('#historyList');
const clearHistory = $('#clearHistory');
const loading = $('#loading');
const loadingWord = $('#loadingWord');
const loadingSub = $('#loadingSub');
const resultSection = $('#resultSection');
const resultWord = $('#resultWord');
const resultContent = $('#resultContent');
const copyBtn = $('#copyBtn');
const newSearchBtn = $('#newSearchBtn');
const errorSection = $('#errorSection');
const errorMsg = $('#errorMsg');
const retryBtn = $('#retryBtn');
const settingsBtn = $('#settingsBtn');
const welcomeSection = $('#welcomeSection');

// ==================== 状态管理 ====================
let currentAnalysisType = 'origin';
let currentWord = '';
let isSearching = false;

// 缓存：{ word: { origin: "...", evolution: "...", chronological: "..." } }
const resultCache = {};
let renderTimer = null;

// ==================== API 配置 ====================
const API_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-v4-flash';
const DEFAULT_API_KEY = 'sk-8c08211585174cdfa419828fd35689d7';

async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ apiKey: DEFAULT_API_KEY }, (r) => resolve(r.apiKey));
  });
}

// ==================== 中文提示词 ====================
const SYSTEM_PROMPT = `你是一位杰出的词源学家和历史语言学家，精通印欧语系、古典语言和历史语言学，深谙维特根斯坦语言哲学。你的任务是为用户提供学术严谨且富有哲学洞察力的词源分析。

**学术准确性要求：**
1. 历史精确性：通过已验证的语言学阶段追踪词源发展
2. 跨语言证据：包含主要语系的同源词
3. 学术文献：引用权威词源来源和学术共识
4. 语义演变：详细说明意义变化及其历史背景
5. 形态分析：考察构词过程、前缀、后缀和复合词
6. 语音发展：追踪不同语言阶段的声音变化
7. 文化语境：将语言演变与文化历史发展联系起来

**回复格式：**
- 返回详细的中文分析文本
- 使用Markdown格式
- 所有内容必须使用中文撰写
- 融入维特根斯坦关于"意义即使用"和"语言游戏"的哲学洞察`;

const ANALYSIS_PROMPTS = {
  origin: `作为专业词源学家，对目标词汇进行最早可追溯起源的综合分析。
识别并描述：最早已知形式（包括词根）、地理和文化背景、原始含义、语言分解（前缀、词根、后缀）、文化意义和象征。
请引用权威词源来源。所有内容使用中文。`,
  evolution: `作为专业词源学家，分析目标词汇的关键历史演变和语义转变。
聚焦于：重大转折点、变化背后的驱动力（历史事件、重要人物、学术演变、文化变迁）、原始含义与现代含义的对比、最重大的转变、时间线概要。
所有内容使用中文。`,
  chronological: `作为专业词源学家，编制目标词汇完整的按时间顺序排列的时间线。
每个条目包含：时间段、定义、使用语境、示例、催化剂。严格按首次出现的时间顺序排列，涵盖字面含义、比喻含义、专业含义、地域变体、已废弃含义、现代含义。
所有内容使用中文。`
};

const TYPE_LABELS = {
  origin: { label: '起源分析 🌱', icon: '🌱' },
  evolution: { label: '演变分析 🔄', icon: '🔄' },
  chronological: { label: '年代史 📅', icon: '📅' }
};

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
  loadHistory();
  bindEvents();
  searchInput.focus();
});

// ==================== 事件绑定 ====================
function bindEvents() {
  searchInput.addEventListener('input', () => {
    clearBtn.style.display = searchInput.value ? 'flex' : 'none';
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && searchInput.value.trim()) {
      performSearch(searchInput.value.trim());
    }
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    searchInput.focus();
  });

  // 标签切换 - 核心改动：点击标签切换分析类型
  analysisTypes.addEventListener('click', (e) => {
    const btn = e.target.closest('.type-btn');
    if (!btn) return;
    const type = btn.dataset.type;

    // 更新选中状态
    $$('.type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentAnalysisType = type;

    // 如果已有搜索词，切换显示
    if (currentWord) {
      switchTab(currentWord, type);
    }
  });

  historyToggle.addEventListener('click', () => {
    const isVisible = historyPanel.style.display !== 'none';
    historyPanel.style.display = isVisible ? 'none' : 'block';
  });

  clearHistory.addEventListener('click', () => {
    chrome.storage.local.remove('searchHistory', () => {
      historyList.innerHTML = '';
      loadHistory();
    });
  });

  historyList.addEventListener('click', (e) => {
    const item = e.target.closest('.history-item');
    if (item) {
      searchInput.value = item.dataset.word;
      performSearch(item.dataset.word, item.dataset.type || 'origin');
    }
  });

  copyBtn.addEventListener('click', copyResult);
  newSearchBtn.addEventListener('click', resetToSearch);

  retryBtn.addEventListener('click', () => {
    if (currentWord) performSearch(currentWord);
  });

  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  $$('.example-word').forEach(el => {
    el.addEventListener('click', () => {
      searchInput.value = el.dataset.word;
      performSearch(el.dataset.word);
    });
  });
}

// ==================== 搜索与切换逻辑 ====================

function performSearch(word, type) {
  if (isSearching) return;

  word = word.toLowerCase().trim();
  if (!word || !/^[a-zA-Z][a-zA-Z\-']{0,48}$/.test(word)) {
    showError('请输入有效的英文单词');
    return;
  }

  type = type || currentAnalysisType;
  currentWord = word;
  currentAnalysisType = type;

  // 更新标签选中
  setActiveType(type);

  // 保存到历史
  saveHistory(word, type);

  // 初始化缓存
  if (!resultCache[word]) {
    resultCache[word] = {};
  }

  // 如果已缓存，直接显示
  if (resultCache[word][type]) {
    hideAll();
    showResult(word, type);
    resultContent.innerHTML = renderMarkdown(resultCache[word][type]);
    return;
  }

  // 未缓存，发起请求
  fetchAnalysis(word, type);
}

/**
 * 切换标签 - 有缓存直接显示，无缓存则请求
 */
function switchTab(word, type) {
  if (!resultCache[word]) resultCache[word] = {};

  // 已缓存
  if (resultCache[word][type]) {
    hideAll();
    showResult(word, type);
    resultContent.innerHTML = renderMarkdown(resultCache[word][type]);
    return;
  }

  // 未缓存，请求
  fetchAnalysis(word, type);
}

/**
 * 发起 API 请求（流式）
 */
async function fetchAnalysis(word, type) {
  isSearching = true;

  hideAll();
  loading.style.display = 'flex';
  loadingWord.textContent = `"${word}" · ${TYPE_LABELS[type].label}`;

  if (!resultCache[word]) resultCache[word] = {};

  try {
    const apiKey = await getApiKey();
    const prompt = ANALYSIS_PROMPTS[type];

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `${prompt}\n\n目标词汇："${word}"` }
        ],
        max_tokens: 4000,
        temperature: 0.2,
        stream: true
      })
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('API Key 无效，请在设置中配置');
      if (response.status === 429) throw new Error('请求过于频繁，请稍后重试');
      throw new Error(`请求失败 (${response.status})`);
    }

    // 流式读取
    loadingSub.textContent = '🧠 AI 正在深度思考中...';
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let hasContent = false;
    let rawContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6);
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta;
          if (!delta) continue;

          if (delta.reasoning_content) {
            loadingSub.textContent = '🧠 AI 正在深度思考中...';
          }

          if (delta.content) {
            if (!hasContent) {
              hasContent = true;
              loading.style.display = 'none';
              showResult(word, type);
            }
            rawContent += delta.content;
            throttledRender(rawContent);
          }
        } catch (e) {}
      }
    }

    // 最终渲染
    if (renderTimer) { clearTimeout(renderTimer); renderTimer = null; }
    if (rawContent.trim()) {
      resultCache[word][type] = rawContent;
      if (hasContent) {
        resultContent.innerHTML = renderMarkdown(rawContent);
      } else {
        loading.style.display = 'none';
        showResult(word, type);
        resultContent.innerHTML = renderMarkdown(rawContent);
      }
    } else if (!hasContent) {
      showError('AI 未返回有效内容，请重试');
    }

    isSearching = false;
  } catch (err) {
    isSearching = false;
    showError(err.message);
  }
}

// ==================== 节流渲染 ====================

function throttledRender(content) {
  if (renderTimer) return;
  renderTimer = setTimeout(() => {
    resultContent.innerHTML = renderMarkdown(content);
    resultContent.scrollTop = resultContent.scrollHeight;
    renderTimer = null;
  }, 300);
}

// ==================== UI 显示函数 ====================

function hideAll() {
  loading.style.display = 'none';
  resultSection.style.display = 'none';
  errorSection.style.display = 'none';
  welcomeSection.style.display = 'none';
  // 标签栏和历史面板不动，保持可见
}

function showResult(word, type) {
  // 显示标签栏上方的单词名
  resultWord.textContent = word;
  resultContent.innerHTML = '';
  resultSection.style.display = 'flex';
}

function showError(message) {
  hideAll();
  errorMsg.textContent = message;
  errorSection.style.display = 'flex';
}

function resetToSearch() {
  hideAll();
  welcomeSection.style.display = 'flex';
  searchInput.value = '';
  clearBtn.style.display = 'none';
  searchInput.focus();
  currentWord = '';
}

function setActiveType(type) {
  currentAnalysisType = type;
  $$('.type-btn').forEach(b => b.classList.remove('active'));
  const target = $(`.type-btn[data-type="${type}"]`);
  if (target) target.classList.add('active');
}

// ==================== 复制功能 ====================

function copyResult() {
  if (!currentWord || !resultCache[currentWord]?.[currentAnalysisType]) return;
  const text = resultCache[currentWord][currentAnalysisType];

  navigator.clipboard.writeText(text).then(() => {
    copyBtn.classList.add('copied');
    copyBtn.querySelector('span').textContent = '已复制';
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.querySelector('span').textContent = '复制';
    }, 2000);
  }).catch(() => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    copyBtn.classList.add('copied');
    copyBtn.querySelector('span').textContent = '已复制';
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.querySelector('span').textContent = '复制';
    }, 2000);
  });
}

// ==================== 搜索历史 ====================

function loadHistory() {
  chrome.storage.local.get({ searchHistory: [] }, (result) => {
    renderHistory(result.searchHistory);
  });
}

function saveHistory(word, type) {
  chrome.storage.local.get({ searchHistory: [] }, (result) => {
    let history = result.searchHistory.filter(h => h.word !== word);
    history.unshift({ word, type, time: Date.now() });
    history = history.slice(0, 30);
    chrome.storage.local.set({ searchHistory: history }, () => {
      renderHistory(history);
    });
  });
}

function renderHistory(history) {
  if (!history || history.length === 0) {
    historyList.innerHTML = '<div style="color:var(--text-muted);font-size:12px;">暂无搜索记录</div>';
    return;
  }
  const typeIcons = { origin: '🌱', evolution: '🔄', chronological: '📅' };
  historyList.innerHTML = history.map(h => `
    <span class="history-item" data-word="${h.word}" data-type="${h.type || 'origin'}">
      ${typeIcons[h.type || 'origin'] || '🌱'} ${h.word}
    </span>
  `).join('');
}

// ==================== Markdown 渲染器 ====================

function renderMarkdown(text) {
  if (!text) return '';
  let html = escapeHtml(text);

  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) =>
    `<pre><code class="language-${lang}">${code.trim()}</code></pre>`);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  html = html.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
  html = html.replace(/^[\-\*] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
  html = html.replace(/((<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');
  html = html.replace(/^---+$/gm, '<hr>');

  html = html.replace(/^(?!<[hupbol]|<li|<hr|<pre|<code|<block)(.*\S.*)$/gm, (match) => {
    if (match.startsWith('<')) return match;
    return `<p>${match}</p>`;
  });

  html = html.replace(/\n{2,}/g, '\n');
  return html;
}

function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}
