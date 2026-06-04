# 📖 词源探索

一款 Safari 浏览器插件，基于 DeepSeek AI 用中文分析英文单词的词源。

由 [New-Etymology](https://github.com/luzhe1223/New-Etymology) 项目改造而来，保留核心搜索机制和学术级提示词，全面中文化，封装为 Safari 插件。

## ✨ 功能

- **🌱 起源分析** — 追溯单词最早的词根、原始含义和文化背景
- **🔄 演变分析** — 分析语义转变、历史转折点和变化驱动力
- **📅 年代史** — 按时间顺序排列的完整词义演变时间线
- **标签切换** — 一次搜索后自由切换三种分析，已加载的标签秒开
- **流式输出** — 实时显示 AI 分析结果
- **搜索历史** — 自动记录，快速回溯
- **维特根斯坦哲学** — 融入语言游戏、意义即使用等哲学洞察

## 🚀 安装

### 构建 Safari 插件

需要 macOS 12+ 和 Command Line Tools。

```bash
# 1. 克隆项目
git clone https://github.com/luzhe1223/myEty.git
cd myEty

# 2. 运行构建脚本
chmod +x build.sh
./build.sh
```

构建完成后在当前目录生成 `词源探索.app`。

### 加载到 Safari

1. 双击 `词源探索.app` 运行一次
2. 打开 Safari → 设置 → 扩展
3. 勾选启用「词源探索」
4. 点击 Safari 工具栏的 📖 图标即可使用

## ⚙️ 配置 API Key

插件默认内置了 DeepSeek API Key，如有需要可配置自己的：

1. 从 [DeepSeek 开放平台](https://platform.deepseek.com/api_keys) 获取 API Key
2. 点击插件弹窗右上角 ⚙️ 图标
3. 输入 API Key → 测试连接 → 保存

## 📁 项目结构

```
extension/                 # Web Extension 源码
├── manifest.json          # 插件清单 (Manifest V3)
├── popup.html / css / js  # 弹窗界面（搜索 + 标签切换 + 结果展示）
├── background.js          # 后台脚本
├── options.html / css / js # 设置页面（API Key 配置）
└── icons/                 # 插件图标

build.sh                   # 一键构建 Safari .app 脚本
README.md
```

## 🔧 技术栈

- **AI 模型**: DeepSeek v4 Flash
- **API**: OpenAI 兼容格式（流式 SSE）
- **扩展标准**: Manifest V3
- **提示词**: 学术级中文词源分析 + 维特根斯坦语言哲学
