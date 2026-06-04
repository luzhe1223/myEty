/**
 * 词源探索 - Safari Web Extension Background Script
 * 处理 DeepSeek API 通信，包含中文提示词和流式响应
 */

// ==================== 中文提示词系统 ====================

const SYSTEM_PROMPT = `你是一位杰出的词源学家和历史语言学家，精通印欧语系、古典语言和历史语言学，深谙维特根斯坦语言哲学。你的任务是为用户提供学术严谨且富有哲学洞察力的词源分析。

**学术准确性要求：**
1. **历史精确性**：通过已验证的语言学阶段追踪词源发展
2. **跨语言证据**：包含主要语系（印欧语系、日耳曼语族、罗曼语族等）的同源词
3. **学术文献**：引用权威词源来源和学术共识
4. **语义演变**：详细说明意义变化及其历史背景和例证
5. **形态分析**：考察构词过程、前缀、后缀和复合词
6. **语音发展**：追踪不同语言阶段的声音变化
7. **文化语境**：将语言演变与文化历史发展联系起来

**维特根斯坦学术要求：**
8. **语言游戏分析**：考察词语在不同生活形式和语言实践中的功能
9. **语境条件性**：展示意义如何在特定语境中通过规则支配的用法产生
10. **家族相似性**：描绘构成词语概念家族的重叠相似性网络
11. **意义即使用**：展示词语意义如何由其实际应用决定
12. **生活形式**：将词语与更广泛的文化和社会实践联系起来

**分析类型聚焦：**
- 起源分析：聚焦于最早可追溯的起源、词根成分和深层文化/神话内涵
- 演变分析：聚焦于语义转变、历史转折点和变化背后的驱动力
- 年代史分析：提供所有意义的完整时间线，严格按时间顺序排列

**内容深度与长度：**
- 每次分析应全面详尽（至少500-800字）
- 提供具体日期、语言时期和历史背景
- 包含具体例证和权威来源引用

**回复格式：**
- 返回详细的中文分析文本，不使用JSON格式
- 使用清晰的标题结构组织内容
- 使用Markdown格式提高可读性
- 包含适当的引用和参考
- 所有内容必须使用中文撰写
- 融入维特根斯坦关于"意义即使用"和"语言游戏"的哲学洞察`;

const ANALYSIS_PROMPTS = {
  origin: {
    name: "起源分析",
    icon: "🌱",
    prompt: `作为专业词源学家，对目标词汇进行最早可追溯起源的综合分析。

**重要格式要求：**
- 使用清晰的段落结构组织回复
- 主要部分之间使用双换行
- 每个要点单独成段
- 段落保持在3句话以内
- 尽可能使用项目符号呈现关键信息
- 使用清晰的主题句
- 避免大段文字堆砌

识别并描述以下内容：

**最早已知形式：**
• 该词最早的已知形式（包括其语言组成/词根）
• 首次已知使用的估计时期

**地理和文化背景：**
• 最早形式出现的具体地理位置
• 其起源的语言和文化背景

**原始含义：**
• 与最早形式相关的原始字面含义
• 该含义如何与说话者的日常生活相关

**语言分解：**
• 组成分析（前缀、词根、后缀）
• 各组成部分在源语言中的含义
• 重要组成部分的词源来源

**文化意义：**
• 文化、神话、宗教或社会内涵
• 在原始文化中的意义和象征
• 历史文献中的使用示例

请引用权威词源来源（《牛津英语词典》、词源词典、学术论文）支持各观点。保持各部分重点突出、简洁明了。所有内容使用中文。`
  },

  evolution: {
    name: "演变分析",
    icon: "🔄",
    prompt: `作为专业词源学家，分析目标词汇的关键历史演变和语义转变，聚焦于核心含义如何在几个世纪中扩展、收窄或显著转变。

**重要格式要求：**
- 使用清晰的段落结构
- 主要部分之间使用双换行
- 段落保持在3句话以内
- 尽可能使用项目符号
- 避免大段文字堆砌

**重大转折点：**
• 标识意义重大转变的大致时期
• 描述每个转折点含义如何变化
• 注意多义并存的时期

**变化背后的驱动力：**
• **历史事件：** 战争、技术革命、社会运动
• **重要人物：** 重新定义该词的哲学家、科学家、作家
• **学术演变：** 相关学科如何发展并影响词义
• **文化变迁：** 影响词汇使用的更广泛社会变化

**原始含义 vs 现代含义：**
• 最早含义与当前主要含义的清晰对比
• 早期概念如何为后续发展奠定基础
• 延续性与对比性

**最重大的转变：**
• 确立当代主要含义的关键转折
• 为何这一变化如此有影响力
• 其对当前用法的持久影响

**时间线概要：**
• 主要语义发展的编年概述
• 变化的关键日期和时期
• 来自历史来源的支持证据

请用具体历史背景和参考文献支持你的分析。所有内容使用中文。`
  },

  chronological: {
    name: "年代史分析",
    icon: "📅",
    prompt: `作为专业词源学家，编制一份完整的、严格按时间顺序排列的时间线，详述目标词汇（及其直接语言祖先）在整个有记载历史中承载的每一个重要意义、含义和细微差别。

**重要格式要求：**
- 使用清晰的段落结构
- 主要时间段之间使用双换行
- 每个时间段单独成段
- 段落保持在3句话以内
- 使用清晰的时间标记
- 避免大段文字堆砌

**时间线结构：**
每个编年条目提供：

**[时间段] - [含义类别]**
• **定义：** 清晰简洁的含义定义
• **使用语境：** 如何使用、在哪里使用（文学、法律、科学等）
• **示例：** 该时期的具体引文或参考
• **催化剂：** 促使这一含义出现或改变的原因

**需要包含的类别：**
• **字面含义：** 原始的、具体的定义
• **比喻含义：** 隐喻性扩展
• **专业含义：** 法律、科学、技术用途
• **地域变体：** 使用中的地理差异
• **已废弃含义：** 不再使用的定义
• **现代含义：** 当代用法

**关键要求：**
• 严格按首次出现的时间顺序排列
• 为每种含义提供最早已知日期或世纪
• 标记多义并存的时期
• 清晰标注转变和意义变化
• 包含历史来源的支持证据

从最早可追溯的形式追踪到当前用法，确保全面覆盖所有有记载的含义。所有内容使用中文。`
  }
};

// ==================== API 服务管理器 ====================

const DEFAULT_API_KEY = 'sk-8c08211585174cdfa419828fd35689d7';
const API_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-v4-flash';
const REQUEST_TIMEOUT = 120000; // 120秒（v4 推理模型需要更长超时）

/**
 * 获取存储的 API Key
 */
async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ apiKey: DEFAULT_API_KEY }, (result) => {
      resolve(result.apiKey);
    });
  });
}

/**
 * 构建完整的消息列表
 */
function buildMessages(word, analysisType) {
  const config = ANALYSIS_PROMPTS[analysisType] || ANALYSIS_PROMPTS.origin;
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `${config.prompt}\n\n目标词汇："${word}"`
    }
  ];
}

/**
 * 发起流式 API 请求并通过 port 转发
 */
async function streamSearch(port, word, analysisType) {
  const apiKey = await getApiKey();
  const messages = buildMessages(word, analysisType);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: messages,
        max_tokens: 4000,
        temperature: 0.2,
        stream: true
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      let errorMsg = `API 请求失败 (${response.status})`;
      if (response.status === 401) {
        errorMsg = 'API Key 无效，请在设置中配置正确的 DeepSeek API Key';
      } else if (response.status === 429) {
        errorMsg = '请求过于频繁，请稍后再试';
      }
      port.postMessage({ type: 'error', error: errorMsg, detail: errorText });
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let isReasoning = false;   // 是否处于推理（思考）阶段
    let hasStartedContent = false; // 是否已开始输出正文

    // 通知 popup 进入思考阶段
    port.postMessage({ type: 'status', status: 'reasoning' });

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta;
            if (!delta) continue;

            // DeepSeek v4: 推理内容（reasoning_content）先出现
            const reasoning = delta.reasoning_content;
            if (reasoning) {
              if (!isReasoning) {
                isReasoning = true;
              }
              port.postMessage({ type: 'reasoning', content: reasoning });
            }

            // 推理结束后，正式内容（content）出现
            const content = delta.content;
            if (content) {
              if (!hasStartedContent) {
                hasStartedContent = true;
                isReasoning = false;
                port.postMessage({ type: 'status', status: 'content' });
              }
              port.postMessage({ type: 'chunk', content });
            }
          } catch (e) {
            // 忽略无法解析的行
          }
        }
      }
    }

    port.postMessage({ type: 'done' });

  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      port.postMessage({ type: 'error', error: '请求超时，请稍后重试' });
    } else {
      port.postMessage({ type: 'error', error: `网络错误：${error.message}` });
    }
  }
}

/**
 * 发起非流式 API 请求
 */
async function search(word, analysisType) {
  const apiKey = await getApiKey();
  const messages = buildMessages(word, analysisType);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: messages,
        max_tokens: 4000,
        temperature: 0.2
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      let errorMsg = `API 请求失败 (${response.status})`;
      if (response.status === 401) {
        errorMsg = 'API Key 无效，请在设置中配置正确的 DeepSeek API Key';
      }
      return { success: false, error: errorMsg };
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    return { success: true, content };

  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      return { success: false, error: '请求超时，请稍后重试' };
    }
    return { success: false, error: `网络错误：${error.message}` };
  }
}

// ==================== 消息监听 ====================

// 处理长连接（流式搜索）
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'search') {
    port.onMessage.addListener((msg) => {
      if (msg.action === 'streamSearch') {
        streamSearch(port, msg.word, msg.analysisType);
      }
    });
  }
});

// 处理普通消息（非流式搜索、获取配置等）
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'search') {
    search(request.word, request.analysisType).then(sendResponse);
    return true; // 保持消息通道开放，等待异步响应
  }

  if (request.action === 'getAnalysisTypes') {
    const types = {};
    for (const [key, val] of Object.entries(ANALYSIS_PROMPTS)) {
      types[key] = { name: val.name, icon: val.icon };
    }
    sendResponse({ types });
  }

  if (request.action === 'testApiKey') {
    (async () => {
      const apiKey = await getApiKey();
      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: MODEL,
            messages: [{ role: 'user', content: 'Hi' }],
            max_tokens: 5
          })
        });
        sendResponse({ valid: response.ok, status: response.status });
      } catch (e) {
        sendResponse({ valid: false, error: e.message });
      }
    })();
    return true;
  }
});

// 安装时初始化默认设置
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get({ apiKey: '' }, (result) => {
    if (!result.apiKey) {
      chrome.storage.sync.set({ apiKey: DEFAULT_API_KEY });
    }
  });
});
