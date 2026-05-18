# AI 投资辩论 · Debate App

让两个 AI 模型针对你给定的投资论点展开多轮辩论 —— 一方看多、一方看空，第三个 AI 担任裁判，第四个 AI 实时事实核查。完整记录双方逻辑、引用与最终裁决。

- 🟢 **看多方 / 🔴 看空方**：两份完全独立的对话历史，绝不混淆角色
- 🧑‍⚖️ **中立裁判**：辩论结束后输出结构化 JSON 裁决（胜方 / 关键论点 / 未解决问题 / 置信度）
- 🔍 **事实核查 agent**：每轮发言后自动核查具体数字 / 统计 / 事实声明
- 🌐 **三种搜索后端可选**：Tavily 统一搜索 / 各模型原生 Web Search / 完全关闭
- 🏳️ **投降信号**：`【我被说服了】` 一旦触发，循环立即结束
- 💾 **导出**：JSON / Markdown 全文导出辩论过程
- 🚀 **零后端**：纯静态 SPA，可一键部署到 GitHub Pages

支持的模型 provider：
**Anthropic Claude**、**OpenAI ChatGPT**、**Google Gemini**、**DeepSeek**、**Moonshot Kimi**、**字节豆包 Doubao**、**阿里千问 Qwen**。

---

## 快速开始（本地开发）

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`：

1. 填入论点（例如：未来 1 个月原油价格会上涨，因为美伊无法很快达成协议）
2. 为 看多方 / 看空方 / 裁判 / 事实核查 各选一个模型
3. 展开 "API Keys" 抽屉，填入对应 provider 的 key（仅保存在浏览器 localStorage）
4. 点击 "开始辩论"

---

## 获取 API Key

| Provider | 注册地址 |
|---|---|
| Anthropic Claude | https://console.anthropic.com/settings/keys |
| OpenAI | https://platform.openai.com/api-keys |
| Google Gemini | https://aistudio.google.com/apikey （AI Studio 免费层可用） |
| DeepSeek | https://platform.deepseek.com/api_keys |
| Moonshot Kimi | https://platform.moonshot.cn/console/api-keys |
| 字节豆包 Doubao | https://console.volcengine.com/ark （注意模型 id 是控制台 endpoint id `ep-xxx`） |
| 阿里千问 Qwen | https://dashscope.console.aliyun.com/apiKey |
| Tavily 搜索 | https://app.tavily.com/ （事实核查 + 联网搜索共用，免费层约 1000 次/月） |

---

## 联网搜索（Web Search）

App 提供三种联网搜索后端，UI 上一键切换：

| 模式 | 说明 | 优点 | 限制 |
|---|---|---|---|
| **Tavily** | 所有 agent 通过 Tavily Search API 搜索 | 跨 provider 统一接入；浏览器友好 | 需要一个 Tavily key |
| **原生** | 各模型调用各自官方的搜索后端 | 不需要额外 key（除原 provider 外）；引用质量可能更高 | 仅部分 provider 支持 |
| **关闭** | 不联网，纯靠模型训练数据 | 最便宜，0 额外成本 | 数据可能过期 |

各 provider 对**原生搜索**的支持情况：

| Provider | 原生搜索 | 实现机制 |
|---|---|---|
| Anthropic Claude | ✅ | `web_search_20250305` 服务端工具，Claude 内部执行 |
| OpenAI ChatGPT | ⚠️ 仅限 search-preview 模型 | `gpt-4o-search-preview` / `gpt-4o-mini-search-preview` + `web_search_options` |
| Google Gemini | ✅ | `google_search` grounding 工具 |
| DeepSeek | ❌ | 暂无原生 API，请用 Tavily |
| Moonshot Kimi | ❌（暂未集成） | `$web_search` builtin 需要客户端回填，复杂度高 |
| 字节豆包 Doubao | ❌（暂未集成） | 火山方舟联网插件在控制台配置，非纯 API 字段 |
| 阿里千问 Qwen | ❌（暂未集成） | DashScope 已迁移到 MCP 服务 |

选"原生"模式时，不支持的 agent 会被静默降级到无搜索；UI 会在 Setup 面板高亮提示。

---

## 浏览器直连 / CORS 兼容性

因为 App 是纯前端，所有 API 调用都从浏览器直接发起。部分 provider 的 API 默认不允许跨域请求：

| Provider | 浏览器直连 | 说明 |
|---|---|---|
| Anthropic Claude | ✅（自动启用） | 已添加 `anthropic-dangerous-direct-browser-access: true` 头 |
| OpenAI ChatGPT | ✅ | `api.openai.com` 默认允许 |
| Google Gemini | ✅ | AI Studio API 为客户端使用而设计 |
| DeepSeek | ⚠️ 大概率可用 | OpenAI 兼容；不同网络可能会被 CORS 拦截 |
| Moonshot Kimi | ⚠️ 不稳定 | 同上 |
| 字节豆包 Doubao | ❌ 通常需代理 | Volcengine Ark 一般要求服务端签名调用 |
| 阿里千问 Qwen | ❌ 通常需代理 | DashScope 通常拒绝浏览器跨域 |

若你需要使用 Doubao / Qwen，可以部署一个简单的 CORS 代理（如 Cloudflare Worker）并在 App 中填入 "CORS 代理 base URL"。最小示例：

```js
// cloudflare-worker.js
export default {
  async fetch(req) {
    const url = new URL(req.url)
    const target = url.pathname.replace(/^\//, '') + url.search
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders() })
    }
    const upstream = await fetch(target, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'GET' ? undefined : req.body,
    })
    const out = new Response(upstream.body, upstream)
    Object.entries(corsHeaders()).forEach(([k, v]) => out.headers.set(k, v))
    return out
  },
}
function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': '*',
    'access-control-allow-headers': '*',
  }
}
```

把它部署后，把代理 URL 填到 App 抽屉里的代理框（App 会把它前置在所有请求 URL 上）。

---

## 部署到 GitHub Pages

仓库已附带 `.github/workflows/deploy.yml`，开箱即用：

1. 把代码 push 到 GitHub 仓库（默认分支 `main`）
2. 仓库 → **Settings → Pages → Source: GitHub Actions**（不是 "Deploy from branch"）
3. push 一次，等待 Actions 跑完
4. 访问 `https://<你的用户名>.github.io/<仓库名>/`

`vite.config.ts` 会自动从 `VITE_BASE_PATH` 读取仓库名作为子路径，所以仓库改名也无需改代码。

### 本地构建预览
```bash
npm run build      # 产出 dist/
npm run preview    # 本地起 server 模拟生产环境
```

---

## 关键设计

详见 [src/debate/](./src/debate/)。设计要点：

- **两份独立的 message history**：`buildBullHistory` 与 `buildBearHistory` 镜像构建（见 [histories.ts](./src/debate/histories.ts)）。每个 agent 只看到自己的发言为 `assistant`、对方为 `user`。Fact-check 与 judge 的输出绝不注入。
- **System prompt 强约束角色**：在 prompts.ts 中明确"你必须站在 X 方，不准转立场，除非被说服"，并定义 `【我被说服了】` 作为唯一投降信号。
- **第三方裁判**：完整 transcript → judge agent → 结构化 JSON。
- **事实核查 fire-and-forget**：在每轮 turn append 后异步触发，结果以 `attachFactCheck` 合并到对应 turn 上，不阻塞下一轮。
- **Tool-calling 统一抽象**：[toolLoop.ts](./src/debate/toolLoop.ts) 让 bull/bear/factChecker 透明地使用 Tavily 搜索。

---

## 隐私

- 所有 API key 仅存于你的浏览器 `localStorage`，关闭浏览器或清除站点数据即可清空
- App 不向任何第三方服务器发送数据；所有请求直接到你选择的 provider
- 部署到 GitHub Pages 后没有任何服务器端代码

---

## License

MIT
