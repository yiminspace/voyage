# @yiminlab/voyage

Voyage 是一套 CSS 设计系统与 React 组件库，提供主题 token、基础组件和工作台布局。

```bash
pnpm add @yiminlab/voyage
```

从 `@yiminlab/voyage/index.css` 引入样式，从 `@yiminlab/voyage/react` 使用 React 组件。

- 规格血统: 色板公式与组件尺寸源自 quarry 的 Slate & Copper 主题 (带色温的四级灰阶 + 一枚金属色 accent + 数据类型着色)。**quarry 是本规格的基准**: `slate x dark x classic x normal` 必须和 quarry 现有视觉一致, 出现偏差改这里, 不在这里加 quarry 特判。
- 零运行时依赖: 样式是纯 CSS; JS 入口只有主题偏好读写与免闪烁脚本。
- 交互行为约定: 弹窗用原生 `<dialog>`, 浮层用 Popover API, 不引入 Radix/shadcn。

## 四根轴

| 轴 | 取值 | 管什么 |
|---|---|---|
| `data-theme` | 自研: `slate` 板岩铜 (quarry 基准) / `ink` 纸墨朱 / `iris` 鸢尾 (Taskdeck 高对比基准) / `signal` 信号 (纯黑白工作台) / `trace` 轨迹纸 (记录纸与蓝图观测台) / `ielts` 雅思练习（IELTS Lab，中性白灰） / `examhall` 考场 (白底黑字的机考界面, 见「考场层」); 经典采编 (MIT, 出处见 tokens.css): `github` 石墨 (兼 evolve GUI 基准, accent 取 Primer 链接蓝) / `nord` 北极 / `tokyo` 东京夜 / `catppuccin` 摩卡 / `onedark` 原子 / `solarized` 日晒 / `rosepine` 玫瑰松 / `everforest` 常青林 | 颜色 |
| `data-mode` | `dark` / `light` | 底色深浅 |
| `data-style` | `classic` / `glass` / `soft` / `sharp` / `cloud` / `plain` | 结构: 圆角 / 密度 / 材质 / 阴影；`cloud` 是 Taskdeck 的大圆角与清晰阴影；`plain` 素: 控件 3px / 窗口 4px, 比 `sharp` 宽松, 无阴影/发光/模糊, 表头不转大写 |
| `data-tone` | `normal` / `quiet` / `crisp` | 对比强度; **quiet (久航) 是日常默认**, `crisp` 强化层级与边界 |

四轴完全正交, 任意组合成立。主题层只有色值, 风格层只有结构值, tone 层用 `color-mix` 从种子色推导, 不需要为每套主题手调。

## 色彩三原则 (tone=quiet 的依据)

1. **实色保持全饱和但限量** — 纯色只出现在小面积 (选中指示线 / logo / 顶线);
2. **染色底用半透明纯色** — 选中行 8%、划词高亮 19%: 只降浓度不降纯度, 不掺灰;
3. **暗色下大面积填充压明度不压饱和** — 主按钮是「深色版主色 + 白字」, 对比放进控件内部, 而不是控件与页面之间 (同 GitHub / VS Code dark 的做法)。

色阶语义 (12 级, 对齐 Radix / Primer): 1–2 底面 / 3–5 染色底 / 6–8 边框 / 9–10 实色 / 11 彩色文字 / 12 正文。

**灰阶色温**: `--fg/fg2/fg3` 是全主题共用的中性灰 (偏冷), 绝大多数主题直接用。暖色主题下冷灰次级文字会发脏, 需在 tokens.css 第 6 段「主题微调层」按色温回调 (目前 `ink` 用暖灰 `#c4bcae` / `#a09a8e`)。该层必须排在对比层之后 —— 它与 `.vg[data-tone][data-mode]` 特异度相同, 靠源码顺序取胜, 上移会被 quiet+dark 静默盖掉。

**语义色**: `--ok` / `--warn` / `--red` 三枚种子色**随主题走**, 每套主题在 tokens.css 第 2 段自报 dark 与 light 两档 —— 全主题共用一枚 Primer 红会让 everforest、rosepine 这类有自己色相语言的主题出戏。配套的染色底 `--*-bg` 与彩色文字 `--*-fg` 由第 3 段用 `color-mix` 从种子色推导, 不必逐主题手调; 只有 `slate` (quarry 基准) 与 `github` (evolve GUI 基准) 在主题矩阵里手写覆写这几位, 因为它们要逐值保真既有视觉。

新增主题时**必须给全三枚种子色**: CSS 自定义属性没有继承兜底, 漏给会让 `.vg-badge` / `.vg-state` 吃到空值直接变透明 —— 表现为「徽章没了」而非「颜色不对」, 极难察觉。`tokens-theme.test.ts` 对全部 15 × 2 组合逐一断言, 漏给即红。

## 用法

```css
/* globals.css */
@import '@yiminlab/voyage/index.css';
```

Next.js 免闪烁 (layout.tsx 的 <head> 内, 首帧前打属性):

```tsx
import { voyageInitScript, VOYAGE_APP_DEFAULTS } from '@yiminlab/voyage';

<script dangerouslySetInnerHTML={{ __html: voyageInitScript(VOYAGE_APP_DEFAULTS.engram) }} />
```

客户端切换主题:

```ts
import { loadVoyagePrefs, saveVoyagePrefs, applyVoyagePrefs } from '@yiminlab/voyage';

const prefs = { ...loadVoyagePrefs(), mode: 'light' as const };
saveVoyagePrefs(prefs);
applyVoyagePrefs(document.documentElement, prefs);
```

组件类一律 `vg-*` 前缀 (vg-app / vg-header / vg-aside / vg-row / vg-btn / vg-table / vg-state ...), 完整清单见 [voyage.css](./voyage.css)。**任何组件新增可见颜色, 只能引用 tokens 变量, 不允许写字面量色值。**

## React: `@yiminlab/voyage/react`

子路径导出开箱即用的主题切换 UI, 参照 [`@yiminlab/authkit`](https://www.npmjs.com/package/@yiminlab/authkit) 的分发方式 (peerDependencies react, 不打进包体)。

```bash
pnpm add @yiminlab/voyage react react-dom
```

```tsx
import { VoyageProvider, VoyageToolbar } from '@yiminlab/voyage/react';
import { VOYAGE_APP_DEFAULTS } from '@yiminlab/voyage';

function App() {
  const [locale, setLocale] = useState('zh');
  return (
    <VoyageProvider defaults={VOYAGE_APP_DEFAULTS.engram}>
      <header className="vg-header">
        {/* ... */}
        <VoyageToolbar locale={locale} onLocaleChange={setLocale} />
      </header>
    </VoyageProvider>
  );
}
```

- **`VoyageProvider`** — 挂载时执行 `initVoyage`, 通过 context 分发偏好与 setter; 需要同时维护 tailwind `.dark` class 的应用传 `syncDarkClass`。嵌入 iframe 或微前端时传 `target={appRoot}` 与独立 `storageKey`, 四轴和 `.dark` 都只落在该根节点。SSR 场景仍需配合 `voyageInitScript` 防闪烁 (本组件只管挂载后的状态)。
- **`useVoyage()`** — 返回 `{ prefs, target, setTheme, setMode, setStyle, setTone, setPrefs, reset }`; 缺省写入 `localStorage('vg_prefs')` 并同步 `<html>`, scoped Provider 则使用自己的 key 与根节点。
- **`VoyageToolbar`** — **顶栏首选**: 把反馈入口、语言钮、主题切换器、可选 GitHub 链接与账户入口按固定顺序排成一行。缺省仍是 **语言 → 明暗 → 调色板**；全部启用时是 **反馈 | 语言 → 明暗 → 调色板 → GitHub → 账户**。明暗与调色板同属主题外观、天然相邻; 语言是另一维度的设置, 整体靠边而非夹在主题族旁边。不传 `onLocaleChange` 则不渲染语言钮，不传 `account` 则不渲染账户区或空占位。传入 `githubHref` 指定 GitHub 仓库链接，在新标签页打开；省略时不占位。`icons` 透传给内部的 `VoyageSwitcher`。主题由产品固定、只开放明暗的宿主传 `palette={false}`：调色板钮和主题面板都不渲染，其余顺序不变。

  scoped root 也要消除首帧闪烁时，把 `voyageInitScript(..., { targetSelector, storageKey })` 生成的脚本放在目标元素之后、React/Vite module 之前；放在 `<head>` 时 body 内的 selector 尚不存在，脚本会安全跳过并等 Provider 挂载。

  顺序之所以要由组件固化: 此前两个单品各自导出、谁左谁右无人约束, 两个宿主排成了相反的顺序 —— 设计系统管住了每颗钮"长什么样", 却没管"站哪儿"。需要自定义排布的宿主仍可直接用下面两个单品, 但那样顺序就是宿主自己的责任了。

  `account` 是语义插槽，Voyage 只负责把它放到末端，不读取 session/token。使用 AuthKit 的宿主可以直接放入适配组件，同时保持认证依赖方向为 AuthKit → Voyage：

```tsx
import { VoyageAuthMenu } from '@yiminlab/authkit/voyage';

<VoyageToolbar
  locale={locale}
  onLocaleChange={setLocale}
  reporter={{ endpoint: '/api/ui-issue-intake', app: 'engram' }}
  account={<VoyageAuthMenu locale={locale} reloginOnLogout />}
/>
```

  不传 `account` 表示产品不提供账户入口；传入账户组件但当前未登录时，账户组件仍会显示登录动作。若产品只想在登录后显示头像，由宿主按认证状态传入组件或 `null`。账户头像保留独立的身份区规格，不强行压成语言/明暗/调色板的同款图标按钮。

  根节点类名是 **`.vg-topbar`**, 与卡片内一排按钮 (`.vg-section` 里的 `.vg-toolbar`, 见 `voyage.css` 「工具条 / 按钮 / 输入」段: `padding: 9px 14px; background: var(--surf-1); border-bottom: 1px solid`) 是两个独立的类名, 不再共用。`.vg-topbar` 只负责排列 (`display / align-items / gap`), 不带 padding / 背景 / 边框 —— 外观完全交给宿主的 `.vg-header` 等容器。

  尚未接入反馈或语言功能但需要保留标准工具条位置时，传 `reporter={{ disabled: true }}` 与 `language={{ disabled: true }}`。组件渲染原生 disabled 按钮，不需要伪造 endpoint 或 no-op 回调。
- **`VoyageSwitcher`** — 顶栏放一个即可: 月亮/太阳一键切明暗 + 调色板按钮弹出主题面板 (`palette={false}` 时只有明暗钮)。面板是 **策展主题卡** (`VOYAGE_PRESETS`, 每个色系一个设计过的 style/tone 组合, 卡片用该主题自身 tokens 渲染 mini 预览) + 明暗分段; hover / 聚焦即时全页预览, 移出 / Esc 还原, 点击落定 —— VS Code 主题选择器的交互模型。style/tone 原始轴不再直接暴露给用户 (token 引擎不变, 仍可经 `useVoyage()` 编程设置)。浮层用原生 Popover API (支持时启用), 交互始终由 React state 兜底, 键盘可达 (Esc 关闭, 焦点环见 voyage.css)。
- **图标插槽** — `VoyageSwitcher` 内置图标取 Tabler Icons 原始 path (24 网格 / stroke 2 / 1em 跟随字号); 宿主用图标字体时可整体替换, 与顶栏其余图标保持同一视觉语言:

```tsx
<VoyageSwitcher
  locale={LANG}  // 'zh' | 'en', 跟随宿主语言状态; 缺省中文
  icons={{
    moon: <i className="ti ti-moon" />,
    sun: <i className="ti ti-sun" />,
    trigger: <i className="ti ti-palette" />,
  }}
/>
```

- **`VoyageLangSwitcher`** — 语言切换钮 (单品导出; 顶栏一般经 `VoyageToolbar` 使用)。与明暗钮/调色板钮**共用 `.vg-iconbtn` 这一个盒子** —— 同高、同最小宽、同圆角、同悬停底, 只在内容排版上区分: "中"/"EN" 是裸文字不是矢量图标, 按 15px 图标的光学重量折算到 12.5px/600。受控组件: 传入当前 `locale` 与 `onLocaleChange`, 组件本身不持有语言状态。

  **宽度是锁死的** (`--vg-lang-w`, 缺省取控件高 `--vg-ctl-h`), 不随文案伸缩: "中" 与 "EN" 字宽本就不等, 若靠内容撑开, 切换语言时按钮会变宽并把同排右侧控件横向推走, 表现为切一次语言抖一下。锁死后"不抖"是结构保证而非巧合。文案确实更宽的宿主覆盖 `--vg-lang-w` 即可, 不要改回自适应:

```css
.vg-header { --vg-lang-w: 72px; }
```

```tsx
<VoyageLangSwitcher locale={locale} onLocaleChange={setLocale} />
```

### 认证界面基础组件

Voyage 只提供展示与交互契约，不读取 session/token，也不依赖任何认证 SDK。`Spinner` 和 `StateView` 可从 SSR-safe 子路径导入：

```tsx
import {
  VoyageSpinner,
  VoyageStateView,
} from '@yiminlab/voyage/react/primitives';

<VoyageStateView
  variant="loading"
  size="section"
  heading="正在确认登录状态"
  description="请稍候…"
/>

<VoyageStateView
  variant="error"
  size="page"
  heading="登录失败"
  description="授权回调没有完成。"
  action={<button className="vg-btn">重试</button>}
/>
```

`VoyageAccountMenu` 是 client component，由宿主或 AuthKit 适配层传入已归一化的用户信息和登录/退出回调。标准顶栏优先把它放进 `VoyageToolbar.account`；特殊布局仍可单独摆放：

```tsx
import { VoyageAccountMenu } from '@yiminlab/voyage/react';

<VoyageAccountMenu
  locale="zh"
  isLoading={auth.isLoading}
  isAuthenticated={auth.isAuthenticated}
  identity={auth.user && {
    name: auth.user.name,
    secondary: auth.user.email,
    imageUrl: auth.user.avatarUrl,
  }}
  onLogin={auth.login}
  onLogout={auth.logout}
/>
```

- **`VoyageSpinner`** — `sm` / `md` / `lg` 三档；独立使用时提供 `role="status"`，嵌入已有文案的状态组件时传 `decorative`。系统开启 reduced motion 时停止旋转。
- **`VoyageStateView`** — `section` / `page` 布局和 `loading` / `info` / `error` 语义，可替换图标与 action，默认补齐 ARIA live region。
- **`VoyageAccountMenu`** — 受控账户菜单；未登录显示登录动作，已登录显示头像和原生 Popover 菜单，并包含键盘导航与焦点恢复。

推荐由 `@yiminlab/authkit/voyage` 这类适配入口负责把 AuthKit 的 session/user 映射为上述 props，避免 Voyage 与 AuthKit 双向依赖。

### 产品控制台组件

`@yiminlab/voyage/react/dashboard` 提供完整的 dashboard / control-panel 信息架构，不只是一组颜色和卡片 class。宿主负责数据和业务动作，Voyage 负责层级、密度、状态、响应式和可访问性契约：

```tsx
import {
  VoyageDashboardShell,
  VoyageDashboardHeader,
  VoyageDashboardHero,
  VoyageMetricGrid,
  VoyageMetricCard,
  VoyageDashboardWorkspace,
  VoyagePanel,
  VoyageEntityRow,
  VoyageInspector,
  VoyageFieldGroup,
  VoyageChoiceGrid,
  VoyageChoiceCard,
  VoyageRouteList,
  VoyageSwitch,
} from '@yiminlab/voyage/react/dashboard';

<VoyageDashboardShell>
  <VoyageDashboardHeader title="Taskdeck" eyebrow="Local scheduler" />
  <VoyageDashboardHero title="让每一次唤醒都清清楚楚" />
  <VoyageMetricGrid>
    <VoyageMetricCard label="当前任务" value="12" />
  </VoyageMetricGrid>
  <VoyageDashboardWorkspace>
    <VoyagePanel title="任务库">
      <VoyageEntityRow title="每日汇总" description="每天 08:30" selected />
    </VoyagePanel>
    <VoyageInspector title="每日汇总">
      <VoyageFieldGroup label="模型策略">
        <VoyageChoiceGrid>
          <VoyageChoiceCard title="平衡" selected />
          <VoyageChoiceCard title="深度" />
        </VoyageChoiceGrid>
      </VoyageFieldGroup>
      <VoyageRouteList steps={[{ id: 'wake', title: 'launchd 唤醒' }]} />
      <VoyageSwitch label="失败重试" checked />
    </VoyageInspector>
  </VoyageDashboardWorkspace>
</VoyageDashboardShell>
```

完整实景见 [`demo/dashboard.html`](./demo/dashboard.html)。组件不读取任务数据、不执行调度，也不内置假指标；所有可见数字与状态必须由宿主传入。

## 页面问题上报

`VoyageIssueReporter` 让用户直接点选有问题的界面或文字，比只附截图多一层可机器读取的定位证据。它只负责浏览器端的选择、脱敏、取证与 `POST`；GitHub token、仓库路由和 Issue 创建必须留在服务端。

顶栏接入只需要配置 intake 地址与应用身份：

```tsx
<VoyageToolbar
  locale={locale}
  onLocaleChange={setLocale}
  reporter={{
    endpoint: '/api/ui-issue-intake',
    app: {
      name: 'quarry',
      release: process.env.NEXT_PUBLIC_APP_VERSION,
    },
  }}
/>
```

也可以单独摆放：

```tsx
import { VoyageIssueReporter } from '@yiminlab/voyage/react';

<VoyageIssueReporter
  endpoint="https://intake.example.com/v1/ui-issues"
  app="engram"
  labels={['intake']}
  metadata={{ routeName: 'reader' }}
  headers={{ 'x-csrf-token': csrfToken }}
/>
```

交互约定：

- 顶栏按钮进入选择模式，页面仍可滚动；点击目标只完成选择，不会触发原业务按钮或链接。`Esc` 随时退出。
- 如果触发前已有划词，直接以文字引用进入「内容有误」，保留上下文前后缀。
- 一个问题涉及多个位置时，选完第一个后点「添加区域」继续选择；已有区域保持高亮，可在表单中逐个移除，最终一起进入 `targets[]`。
- 问题类型支持多选且至少保留一项；协议同时发送完整 `kinds[]`，并用 `kind: kinds[0]` 兼容旧 intake。
- `Cmd/Ctrl + Shift + .` 可从当前指针位置直接取目标；不需要快捷键的宿主传 `shortcut={false}`。
- 选中后冻结当时证据，再在侧边表单补充类型与期望；失败保留现场和描述，成功时 intake API 可返回 GitHub Issue 链接。

证据包 schema 是 `voyage-ui-issue/v1`，默认 `labels: ['intake']`、`destination.provider: 'github-issue'`，包含：

- 一次反馈会话内稳定的 `reportId`，服务端可据此幂等创建 Issue；失败原地重试时 ID 不变，新反馈重新生成；
- 问题主类型 `kind` 与完整多选类型 `kinds[]`；
- 应用、Voyage 版本与四轴主题偏好；
- 去掉 query 的页面地址、标题、viewport、设备像素比和系统偏好；
- 目标 selector、`vg-*` 组件血统、语义标识、ARIA 角色/名称、采集时间，以及标明坐标系的 viewport/document 双份几何位置；
- 一组有限的 computed styles 与 Voyage tokens；
- 最多 4 层、140 个节点、12,000 字符的局部 DOM，或精确划词与前后文。

隐私边界：

- `password` / `email` / `tel` 输入、`textarea`、可编辑区域和任何 `[data-vg-private]` 子树都会遮蔽；公共父节点的文本摘要也会跳过这些后代。
- 不读取 input value、cookie、localStorage、token、网络请求或页面 query。
- 动态内容区域应主动标记 `data-vg-private`；希望 selector 长期稳定的组件可标 `data-vg-id` 或 `data-vg-component`。
- `metadata` 与自定义 headers 由宿主负责，禁止放 GitHub token 或用户输入。

intake API 接收完整 JSON 报告。成功响应可以直接返回 GitHub 风格字段，也可以包在 `issue` 下：

```json
{
  "issueUrl": "https://github.com/example/example-app/issues/501",
  "issueNumber": 501
}
```

服务端应验证 schema 与大小、鉴权/限流、以 `reportId` 幂等创建、把证据渲染进 Issue body、按应用路由到仓库，并强制补上 `intake` 标签。浏览器端的 `labels` 只是路由提示，不能代替服务端策略。

## 各应用默认组合

| 应用 | theme | mode | style | tone |
|---|---|---|---|---|
| engram | ink 纸墨朱 | light | soft | quiet |
| jsontailor | tokyo 东京夜 | dark | glass | quiet |
| ai | everforest 常青林 | dark | classic | quiet |
| taskdeck | iris 鸢尾 | light | cloud | crisp |
| skillloom | signal 信号 | light | classic | quiet |
| IELTS Lab | ielts 雅思练习 | light | plain | crisp |
| prism | examhall 考场 | light | plain | crisp |
| quarry | slate 板岩铜 (原始基准) | dark | classic | normal |
| portal | — 搁置, 保持现有设计 | | | |

用户切换后缺省经 `localStorage('vg_prefs')` 持久化；嵌入式应用可传独立 `storageKey`，避免同源应用互相覆盖。

## 考场层: `examhall` × `plain` + `.vg-exam`

面向机考练习界面的一组 token：主题 `examhall` 管颜色，样式 `plain` 管结构，考场根节点 `.vg-exam` 上的两个属性管这一场考试的对比度和字号。**不新增轴，也不新增 tone**：对比度与字号是"这一场考试的设置"，不是全站外观偏好，所以挂在考场根节点上 —— 不进 `vg_prefs`，不出现在切换器里，外层的全局切换和悬停预览都碰不到它。

```tsx
import { voyageExamAttrs } from '@yiminlab/voyage';

<section {...voyageExamAttrs({ contrast: 'yellow-on-black', text: 'large' })}>…</section>
// class="vg vg-exam" data-theme="examhall" data-mode="dark" data-style="plain" data-tone="crisp"
// data-exam-contrast="yellow-on-black" data-exam-text="large"
```

- `VoyageExamContrast`：`black-on-white`（缺省，light）/ `white-on-black`（dark）/ `yellow-on-black`（dark + 考场层覆写）。
- `VoyageExamTextSize`：`regular` 16px / `large` 19px / `x-large` 22px（`--vg-exam-text`，用 rem，浏览器默认字号也算进去）。
- `VOYAGE_EXAM_CONTRASTS` / `VOYAGE_EXAM_TEXT_SIZES` 按 Options 的顺序排列，首项是缺省；从存储读出的旧值或非法值逐项回落到缺省。
- 根节点是嵌套的 `.vg`，四轴由 helper 一次写死，不需要第二个 Provider。
- 黄字黑底是 `tokens.css` 第 7 段的考场层覆写，不是主题：它没有有意义的浅色模式。
- 0.17 只含 token、helper 与根节点规则（字体、字号、`color-scheme`、`accent-color`、`.vg-exam-mark` 荧光笔）。顶栏、说明条、题号导航等 `vg-exam-*` 外观原子在后续版本加入，宿主在那之前自行实现，只引用 `--vg-exam-*`。

**日常界面**不套 `.vg-exam`，直接用 `examhall × light × plain × crisp`（`VOYAGE_APP_DEFAULTS.prism`）加 `<VoyageToolbar palette={false} />`：白底黑字、灰色说明条、1px 细线、近直角、墨色实心按钮（深色模式里是白色实心）。字体栈 `--vg-exam-font` 以 Arial 打头，Linux 回落到同字宽的 Liberation Sans；运行时不加载任何网络字体。

**5 个通用 token**（第 3 段，所有主题都有缺省值，既有主题外观不变；examhall 给不透明的精确值）：

| token | 用途 | 缺省 | examhall light / dark |
|---|---|---|---|
| `--vg-color-focus` | 焦点环；`.vg :focus-visible` 改用它 | `color-mix(in srgb, var(--acc) 70%, transparent)`（与 0.16 相同） | `#2f78ad` / `#89c8ff` |
| `--vg-color-border-strong` | ≥3:1 的控件边框 | `var(--fg3)` | `#767676` / `#b0b0b0` |
| `--vg-color-mark` / `-mark-text` | 荧光笔高亮 | `color-mix(in srgb, var(--warn) 30%, var(--bg1))` / `var(--fg)` | `#fff200` 底 `#000000` 字 / `#ffea00` 底 `#000000` 字 |
| `--vg-color-flag` | 标记、复查 | `var(--warn)` | `#a35f00` / `#f0a840` |
| `--vg-color-danger-solid` / `-solid-text` | 实心警示块 | `var(--red)` / `var(--bg1)` | `#b3261e` 底 `#ffffff` 字 / `#ff9088` 底 `#000000` 字 |

examhall 的微调（第 6 段，排在对比层之后，`quiet` / `crisp` 都改不动它）还把实心按钮改成墨色（`--fill-grad: var(--fg)`），把 `.vg-input` / `.vg-btn` / 徽章的边框（`--line2-c`）提到 `border-strong`。焦点环在 examhall 下偏移 2px：环紧贴墨色实心按钮时，两者之间只有 1.2–4.4:1，要隔一圈底色。

**`--vg-exam-*`**（第 7 段，只定义在 `.vg-exam` 上，全部从通用 token 推出，所以 `.vg-exam` 放在任何主题下都成立）：

| token | 来源 / 值 | 用途 |
|---|---|---|
| `paper` / `ink` / `muted` / `subtle` | surface / text / text-muted / text-subtle | 作答区底与三级文字 |
| `panel` / `hover` | surface-raised / control-hover | 说明条、已答格 / 悬停 |
| `rule` / `field` | `--line` / border-strong | 装饰线与说明条边框 / 填空框、下拉框、矩阵线、未答轨道 |
| `focus` / `link` | color-focus / accent-text | 焦点环 / 链接 |
| `solid` / `solid-ink` | text / surface | 上一题、下一题、播放、交卷等实心按钮 |
| `step-off` / `step-off-ink` | hover / muted | 禁用的步进按钮（悬停底上只用次级文字） |
| `current` / `done` / `todo` | ink / ink / field | 当前题框 2px / 已答横条 3px / 未答轨道 1px |
| `flag` / `mark` / `mark-ink` / `alert` / `alert-ink` | 上表的通用 token | 标记 / 高亮 / 警示块 |
| `ok` `ok-bg` `ok-line` / `bad` `bad-bg` `bad-line` / `part` `part-bg` | success / danger / warning | 揭晓后的判定 |
| `overlay` / `shadow` | color-overlay / shadow-popover | 遮罩 / 浮层阴影 |
| `text` / `font` / `lh` / `lh-passage` | 1rem·1.1875rem·1.375rem / Arial 打头的字体栈 / 1.5 / 1.85 | 作答内容排印 |
| `bar-h` / `nav-h` / `step` / `touch` / `gap-w` / `radius` | 56px / 54px / 48px / 44px / 9em / 控件圆角 | 结构尺寸 |

**对比度**（WCAG 2.x；`e2e/exam-tokens.spec.ts` 在 Chromium / Firefox / WebKit 上用计算样式逐项断言门槛与精确值）：

| 检查项 | 门槛 | 黑字白底 | 白字黑底 | 黄字黑底 |
|---|---|---|---|---|
| 正文：底 / 说明条 | 7 | 21.00 / 18.65 | 21.00 / 15.13 | 17.02 / 12.74 |
| 次级文字：底 / 说明条 / 悬停底 | 4.5 | 6.79 / 6.03 / 5.00 | 14.45 / 10.41 / 8.69 | 14.10 / 10.56 / 8.86 |
| 弱文字：底 / 说明条 | 4.5 | 5.57 / 4.95 | 10.59 / 7.63 | 12.05 / 9.02 |
| 链接：底 / 说明条 | 4.5 | 6.09 / 5.41 | 13.68 / 9.86 | 17.02 / 12.74 |
| 控件边框、未答轨道：底 / 说明条 | 3 | 4.54 / 4.03 | 9.68 / 6.98 | 12.31 / 9.21 |
| 焦点环：底 / 说明条 | 3 | 4.76 / 4.23 | 11.77 / 8.48 | 21.00 / 15.72 |
| 实心按钮的字 | 7 | 21.00 | 21.00 | 17.02 |
| 高亮里的字 | 7 | 17.95 | 17.02 | 21.00 |
| 标记：底 / 说明条 | 3 | 5.01 / 4.45 | 10.38 / 7.48 | 21.00 / 15.72 |
| 判定 对 / 错 / 部分（字对染色底） | 4.5 | 6.38 / 6.22 / 6.22 | 9.07 / 7.45 / 8.66 | 10.03 / 8.33 / 9.82 |
| 判定边框 对 / 错 | 3 | 7.28 / 7.33 | 12.37 / 9.60 | 13.67 / 10.73 |
| 警示块的字 | 4.5 | 6.54 | 9.60 | 21.00 |

- light 的弱文字放在悬停底（`bg3`）上只有 4.10:1，所以悬停、禁用底上的文字一律用次级文字。
- 装饰线（`rule`）与禁用的步进按钮不承载状态，不要求对比度；表达状态的线都用 `field` 或 `ink`。

**兼容性**：0.15 / 0.16 的运行时读到存了 `examhall` 或 `plain` 的偏好会判为非法并整体回落到缺省。只有同一个源下混用新旧版本时才会碰到。

完整实景：`pnpm demo` 后打开 `http://127.0.0.1:4173/demo/exam-tokens.html`（三档配色、三档字号、`palette` 开关、嵌套根节点与全部 `--vg-exam-*` 色板；示例文字都是自写的合成内容）。

## 试衣间 (视觉回归基准)

功能试驾（会打开浏览器，加载真实 React 组件）：

```bash
pnpm demo
```

页面右上角会出现反馈图标。可直接点选任意元素，或先划选正文再点反馈；提交由本地 mock intake 拦截，不会创建真实 GitHub Issue。提交后左侧自动展示完整 `voyage-ui-issue/v1` JSON，可检查 selector、局部 DOM、computed styles、Voyage tokens、运行环境和隐私遮蔽结果。

只查看零构建静态视觉基准：

```
open demo/fitting-room.html
```

被测样式全部来自 tokens.css / voyage.css 本体; 改 token 后先开这页对照四轴组合。`file://` 模式不加载 React，页面顶栏内嵌一个 `vg-topbar` 静态实例 (原生 JS 驱动, 与 `VoyageToolbar` 组件同一份标记/样式), 兼作顶栏控件的视觉基准 —— 三颗钮的等高/同圆角、以及切换语言时右侧控件不位移, 都在这页上量。卡片内的 `.vg-toolbar` 按钮行 (「hysteresis」卡片下方) 是另一语境的静态实例, 两者不共用类名。

手工对照仍可用 (改 token 后开页肉眼核对四轴组合), 但上述尺寸契约已由 `e2e/` 下的 Playwright 用例自动守住: 真实浏览器排版引擎跑 `getBoundingClientRect()` / `getComputedStyle()`, 断言三颗钮等高等宽同圆角、语言钮在多种文案 (含明显更宽的文案) 下宽度恒定、切换语言不推动右侧控件、圆角随 `data-style` 轴变化、`--vg-lang-w` 覆盖生效且可回落默认。Taskdeck 组合还会分别在 light/dark 下断言正文与次级文字对比度、24px 表面圆角、12px 控件圆角和实色边界。这类断言 jsdom 测不出来 (不解析 `var()`、无字体引擎、不跑 flex 布局), 只有真实渲染才能当场暴露。

```
pnpm test        # vitest — 组件行为/token 解析
pnpm test:e2e    # playwright — 三引擎几何/交互/a11y + Chromium 视觉基线
pnpm test:all    # 两者都跑
```

### 多引擎与可访问性

`playwright.config.ts` 定义四个 project：`chromium`、`firefox`、`webkit`（几何 / 交互 / a11y）以及 `chromium-visual`（像素基线）。`pnpm test:e2e` 会跑完全部；`retries: 0`，不靠重试掩盖不稳定。本地首次需要安装浏览器：

```
pnpm exec playwright install --with-deps chromium firefox webkit
```

CI 和视觉基线更新工作流使用同一个 Playwright 官方 Ubuntu 26.04 镜像，镜像已预装三种引擎和系统依赖。两个工作流额外安装固定版本的 DejaVu Sans Mono，以匹配现有截图的等宽字体。升级 Playwright 时，将两个工作流和下方 Docker 命令的镜像版本与 `pnpm-lock.yaml` 同步。CI 失败时上传 `playwright-report/` 与 `test-results/`（含 trace，以及视觉失败时的 expected / actual / diff 图像）。CI Result job 会在任一引擎失败时失败。

可访问性门禁用 `@axe-core/playwright`，覆盖试衣间主界面、主题菜单、AccountMenu 退出项与 Reporter 表单；只拦截 serious/critical。认证组件另有键盘契约（AccountMenu Enter 打开、方向键/Home/End、Esc 归还焦点）与 StateView role/live region/busy 断言。Popover 相关用例在引擎支持原生 API 时校验 `:popover-open`，否则校验 React fallback 可见性，两者焦点与可见行为一致。

跑单引擎或单文件时可用 Playwright 项目过滤，例如：

```
pnpm exec playwright test --project=chromium e2e/auth-components.spec.ts
pnpm exec playwright test --project=webkit e2e/accessibility.spec.ts
pnpm exec playwright test --project=chromium-visual
```

### 视觉回归基线

只维护四组代表性宿主默认组合，不穷举四轴矩阵：

| 基线 | theme × mode × style × tone | 覆盖意图 |
|---|---|---|
| quarry | `slate × dark × classic × normal` | Quarry 兼容基准 |
| engram | `ink × light × soft × quiet` | Engram 默认 |
| jsontailor | `tokyo × dark × glass × quiet` | JsonTailor 默认 |
| ai | `everforest × dark × classic × quiet` | AI 预定默认 |

每组截取稳定局部容器：`#toolbar`（顶栏控件）、`#fit`（应用内容）、`#semantic` / `#semantic-badges`（语义色）、经 Vite 渲染的 `#component-demo`（真实 StateView / Spinner / AccountMenu 触发器），以及打开后的 AccountMenu 浮层。截图前机械断言各宿主 `data-theme` / `data-mode` / `data-style` / `data-tone` 与目标一致。

稳定化约定（本地与 CI 共用）：

- 固定 viewport `1280×800`、`deviceScaleFactor: 1`
- `prefers-reduced-motion: reduce`，禁用 caret，spinner 钉在 `rotate(90deg)`
- 等待 `document.fonts.ready`，并用 Arial / Courier New 覆盖系统字体差异
- 基线只在 `chromium-visual` 生成；Firefox / WebKit 不维护像素快照

本地核对（须 Linux Chromium，与 CI 同构；macOS 上默认跳过，可用 `VOYAGE_VISUAL_FORCE=1` 强制）：

```
pnpm exec playwright test --project=chromium-visual
```

同一 commit 连续跑两次应无像素差异。更新基线**仅在明确的视觉变更审查通过后**执行，且应在与 CI 同构的 Linux Chromium 环境生成（推荐 Playwright 官方镜像或下方 workflow），避免 macOS / Linux 抗锯齿分叉：

```
# 与 CI 同构更新（Playwright 版本须与 pnpm-lock.yaml 一致）
docker run --rm -it --platform linux/amd64 --ipc=host \
  -v "$PWD":/work -w /work \
  -e CI=1 \
  mcr.microsoft.com/playwright:v1.61.1-resolute \
  npm exec --yes --package=node@22 --package=pnpm@10.14.0 -- \
  bash -ec 'pnpm install --frozen-lockfile &&
    sh scripts/install-visual-font.sh &&
    pnpm exec playwright test --project=chromium-visual --update-snapshots'
```

无本地 Docker 时，可在当前分支触发 GitHub Actions 生成 Linux 基线并下载 artifact：

```
gh workflow run "Update visual snapshots" --ref "$(git branch --show-current)"
# 等待跑完后:
gh run download --name voyage-visual-snapshots --dir e2e/visual-regression.spec.ts-snapshots
```

审查要求：PR 若改 token、标题排版、账户菜单尺寸或状态图标颜色，对应快照用例应失败；合入前核对 `test-results/` 中的 expected / actual / diff，确认差异即预期视觉变更后再更新并提交 `e2e/visual-regression.spec.ts-snapshots/`。

## 发布

改可发布内容需要同步 bump `package.json` 的 `version`，否则发布流程会判定版本未递增并跳过。PR 阶段有 `version-check.yml` 拦截漏 bump 的改动。

合入 `main` 后不会立刻与 CI 并行发布：`publish.yml` 只在同一 commit 的 **CI Result** 成功后启动（`workflow_run`）。手动 `workflow_dispatch` 也会先确认该 SHA 的 CI 已成功，再跑同一套检查。

版本判定由 `scripts/publish-decision.mjs` 执行严格 SemVer 比较：

| 当前 `package.json` vs npm | 结果 |
| --- | --- |
| 更高 | 继续发布 |
| 相等 | 成功跳过（不重复 publish、不改 tag） |
| 更低 / 非法 SemVer / registry 查询失败 | workflow 失败（fail closed，不再回落 `0.0.0`） |

真正 `npm publish` 前会 `pnpm install --frozen-lockfile`、typecheck、build，并用 `scripts/check-pack-contents.mjs` 检查 pack 清单必须包含根入口、React 入口、React primitives 入口以及 `tokens.css` / `voyage.css` / `index.css`。发布步骤直接使用已更新的 npm CLI，避免包管理器转发不兼容参数；npm Trusted Publishing (OIDC) 发布成功后才创建指向该 `main` commit 的 `voyage-v<version>` tag。

发布判定逻辑有 Vitest 覆盖（`scripts/publish-decision.test.ts`），维护细则以 `.github/workflows/publish.yml` 和 `scripts/publish-decision.mjs` 为准。

## 开发

需要 Node.js 22+ 和 pnpm 10：

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

提交前至少运行 `pnpm typecheck && pnpm test && pnpm build`；涉及样式、布局或浏览器交互时还需运行 `pnpm test:e2e`。

## Roadmap

- [x] react/ 薄封装: VoyageProvider / useVoyage / VoyageToolbar / VoyageSwitcher (Popover API, 有支持时启用) / VoyageLangSwitcher
- [x] 认证界面基础组件: VoyageSpinner / VoyageStateView / VoyageAccountMenu
- [x] 页面问题上报: 元素/划词选择、脱敏证据包、可配置 intake endpoint
- [x] quarry 接入 (slate x dark x classic x normal, 视觉基准)
- [ ] react/ 其余薄封装: Dialog (原生 `<dialog>`) / Toast
- [ ] engram 迁移 (首个宿主) → jsontailor → ai
- [ ] focus / disabled / pressed / loading 状态完备化
- [ ] 间距与排印 scale 系统化

## IELTS Lab 主题（0.18）

`VOYAGE_APP_DEFAULTS.ielts` 使用 `ielts × light × plain × crisp`。它是正式主题轴成员，
与 `examhall` 分开：白底黑字、中性灰说明条、Arial 字体栈、plain 下 2px 控件圆角。
保留考场层的三档对比度、三档字号与可读性约束；现有 `examhall` 外观及 helper 缺省不变。

```tsx
<VoyageProvider defaults={VOYAGE_APP_DEFAULTS.ielts} storageKey="ielts:vg_prefs">…</VoyageProvider>
<section {...voyageExamAttrs({ theme: 'ielts', contrast: 'black-on-white', text: 'regular' })}>…</section>
```

IELTS 业务布局仍由宿主实现；此主题不提供评分、题库或登录授权。登录 UI 继续消费
`@yiminlab/authkit/voyage`。运行 `demo/exam-tokens.html?theme=ielts` 可查看考场及日常控件。
