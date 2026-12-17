// Draws a magazine page (from the content JSON) onto a fixed-size canvas, then
// exposes it as a three.js texture. Layout uses a 12-column grid.
import * as THREE from "three";
import type { Issue, Page } from "@/content/issues";

export const PW = 1200;
export const PH = 1600;
const M = 96; // outer margin
const GUT = 24;
const CW = PW - M * 2;
const COL = (CW - GUT * 11) / 12;
const colX = (c: number) => M + c * (COL + GUT);
const span = (n: number) => n * COL + (n - 1) * GUT;

const F = {
  head: '"Bodoni Moda", "Playfair Display", Didot, serif',
  body: '"Source Serif 4", Georgia, serif',
  sans: '"DM Sans", system-ui, sans-serif',
};
const INK = "#1c1a17";
const SOFT = "#5d574e";
const PAPER = "#f5f0e6";
const ACCENT = "#a8361f";
const WHITE = "#fbf8f2";

export type Hotspot = { x: number; y: number; w: number; h: number; page: number };

type Ctx = CanvasRenderingContext2D;
type Imgs = Record<string, HTMLImageElement | undefined>;

// ---------- assets ----------
const imgCache = new Map<string, Promise<HTMLImageElement | undefined>>();
function loadImg(url: string) {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => res(img);
      img.onerror = () => res(undefined);
      img.src = url;
    });
    imgCache.set(url, p);
  }
  return p;
}
let fontsP: Promise<unknown> | null = null;
export function ensureFonts() {
  if (!fontsP) {
    const specs = [
      `700 80px ${F.head}`,
      `italic 400 80px ${F.head}`,
      `400 40px ${F.head}`,
      `400 26px ${F.body}`,
      `italic 400 26px ${F.body}`,
      `600 26px ${F.body}`,
      `500 18px ${F.sans}`,
      `700 18px ${F.sans}`,
      `italic 400 60px "Playfair Display"`,
    ];
    fontsP = Promise.race([
      Promise.all(specs.map((s) => document.fonts.load(s).catch(() => null))),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  }
  return fontsP;
}
let grain: HTMLCanvasElement | null = null;
function grainCanvas() {
  if (grain) return grain;
  grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const g = grain.getContext("2d")!;
  const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 90;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return grain;
}

// ---------- drawing helpers ----------
function cover(ctx: Ctx, img: HTMLImageElement | undefined, x: number, y: number, w: number, h: number, half?: "left" | "right") {
  if (!img) {
    ctx.fillStyle = "#d9d2c4";
    ctx.fillRect(x, y, w, h);
    return;
  }
  const tw = half ? w * 2 : w;
  const s = Math.max(tw / img.width, h / img.height);
  const sw = tw / s, sh = h / s;
  let sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  let dw = sw;
  if (half) {
    dw = sw / 2;
    if (half === "right") sx += dw;
  }
  ctx.drawImage(img, sx, sy, dw, sh, x, y, w, h);
}
function wrap(ctx: Ctx, text: string, maxW: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function textBlock(ctx: Ctx, text: string, x: number, y: number, maxW: number, lh: number, font: string, color: string, maxLines = 99) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  const lines = wrap(ctx, text, maxW).slice(0, maxLines);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}
function caps(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, weight = 700, spacing = 3, align: CanvasTextAlign = "left") {
  ctx.font = `${weight} ${size}px ${F.sans}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  // letterSpacing is supported on modern canvas
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
  ctx.fillText(text.toUpperCase(), x, y);
  (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
  ctx.textAlign = "left";
}
function endMark(ctx: Ctx, x: number, y: number, size: number) {
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x, y - size, size, size);
}

type Para = { text: string; font?: string; color?: string; gap?: number; noIndent?: boolean };
type Rect = { x: number; y: number; w: number; h: number };
/** Flows paragraphs through rects in order, justified, with optional drop cap and end mark. */
function flow(ctx: Ctx, paras: Para[], rects: Rect[], opts: { font: string; lh: number; dropCap?: boolean | undefined; end?: boolean | undefined; color?: string }) {
  let ri = 0;
  let y = rects[0]!.y + opts.lh;
  let firstPara = true;
  let dcLines = 0, dcW = 0;
  for (let pi = 0; pi < paras.length; pi++) {
    const p = paras[pi]!;
    const font = p.font ?? opts.font;
    ctx.font = font;
    ctx.fillStyle = p.color ?? opts.color ?? INK;
    if (!firstPara && p.gap) y += p.gap;
    let words = p.text.split(/\s+/);
    if (opts.dropCap && firstPara) {
      const w0 = words[0] ?? "";
      const letter = w0[0] ?? "";
      words[0] = w0.slice(1);
      ctx.font = `700 ${opts.lh * 3.1}px ${F.head}`;
      ctx.fillStyle = ACCENT;
      dcW = ctx.measureText(letter).width + 14;
      ctx.fillText(letter, rects[ri]!.x - 2, y + opts.lh * 2 - 2);
      dcLines = 3;
      ctx.font = font;
      ctx.fillStyle = p.color ?? opts.color ?? INK;
    }
    const indent = !firstPara && !p.noIndent && !p.gap ? 30 : 0;
    let lineStart = true;
    while (words.length) {
      if (ri >= rects.length) return;
      const r = rects[ri]!;
      if (y > r.y + r.h) {
        ri++;
        if (ri >= rects.length) return;
        y = rects[ri]!.y + opts.lh;
        continue;
      }
      const off = (dcLines > 0 ? dcW : 0) + (lineStart ? indent : 0);
      const maxW = r.w - off;
      const line: string[] = [];
      while (words.length) {
        const t = [...line, words[0]!].join(" ");
        if (ctx.measureText(t).width > maxW && line.length) break;
        line.push(words.shift()!);
      }
      const last = words.length === 0;
      if (!last && line.length > 1) {
        const tw = line.reduce((a, w) => a + ctx.measureText(w).width, 0);
        const gap = (maxW - tw) / (line.length - 1);
        let x = r.x + off;
        for (const w of line) {
          ctx.fillText(w, x, y);
          x += ctx.measureText(w).width + gap;
        }
      } else {
        const t = line.join(" ");
        ctx.fillText(t, r.x + off, y);
        if (last && opts.end && pi === paras.length - 1) endMark(ctx, r.x + off + ctx.measureText(t).width + 10, y - 3, 15);
      }
      y += opts.lh;
      if (dcLines > 0) dcLines--;
      lineStart = false;
    }
    firstPara = false;
  }
}
function credit(ctx: Ctx, text: string | undefined, x: number, y: number, color = SOFT, align: CanvasTextAlign = "left") {
  if (!text) return;
  caps(ctx, text, x, y, 13, color, 500, 1.5, align);
}
function captionLine(ctx: Ctx, cap: string | undefined, cred: string | undefined, x: number, y: number, w: number) {
  let yy = y;
  if (cap) yy = textBlock(ctx, cap, x, y, w, 26, `italic 400 19px ${F.body}`, SOFT, 3);
  if (cred) credit(ctx, cred, x, yy + 4);
}
function pullQuote(ctx: Ctx, q: string, r: Rect) {
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y + 10);
  ctx.lineTo(r.x + r.w, r.y + 10);
  ctx.moveTo(r.x, r.y + r.h - 10);
  ctx.lineTo(r.x + r.w, r.y + r.h - 10);
  ctx.stroke();
  ctx.font = `italic 400 46px ${F.head}`;
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  const lines = wrap(ctx, `“${q}”`, r.w - 80);
  const lh = 58;
  const y0 = r.y + r.h / 2 - ((lines.length - 1) * lh) / 2 + 15;
  lines.forEach((l, i) => ctx.fillText(l, r.x + r.w / 2, y0 + i * lh));
  ctx.textAlign = "left";
}

const BODY = `400 25px ${F.body}`;
const LH = 37;

function columns(n: number, top: number, bottom: number, band?: { y: number; h: number }): Rect[] {
  const cols = 12 / n;
  const rects: Rect[] = [];
  for (let c = 0; c < n; c++) {
    const x = colX(c * cols), w = span(cols);
    if (band) {
      rects.push({ x, y: top, w, h: band.y - top - LH });
      rects.push({ x, y: band.y + band.h, w, h: bottom - band.y - band.h });
    } else rects.push({ x, y: top, w, h: bottom - top });
  }
  return rects;
}

// ---------- page templates ----------
function folio(ctx: Ctx, num: number, page: Page, issue: Issue, light = false) {
  const left = num % 2 === 0;
  const c = light ? WHITE : SOFT;
  const y = PH - 52;
  ctx.font = `600 17px ${F.sans}`;
  ctx.fillStyle = light ? WHITE : INK;
  ctx.textAlign = left ? "left" : "right";
  ctx.fillText(String(num), left ? M : PW - M, y);
  ctx.textAlign = "left";
  const label = `${issue.masthead} · ${issue.date}`;
  caps(ctx, label, left ? M + 44 : PW - M - 44, y, 13, c, 500, 2, left ? "left" : "right");
  if (page.section && !light) {
    caps(ctx, page.section, left ? M : PW - M, 60, 13, c, 600, 2.5, left ? "left" : "right");
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(M, 74, CW, 1);
  }
}

function drawCover(ctx: Ctx, p: Page, issue: Issue) {
  ctx.fillStyle = "#8b202b";
  ctx.fillRect(0, 0, PW, PH);
  // Uneven dye and faded fibers give the crimson binding an antique finish.
  for (let i = 0; i < 90; i++) {
    const x = ((i * 379) % PW);
    const y = ((i * 613) % PH);
    const radius = 70 + (i % 7) * 26;
    const dye = ctx.createRadialGradient(x, y, 0, x, y, radius);
    dye.addColorStop(0, i % 3 === 0 ? "rgba(228,157,112,0.07)" : "rgba(49,8,19,0.09)");
    dye.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = dye;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  // Interlaced threads retain a fine, tactile woven-cloth surface.
  for (let y = 0; y < PH; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? "rgba(234,147,116,0.12)" : "rgba(54,9,24,0.17)";
    ctx.fillRect(0, y, PW, 2);
  }
  for (let x = 0; x < PW; x += 6) {
    ctx.fillStyle = "rgba(243,178,132,0.14)";
    ctx.fillRect(x, 0, 1, PH);
    for (let y = (x % 12 === 0 ? 0 : 6); y < PH; y += 12) {
      ctx.fillStyle = "rgba(245,185,146,0.16)";
      ctx.fillRect(x, y, 3, 2);
    }
  }
  const g = ctx.createLinearGradient(0, 0, PW, PH);
  g.addColorStop(0, "rgba(250,183,137,0.12)");
  g.addColorStop(0.5, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(39,4,15,0.32)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PW, PH);
  ctx.strokeStyle = "rgba(224,159,113,0.13)";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, PW - 10, PH - 10);
  const heading = p.title ?? issue.masthead;
  if (heading) {
    ctx.font = `700 128px ${F.head}`;
    ctx.fillStyle = WHITE;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "-4px";
    ctx.fillText(heading, PW / 2, PH / 2, PW - 160);
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
}
function drawAd(ctx: Ctx, p: Page, im: Imgs) {
  cover(ctx, im[p.image!], 0, 0, PW, PH);
  const g = ctx.createLinearGradient(0, PH * 0.55, 0, PH);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.65)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PW, PH);
  caps(ctx, "Advertisement", PW / 2, 50, 12, "rgba(255,255,255,0.7)", 500, 3, "center");
  caps(ctx, p.brand ?? "", PW / 2, PH - 230, 54, WHITE, 700, 16, "center");
  ctx.font = `italic 400 42px ${F.head}`;
  ctx.fillStyle = WHITE;
  ctx.textAlign = "center";
  ctx.fillText(p.tagline ?? "", PW / 2, PH - 160);
  ctx.font = `400 19px ${F.sans}`;
  ctx.fillText(p.smallprint ?? "", PW / 2, PH - 100);
  ctx.textAlign = "left";
}
function drawToc(ctx: Ctx, p: Page, im: Imgs, hot: Hotspot[]) {
  ctx.font = `700 120px ${F.head}`;
  ctx.fillStyle = INK;
  ctx.fillText("Contents", M - 6, 230);
  caps(ctx, p.title ?? "", M, 280, 16, ACCENT, 700, 4);
  let y = 350;
  const w = span(7);
  for (const e of p.entries ?? []) {
    ctx.font = `700 54px ${F.head}`;
    ctx.fillStyle = ACCENT;
    ctx.fillText(String(e.page).padStart(2, "0"), M, y + 50);
    caps(ctx, e.section, M + 110, y + 14, 13, SOFT, 600, 2.5);
    ctx.font = `600 32px ${F.body}`;
    ctx.fillStyle = INK;
    ctx.fillText(e.title, M + 110, y + 52);
    textBlock(ctx, e.dek, M + 110, y + 84, w - 110, 26, `italic 400 20px ${F.body}`, SOFT, 1);
    hot.push({ x: M - 10, y: y - 14, w: w + 20, h: 118, page: e.page });
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(M, y + 112, w, 1);
    y += 126;
  }
  const ix = colX(8);
  cover(ctx, im[p.image!], ix, 350, span(4), 860);
  captionLine(ctx, p.caption, undefined, ix, 1250, span(4));
}
function drawLetter(ctx: Ctx, p: Page, im: Imgs) {
  caps(ctx, p.section ?? "", M, 160, 16, ACCENT, 700, 4);
  textBlock(ctx, p.title ?? "", M, 260, span(7), 96, `700 92px ${F.head}`, INK, 2);
  cover(ctx, im[p.portrait!], colX(8), 130, span(4), 400);
  flow(ctx, (p.paragraphs ?? []).map((t) => ({ text: t })), columns(2, 560, 1310), { font: `400 26px ${F.body}`, lh: 39, dropCap: true });
  ctx.font = `italic 400 64px "Playfair Display", serif`;
  ctx.fillStyle = INK;
  ctx.fillText(p.signature ?? "", colX(6), 1400);
  caps(ctx, `${p.name}, ${p.role}`, colX(6), 1450, 14, SOFT, 600, 2.5);
}
function drawNews(ctx: Ctx, p: Page, im: Imgs) {
  textBlock(ctx, p.title ?? "", M, 200, CW, 90, `700 86px ${F.head}`, INK);
  const items = p.items ?? [];
  const w = span(6);
  items.forEach((it, i) => {
    const x = colX((i % 2) * 6);
    const y = 290 + Math.floor(i / 2) * 330;
    ctx.fillStyle = INK;
    ctx.fillRect(x, y, w, 3);
    const yy = textBlock(ctx, it.headline ?? "", x, y + 56, w, 42, `700 36px ${F.head}`, INK, 2);
    textBlock(ctx, it.body, x, yy + 12, w, 34, `400 23px ${F.body}`, INK, 6);
  });
  cover(ctx, im[p.image!], M, 970, CW, 420);
  captionLine(ctx, p.caption, p.credit, M, 1428, CW);
}
function drawTrends(ctx: Ctx, p: Page, im: Imgs) {
  textBlock(ctx, p.title ?? "", M, 200, CW, 90, `700 86px ${F.head}`, INK);
  const w = span(4);
  (p.items ?? []).forEach((it, i) => {
    const x = colX((i % 3) * 4);
    const y = 270 + Math.floor(i / 3) * 600;
    cover(ctx, it.image ? im[it.image] : undefined, x, y, w, 330);
    caps(ctx, String(i + 1).padStart(2, "0"), x, y + 375, 14, ACCENT, 700, 2);
    const yy = textBlock(ctx, it.title ?? "", x, y + 420, w, 38, `600 30px ${F.body}`, INK, 2);
    textBlock(ctx, it.body, x, yy + 6, w, 30, `400 21px ${F.body}`, SOFT, 4);
  });
}
function drawOpener(ctx: Ctx, p: Page, im: Imgs) {
  cover(ctx, im[p.image!], 0, 0, PW, PH);
  const g = ctx.createLinearGradient(0, PH * 0.35, 0, PH);
  g.addColorStop(0, "rgba(12,10,8,0)");
  g.addColorStop(1, "rgba(12,10,8,0.85)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PW, PH);
  caps(ctx, p.kicker ?? "", M, PH - 640, 16, "#f2b9a3", 700, 4);
  const y = textBlock(ctx, p.title ?? "", M - 4, PH - 530, CW, 136, `700 138px ${F.head}`, WHITE, 3);
  const y2 = textBlock(ctx, p.dek ?? "", M, y + 20, span(9), 46, `italic 400 34px ${F.body}`, WHITE, 4);
  caps(ctx, p.byline ?? "", M, y2 + 40, 14, WHITE, 600, 2);
  credit(ctx, p.credit, PW - M, 60, "rgba(255,255,255,0.75)", "right");
}
function drawBody(ctx: Ctx, p: Page, im: Imgs) {
  let top = 110;
  if (p.image) {
    cover(ctx, im[p.image], M, 110, CW, 560);
    captionLine(ctx, p.caption, p.credit, M, 710, CW);
    top = 780;
  }
  const bottom = PH - 110;
  const band = p.pullQuote ? { y: top + (bottom - top) * 0.42, h: 260 } : undefined;
  if (band) pullQuote(ctx, p.pullQuote!, { x: M, y: band.y, w: CW, h: band.h });
  flow(ctx, (p.paragraphs ?? []).map((t) => ({ text: t })), columns(3, top, bottom, band), { font: BODY, lh: LH, dropCap: p.dropCap, end: p.end });
}
function drawPhoto(ctx: Ctx, p: Page, im: Imgs) {
  cover(ctx, im[p.image!], 0, 0, PW, PH, p.half);
  if (p.caption) {
    ctx.fillStyle = "rgba(245,240,230,0.92)";
    const w = 520;
    const x = p.half === "left" ? M : PW - M - w;
    ctx.fillRect(x, PH - 250, w, 170);
    captionLine(ctx, p.caption, p.credit, x + 24, PH - 210, w - 48);
  }
  if (p.title) {
    ctx.font = `italic 400 96px ${F.head}`;
    ctx.fillStyle = WHITE;
    ctx.fillText(p.title, M, 220, CW);
    caps(ctx, p.section ?? "", M, 110, 15, WHITE, 700, 4);
  }
}
function drawInterviewOpener(ctx: Ctx, p: Page, im: Imgs) {
  const iw = colX(6) - GUT / 2;
  cover(ctx, im[p.portrait!], 0, 0, iw, PH);
  credit(ctx, p.credit, 30, PH - 30, WHITE);
  const x = colX(7), w = span(5);
  caps(ctx, p.section ?? "", x, 250, 16, ACCENT, 700, 4);
  let y = textBlock(ctx, p.title ?? "", x, 380, w, 112, `700 110px ${F.head}`, INK, 2);
  y = textBlock(ctx, p.dek ?? "", x, y + 20, w, 46, `italic 400 34px ${F.head}`, INK, 4);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x, y + 30, 80, 3);
  textBlock(ctx, p.intro ?? "", x, y + 100, w, 38, `400 25px ${F.body}`, INK, 20);
}
function drawQa(ctx: Ctx, p: Page, im: Imgs) {
  let top = 110;
  if (p.image) {
    cover(ctx, im[p.image], M, 110, CW, 500);
    captionLine(ctx, p.caption, p.credit, M, 650, CW);
    top = 720;
  }
  const bottom = PH - 110;
  const band = p.pullQuote ? { y: top + (bottom - top) * 0.5, h: 260 } : undefined;
  if (band) pullQuote(ctx, p.pullQuote!, { x: M, y: band.y, w: CW, h: band.h });
  const paras: Para[] = [];
  for (const { q, a } of p.qa ?? []) {
    paras.push({ text: q, font: `700 22px ${F.sans}`, color: ACCENT, gap: 22 });
    paras.push({ text: a, noIndent: true });
  }
  flow(ctx, paras, columns(2, top, bottom, band), { font: BODY, lh: LH, end: p.end });
}
function drawListings(ctx: Ctx, p: Page, im: Imgs) {
  textBlock(ctx, p.title ?? "", M, 200, CW, 90, `700 86px ${F.head}`, INK);
  let top = 270;
  if (p.image) {
    cover(ctx, im[p.image], M, 260, CW, 480);
    captionLine(ctx, p.caption, undefined, M, 780, CW);
    top = 830;
  }
  const items = p.items ?? [];
  const rows = Math.ceil(items.length / 2);
  const rh = (PH - 130 - top) / rows;
  const w = span(6);
  items.forEach((it, i) => {
    const x = colX((i % 2) * 6);
    const y = top + Math.floor(i / 2) * rh;
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(x, y, w, 1);
    caps(ctx, it.category ?? "", x, y + 36, 13, ACCENT, 700, 3);
    const yy = textBlock(ctx, it.title ?? "", x, y + 80, w, 40, `700 34px ${F.head}`, INK, 1);
    caps(ctx, it.meta ?? "", x, yy, 13, SOFT, 500, 1.5);
    textBlock(ctx, it.body, x, yy + 38, w, 31, `400 22px ${F.body}`, INK, 3);
  });
}
function drawColumn(ctx: Ctx, p: Page) {
  caps(ctx, p.section ?? "", M, 170, 16, ACCENT, 700, 4);
  const y = textBlock(ctx, p.title ?? "", M, 270, span(10), 96, `700 90px ${F.head}`, INK, 2);
  caps(ctx, p.byline ?? "", M, y + 10, 14, SOFT, 600, 2.5);
  flow(ctx, (p.paragraphs ?? []).map((t) => ({ text: t })), columns(2, y + 60, PH - 110), {
    font: `400 27px ${F.body}`,
    lh: 41,
    dropCap: true,
    end: p.end,
  });
}

/** Draws a page and returns clickable hotspots in canvas pixels. */
export function drawPage(ctx: Ctx, page: Page, num: number, issue: Issue, im: Imgs): Hotspot[] {
  const hot: Hotspot[] = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, PW, PH);
  const fullBleed = ["cover", "ad", "photo", "feature-opener"].includes(page.type);
  switch (page.type) {
    case "cover": drawCover(ctx, page, issue); break;
    case "ad": drawAd(ctx, page, im); break;
    case "toc": drawToc(ctx, page, im, hot); break;
    case "letter": drawLetter(ctx, page, im); break;
    case "news": drawNews(ctx, page, im); break;
    case "trends": drawTrends(ctx, page, im); break;
    case "feature-opener": drawOpener(ctx, page, im); break;
    case "body": drawBody(ctx, page, im); break;
    case "photo": drawPhoto(ctx, page, im); break;
    case "interview-opener": drawInterviewOpener(ctx, page, im); break;
    case "qa": drawQa(ctx, page, im); break;
    case "listings": drawListings(ctx, page, im); break;
    case "column": drawColumn(ctx, page); break;
  }
  if (page.type !== "cover" && page.type !== "ad") folio(ctx, num, page, issue, fullBleed);
  // paper grain
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = page.type === "cover" ? 0.05 : 0.11;
  ctx.fillStyle = ctx.createPattern(grainCanvas(), "repeat")!;
  ctx.fillRect(0, 0, PW, PH);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  // gutter shadow (spine side)
  const isOuterCover = num === 1 || num === issue.pages.length;
  if (!isOuterCover) {
    const left = num % 2 === 0; // left pages have spine on their right edge
    const gx = left ? PW - 90 : 0;
    const g = ctx.createLinearGradient(left ? PW : 0, 0, left ? PW - 90 : 90, 0);
    g.addColorStop(0, "rgba(0,0,0,0.32)");
    g.addColorStop(0.35, "rgba(0,0,0,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(gx, 0, 90, PH);
  }
  return hot;
}

export function pageImages(p: Page): string[] {
  const urls = [p.image, p.portrait, ...(p.items ?? []).map((i) => i.image)];
  return urls.filter((u): u is string => !!u);
}

export type PageTex = { texture: THREE.CanvasTexture; hotspots: Hotspot[]; dispose: () => void };

/** Creates a texture for a page; redraws once fonts and images are ready. */
export function createPageTexture(issue: Issue, num: number, mirror: boolean, anisotropy: number): PageTex {
  const page = issue.pages[num - 1]!;
  const canvas = document.createElement("canvas");
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  if (mirror) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = -1;
    texture.offset.x = 1;
  }
  const result: PageTex = { texture, hotspots: [], dispose: () => texture.dispose() };
  let alive = true;
  result.dispose = () => {
    alive = false;
    texture.dispose();
  };
  const imgs: Imgs = {};
  result.hotspots = drawPage(ctx, page, num, issue, imgs);
  texture.needsUpdate = true;
  const urls = pageImages(page);
  Promise.all([ensureFonts(), ...urls.map((u) => loadImg(u).then((im) => (imgs[u] = im)))]).then(() => {
    if (!alive) return;
    result.hotspots = drawPage(ctx, page, num, issue, imgs);
    texture.needsUpdate = true;
  });
  return result;
}
