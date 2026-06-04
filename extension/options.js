/**
 * 词源探索 - Options Page Script
 * API Key 配置和连接测试
 */

const apiKeyInput = document.getElementById('apiKeyInput');
const toggleVisibility = document.getElementById('toggleVisibility');
const saveBtn = document.getElementById('saveBtn');
const testBtn = document.getElementById('testBtn');
const statusMsg = document.getElementById('statusMsg');

// 加载已保存的 API Key
chrome.storage.sync.get({ apiKey: '' }, (result) => {
  if (result.apiKey) {
    apiKeyInput.value = result.apiKey;
  }
});

// 显示/隐藏 API Key
toggleVisibility.addEventListener('click', () => {
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
});

// 保存 API Key
saveBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    showStatus('请输入 API Key', 'error');
    return;
  }
  if (!key.startsWith('sk-')) {
    showStatus('API Key 格式不正确，应以 "sk-" 开头', 'error');
    return;
  }

  chrome.storage.sync.set({ apiKey: key }, () => {
    showStatus('✅ API Key 已保存', 'success');
  });
});

// 测试连接
testBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    showStatus('请先输入 API Key', 'error');
    return;
  }

  showStatus('🔄 正在测试连接...', 'info');
  testBtn.disabled = true;

  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify({
        model: 'deepseek-v4-flash',
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 5
      })
    });

    if (response.ok) {
      showStatus('✅ 连接成功！API Key 有效', 'success');
    } else if (response.status === 401) {
      showStatus('❌ API Key 无效，请检查是否正确', 'error');
    } else if (response.status === 429) {
      showStatus('⚠️ API Key 有效，但请求频率受限', 'info');
    } else {
      showStatus(`❌ 连接失败 (${response.status})`, 'error');
    }
  } catch (e) {
    showStatus(`❌ 网络错误：${e.message}`, 'error');
  } finally {
    testBtn.disabled = false;
  }
});

function showStatus(message, type) {
  statusMsg.textContent = message;
  statusMsg.className = `status-msg ${type}`;
  statusMsg.style.display = 'block';

  if (type === 'success') {
    setTimeout(() => {
      statusMsg.style.display = 'none';
    }, 3000);
  }
}
