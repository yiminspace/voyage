import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { VOYAGE_MODES, VOYAGE_PRESETS, VOYAGE_THEMES } from './index';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));
const TOKENS = readFileSync(path.join(SRC_DIR, '../tokens.css'), 'utf-8');

/** 取某个 theme x mode 组合在主题矩阵里声明的全部块 (一套主题可拆成多块写) */
function themeBlocks(theme: string, mode: string): string {
  const selector = `.vg[data-theme='${theme}'][data-mode='${mode}']`;
  const out: string[] = [];
  let from = 0;
  for (;;) {
    const at = TOKENS.indexOf(selector, from);
    if (at === -1) break;
    const open = TOKENS.indexOf('{', at);
    const close = TOKENS.indexOf('}', open);
    out.push(TOKENS.slice(open + 1, close));
    from = close;
  }
  return out.join('\n');
}

/**
 * 主题微调层 (第 6 段) 覆写全主题共用的灰阶基座。它与 `.vg[data-tone][data-mode]`
 * 特异度相同, 完全靠源码顺序取胜 —— 一旦被挪到对比层之前就会静默失效
 * (quiet+dark 的 --fg2 会反过来盖住它), 页面上只表现为"次级文字颜色不对",
 * 极难察觉。这里把顺序钉死。
 */
describe('tokens.css 主题微调层', () => {
  it('排在对比层之后 (否则 quiet+dark 会盖掉主题级灰阶覆写)', () => {
    const toneQuietDark = TOKENS.indexOf(".vg[data-tone='quiet'][data-mode='dark']");
    const inkTweak = TOKENS.lastIndexOf(".vg[data-theme='ink'][data-mode='dark']");

    expect(toneQuietDark).toBeGreaterThan(-1);
    expect(inkTweak).toBeGreaterThan(toneQuietDark);
  });

  it('examhall 微调排在对比层之后, 考场层 (第 7 段) 又排在 examhall 微调之后', () => {
    const toneQuietDark = TOKENS.indexOf(".vg[data-tone='quiet'][data-mode='dark']");
    const examhallLight = TOKENS.lastIndexOf(".vg[data-theme='examhall'][data-mode='light']");
    const examhallDark = TOKENS.lastIndexOf(".vg[data-theme='examhall'][data-mode='dark']");
    const examLayer = TOKENS.indexOf('7. 考场层');
    const examRoot = TOKENS.indexOf('.vg-exam {');
    const yellowOnBlack = TOKENS.indexOf(".vg.vg-exam[data-mode='dark'][data-exam-contrast='yellow-on-black']");

    expect(examhallLight).toBeGreaterThan(toneQuietDark);
    expect(examhallDark).toBeGreaterThan(toneQuietDark);
    expect(examLayer).toBeGreaterThan(Math.max(examhallLight, examhallDark));
    expect(examRoot).toBeGreaterThan(examLayer);
    expect(yellowOnBlack).toBeGreaterThan(examRoot);
  });

  it('ink 暗色用暖灰次级文字, 不用全主题共用的冷灰', () => {
    // 微调层里的 ink 块 (lastIndexOf 取到的是第 6 段那份, 不是主题矩阵那份)
    const inkTweak = TOKENS.slice(TOKENS.lastIndexOf(".vg[data-theme='ink'][data-mode='dark']"));
    const block = inkTweak.slice(0, inkTweak.indexOf('}'));

    expect(block).toMatch(/--fg2:\s*#c4bcae/);
    expect(block).toMatch(/--fg3:\s*#a09a8e/);

    // 冷灰基座本身没被动过 (没有独立微调的主题仍用它)
    expect(TOKENS).toMatch(/--fg2:\s*#b9c0ca/);
    expect(TOKENS).toMatch(/--fg3:\s*#a3abb8/);
  });
});

/**
 * 语义色种子 (--ok / --warn / --red) 随主题走, 不再是全主题共用的一枚。
 *
 * 漏给任一组合不会回落到某个默认值 —— CSS 自定义属性没有继承兜底, 组件层
 * 的 .vg-badge / .vg-state 会直接吃到空值变透明, 页面上表现为"徽章没了",
 * 而不是"颜色不对"。全部 theme × mode 组合逐一断言，新增主题时这里会立刻红。
 */
describe('tokens.css 语义色矩阵', () => {
  const SEEDS = ['--ok', '--warn', '--red'] as const;

  it.each(VOYAGE_THEMES.flatMap((t) => VOYAGE_MODES.map((m) => [t, m] as const)))(
    '%s x %s 三枚语义种子色齐备',
    (theme, mode) => {
      const block = themeBlocks(theme, mode);
      expect(block).not.toBe('');

      for (const seed of SEEDS) {
        // 值必须是实打实的颜色字面量, 不能是空值或悬空的 var() 引用
        expect(block).toMatch(new RegExp(`${seed}:\\s*(#[0-9a-f]{3,8}|rgba?\\()`, 'i'));
      }
    },
  );

  it('语义色已迁出明暗基座 (第 1 段只剩灰阶与数据类型色)', () => {
    const modeBase = TOKENS.slice(0, TOKENS.indexOf("2. 主题矩阵"));

    for (const seed of SEEDS) {
      expect(modeBase).not.toMatch(new RegExp(`${seed}:`));
    }
    // 灰阶与数据类型色仍留在基座
    expect(modeBase).toMatch(/--fg:/);
    expect(modeBase).toMatch(/--uuid:/);
  });

  it('染色底与彩色文字由有效变量层从种子色推导', () => {
    const effective = TOKENS.slice(TOKENS.indexOf('3. 有效变量层'));

    for (const seed of SEEDS) {
      expect(effective).toMatch(new RegExp(`${seed}-bg:\\s*color-mix\\(.*var\\(${seed}\\)`));
      expect(effective).toMatch(new RegExp(`${seed}-fg:\\s*color-mix\\(.*var\\(${seed}\\)`));
    }
  });

  /** slate 是 quarry 基准: 推导公式复现不出原值, 这几位必须手写保真 */
  it('slate 的 ok/red 仍是 quarry 原版实测值', () => {
    expect(themeBlocks('slate', 'dark')).toMatch(/--ok:\s*#8fb48c/);
    expect(themeBlocks('slate', 'dark')).toMatch(/--ok-bg:\s*#232f24/);
    expect(themeBlocks('slate', 'dark')).toMatch(/--red:\s*#c0504a/);
    expect(themeBlocks('slate', 'dark')).toMatch(/--red-bg:\s*#3a2222/);
    expect(themeBlocks('slate', 'dark')).toMatch(/--red-fg:\s*#e79a93/);
    expect(themeBlocks('slate', 'light')).toMatch(/--ok:\s*#4f7a48/);
    expect(themeBlocks('slate', 'light')).toMatch(/--red:\s*#b23b34/);
  });

  /** github 是 evolve GUI 基准 (yiminlab#406): 逐值对齐它既有的 Primer 配色 */
  it('github 逐值对齐 evolve 的 Primer 配色', () => {
    const dark = themeBlocks('github', 'dark');
    expect(dark).toMatch(/--bg0:\s*#0d1117/);
    expect(dark).toMatch(/--bg1:\s*#161b22/);
    expect(dark).toMatch(/--bg2:\s*#1c2128/);
    expect(dark).toMatch(/--line:\s*#30363d/);
    expect(dark).toMatch(/--accent:\s*#58a6ff/); // 链接蓝, 非按钮蓝 #1f6feb
    expect(dark).toMatch(/--ok:\s*#3fb950/);
    expect(dark).toMatch(/--warn:\s*#d29922/);
    expect(dark).toMatch(/--red:\s*#f85149/);

    const light = themeBlocks('github', 'light');
    expect(light).toMatch(/--accent:\s*#2563eb/);
    expect(light).toMatch(/--ok:\s*#17803d/);
    expect(light).toMatch(/--warn:\s*#92610a/);
    expect(light).toMatch(/--red:\s*#b32d2d/);
  });
});

/**
 * 自动化对比度与表面阶梯守卫:
 * 解析 tokens.css 中的所有 .vg 规则 (支持 srgb 与 oklch color-mix),
 * 守住全部 15 套 preset × dark/light 的可读性与 hover 层次底线。
 */
describe('tokens.css 对比度与表面阶梯守卫', () => {
  type Rgb = [number, number, number];

  function hexToRgb(h: string): Rgb {
    let s = h.replace('#', '').trim();
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    const n = Number.parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function srgbToLin(c: number): number {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function linToSrgb(c: number): number {
    const clamped = Math.max(0, Math.min(1, c));
    return Math.round(
      (clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055) * 255,
    );
  }

  function rgbToOklab([r, g, b]: Rgb): [number, number, number] {
    const lr = srgbToLin(r);
    const lg = srgbToLin(g);
    const lb = srgbToLin(b);
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  function oklabToRgb([L, a, b]: [number, number, number]): Rgb {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [
      linToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      linToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      linToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
  }

  function mixOklch(c1: Rgb, w1: number, c2: Rgb, w2: number): Rgb {
    const [L1, a1, b1] = rgbToOklab(c1);
    const [L2, a2, b2] = rgbToOklab(c2);
    const C1 = Math.hypot(a1, b1);
    const h1 = Math.atan2(b1, a1);
    const C2 = Math.hypot(a2, b2);
    const h2 = Math.atan2(b2, a2);
    const p = w1 / (w1 + w2);
    const L = L1 * p + L2 * (1 - p);
    const C = C1 * p + C2 * (1 - p);
    const h = C2 < 1e-6
      ? h1
      : C1 < 1e-6
        ? h2
        : h1 + ((((h2 - h1 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * (1 - p));
    return oklabToRgb([L, C * Math.cos(h), C * Math.sin(h)]);
  }

  function mixRgb(c1: Rgb, w1: number, c2: Rgb, w2: number): Rgb {
    const sum = w1 + w2;
    return [
      Math.round((c1[0] * w1 + c2[0] * w2) / sum),
      Math.round((c1[1] * w1 + c2[1] * w2) / sum),
      Math.round((c1[2] * w1 + c2[2] * w2) / sum),
    ];
  }

  function alphaOver(fg: Rgb, alpha: number, bg: Rgb): Rgb {
    return [
      Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
      Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
      Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
    ];
  }

  function contrastRatio(c1: Rgb, c2: Rgb): number {
    const lum = ([r, g, b]: Rgb) => 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
    const l1 = lum(c1);
    const l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  const parsedBlocks: Array<{ sel: string; vars: Record<string, string> }> = [];
  const cleanCss = TOKENS.replace(/\/\*[\s\S]*?\*\//g, '');
  const ruleRe = /([^{}]+)\{([^{}]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRe.exec(cleanCss)) !== null) {
    const sel = match[1].trim();
    if (!sel.startsWith('.vg') || sel.includes('.vg-exam')) continue;
    const vars: Record<string, string> = {};
    for (const decl of match[2].split(';')) {
      const idx = decl.indexOf(':');
      if (idx < 0) continue;
      const k = decl.slice(0, idx).trim();
      const v = decl.slice(idx + 1).trim();
      if (k.startsWith('--')) vars[k] = v;
    }
    parsedBlocks.push({ sel, vars });
  }

  function resolveTheme(ctx: Record<string, string>) {
    const matched = parsedBlocks
      .map((b, idx) => {
        const parts = b.sel.match(/\[data-(\w+)=['"]([^'"]+)['"]\]/g) ?? [];
        for (const p of parts) {
          const m = p.match(/\[data-(\w+)=['"]([^'"]+)['"]\]/);
          if (m && ctx[m[1]] !== m[2]) return null;
        }
        return { ...b, spec: parts.length, idx };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.spec - b.spec || a.idx - b.idx);

    const raw: Record<string, string> = {};
    for (const b of matched) Object.assign(raw, b.vars);

    const splitTopLevelArgs = (expr: string): string[] => {
      const parts: string[] = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < expr.length; i += 1) {
        const ch = expr[i];
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        else if (ch === ',' && depth === 0) {
          parts.push(expr.slice(start, i).trim());
          start = i + 1;
        }
      }
      parts.push(expr.slice(start).trim());
      return parts.filter(Boolean);
    };

    const resolveStops = (val: string, depth = 0): Rgb[] => {
      if (depth > 12) throw new Error(`Color cycle: ${val}`);
      const s = val.trim();
      if (s.startsWith('var(')) {
        const inner = splitTopLevelArgs(s.slice(4, -1));
        const name = inner[0];
        if (raw[name]) return resolveStops(raw[name], depth + 1);
        if (inner[1]) return resolveStops(inner.slice(1).join(','), depth + 1);
        throw new Error(`Unresolved var: ${name}`);
      }
      if (s.startsWith('linear-gradient(') && s.endsWith(')')) {
        const args = splitTopLevelArgs(s.slice('linear-gradient('.length, -1));
        const stops = /^(\d+deg|to\s)/i.test(args[0] ?? '') ? args.slice(1) : args;
        return stops.flatMap((stop) => resolveStops(stop, depth + 1));
      }
      return [resolve(s, depth)];
    };

    const resolve = (val: string, depth = 0): Rgb => {
      if (depth > 12) throw new Error(`Color cycle: ${val}`);
      const s = val.trim();
      if (s.startsWith('var(')) {
        const inner = splitTopLevelArgs(s.slice(4, -1));
        const name = inner[0];
        if (raw[name]) return resolve(raw[name], depth + 1);
        if (inner[1]) return resolve(inner.slice(1).join(','), depth + 1);
        throw new Error(`Unresolved var: ${name}`);
      }
      if (s.startsWith('#')) return hexToRgb(s);
      const rgba = s.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
      if (rgba) {
        const c: Rgb = [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])];
        const a = rgba[4] !== undefined ? Number(rgba[4]) : 1;
        return a < 1 ? alphaOver(c, a, resolve('var(--bg1)', depth + 1)) : c;
      }
      const cm = s.match(/^color-mix\(in (srgb|oklch),\s*(.+?)\s+(\d+)%,\s*(.+)\)$/);
      if (cm) {
        const c1 = resolve(cm[2], depth + 1);
        const p1 = Number(cm[3]);
        const p2 = 100 - p1;
        if (cm[4].trim() === 'transparent') return alphaOver(c1, p1 / 100, resolve('var(--bg1)', depth + 1));
        const c2 = resolve(cm[4], depth + 1);
        return cm[1] === 'oklch' ? mixOklch(c1, p1, c2, p2) : mixRgb(c1, p1, c2, p2);
      }
      throw new Error(`Unsupported color expression: ${s}`);
    };

    return { resolve, resolveStops };
  }

  it.each(
    VOYAGE_PRESETS.flatMap((preset) =>
      VOYAGE_MODES.map((mode) => [preset.id, mode, preset.style, preset.tone] as const),
    ),
  )('%s x %s (%s/%s) 满足文字、按钮、语义色对比度与表面阶梯门槛', (theme, mode, style, tone) => {
    const { resolve, resolveStops } = resolveTheme({ theme, mode, style, tone });
    const bg1 = resolve('var(--bg1)');
    const bg2 = resolve('var(--bg2)');
    const bg3 = resolve('var(--bg3)');

    // 正文 / 次级文字 / 弱文字
    expect(contrastRatio(resolve('var(--fg)'), bg1)).toBeGreaterThanOrEqual(7.0);
    expect(contrastRatio(resolve('var(--fg2)'), bg1)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(resolve('var(--fg3)'), bg1)).toBeGreaterThanOrEqual(4.5);

    // 主按钮全部渐变色标与 Logo 对比度
    const fillInk = resolve('var(--fill-ink)');
    const fillStops = resolveStops('var(--fill-grad)');
    expect(fillStops.length).toBeGreaterThan(0);
    for (const stop of fillStops) {
      expect(contrastRatio(fillInk, stop)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio(resolve('var(--acc-ink)'), resolve('var(--acc)'))).toBeGreaterThanOrEqual(4.5);

    // 控件 hover 阶梯 (bg2 -> bg3 必须有可分辨变化)
    expect(contrastRatio(bg2, bg3)).toBeGreaterThanOrEqual(1.05);

    // 语义色徽章对比度 (github 为 evolve 逐值保真基准, 保留其既有 Primer 实测值)
    const semanticFloor = theme === 'github' ? 4.1 : 4.5;
    expect(contrastRatio(resolve('var(--ok-fg)'), resolve('var(--ok-bg)'))).toBeGreaterThanOrEqual(semanticFloor);
    expect(contrastRatio(resolve('var(--warn-fg)'), resolve('var(--warn-bg)'))).toBeGreaterThanOrEqual(semanticFloor);
    expect(contrastRatio(resolve('var(--red-fg)'), resolve('var(--red-bg)'))).toBeGreaterThanOrEqual(semanticFloor);
  });
});
