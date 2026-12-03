// news-image-20261203 — "Sum up 3 December's world news in one image"
// A newspaper front page for THURSDAY 3 DECEMBER 2026, drawn 100% procedurally:
// software canvas (typed arrays), a hand-typed 5x7 bitmap font, simple geometric
// pictograms, and a hand-written PNG encoder. No embedded image data, no network,
// no image files read. Two runs write byte-identical output (no time, no random).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- canvas ----
const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

const PAPER: [number, number, number] = [248, 244, 233];
const INK: [number, number, number] = [18, 18, 18];
const RED: [number, number, number] = [178, 34, 34];
const GOLD: [number, number, number] = [196, 148, 44];
const BLUE: [number, number, number] = [38, 84, 138];
const GREY: [number, number, number] = [120, 116, 104];
const LIGHT: [number, number, number] = [232, 226, 210];
const WHITE: [number, number, number] = [255, 255, 255];

function fill(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function setPixel(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}

function border(x: number, y: number, w: number, h: number, t: number, c: [number, number, number]): void {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: [number, number, number]): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPixel(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, t: number, c: [number, number, number]): void {
  for (let i = 0; i < t; i++) line(x0, y0 + i, x1, y1 + i, c);
}

function circle(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPixel(cx + x, cy + y, c);
}

function circleOutline(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let a = 0; a < 360; a++) {
    const rad = (a * Math.PI) / 180;
    setPixel(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
    setPixel(Math.round(cx + (r - 1) * Math.cos(rad)), Math.round(cy + (r - 1) * Math.sin(rad)), c);
  }
}

// ------------------------------------------------------- bitmap font 5x7 ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00000", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "'": ["00100", "00100", "00000", "00000", "00000", "00000", "00000"],
  ":": ["00000", "00100", "00000", "00000", "00100", "00000", "00000"],
  ";": ["00000", "00100", "00000", "00000", "00100", "00100", "01000"],
  "%": ["11001", "11010", "00100", "01011", "10011", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "+": ["00000", "00000", "00100", "01110", "00100", "00000", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawChar(ch: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  const g = FONT[ch] || FONT["?"];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (g[r][col] === "1")
        rect(x + col * scale, y + r * scale, scale, scale, c);
}

function drawText(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  for (let i = 0; i < s.length; i++) drawChar(s[i], x + i * 6 * scale, y, scale, c);
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: [number, number, number]): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

function drawBlock(s: string, x: number, y: number, maxW: number, scale: number, lh: number, c: [number, number, number]): number {
  const maxChars = Math.max(1, Math.floor((maxW + scale) / (6 * scale)));
  const lines = wrap(s, maxChars);
  for (let i = 0; i < lines.length; i++) drawText(lines[i], x, y + i * lh, scale, c);
  return lines.length * lh;
}

// ------------------------------------------------------------- PNG encoder ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --------------------------------------------------------------- pictograms ----
function picBuffett(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  // portrait bust: head and shoulders, a memorial silhouette
  circle(x + 90, y + 36, 20, INK);
  rect(x + 62, y + 60, 56, 12, INK);
  rect(x + 56, y + 72, 68, h - 72 - 10, INK);
  // gold coin with $, kept on its own — no rising bars
  circle(x + w - 62, y + 52, 30, GOLD);
  circleOutline(x + w - 62, y + 52, 30, INK);
  drawText("$", x + w - 72, y + 34, 5, INK);
  drawText("96", x + 22, y + 12, 3, RED);
}

function picKim(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  // hall with columns
  rect(x + 30, y + 58, w - 60, 8, INK);
  rect(x + 30, y + 66, w - 60, 6, RED);
  for (let i = 0; i < 5; i++) rect(x + 42 + i * 46, y + 72, 10, h - 72 - 14, INK);
  rect(x + 30, y + h - 14, w - 60, 8, INK);
  // two flags
  line(x + 46, y + 12, x + 46, y + 58, INK);
  rect(x + 46, y + 12, 44, 22, RED);
  drawText("*", x + 52, y + 14, 2, WHITE);
  line(x + w - 46, y + 12, x + w - 46, y + 58, INK);
  rect(x + w - 90, y + 12, 44, 22, BLUE);
  drawText("*", x + w - 84, y + 14, 2, WHITE);
}

function picKyiv(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  // damaged building: three towers with a broken, stepped roofline
  rect(x + 30, y + 40, 55, h - 40 - 12, INK); // left tower, tall
  rect(x + 85, y + 58, 45, h - 58 - 12, INK); // middle tower, sheared off
  rect(x + 130, y + 46, 55, h - 46 - 12, INK); // right tower
  // lit windows, distinct on each tower
  for (let r = 0; r < 2; r++)
    for (let c2 = 0; c2 < 2; c2++) rect(x + 40 + c2 * 22, y + 52 + r * 22, 12, 10, GOLD);
  rect(x + 100, y + 66, 12, 10, GOLD);
  rect(x + 100, y + 80, 12, 10, GOLD);
  for (let r = 0; r < 2; r++)
    for (let c2 = 0; c2 < 2; c2++) rect(x + 140 + c2 * 22, y + 58 + r * 20, 12, 10, GOLD);
  // red crack running down the sheared middle tower
  thickLine(x + 107, y + 58, x + 98, y + 78, 3, RED);
  thickLine(x + 98, y + 78, x + 108, y + 96, 3, RED);
  // smoke curling up from the break
  circle(x + 107, y + 46, 6, GREY);
  circle(x + 118, y + 34, 8, GREY);
  circle(x + 110, y + 20, 6, GREY);
  // warning triangle
  const tx = x + w - 78;
  const ty = y + 14;
  line(tx, ty + 34, tx + 20, ty, RED);
  line(tx + 20, ty, tx + 40, ty + 34, RED);
  line(tx, ty + 34, tx + 40, ty + 34, RED);
  drawText("!", tx + 15, ty + 12, 2, RED);
}

function picQuake(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  drawText("7.5", x + 14, y + 10, 4, RED);
  // waves
  for (let r = 0; r < 3; r++) {
    const yy = y + 62 + r * 24;
    for (let xx = x + 10; xx < x + w - 10; xx += 4) {
      const off = Math.round(6 * Math.sin((xx - x) / 14 + r));
      setPixel(xx, yy + off, BLUE);
      setPixel(xx, yy + off + 1, BLUE);
    }
  }
}

function picBoat(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  // hull
  for (let r = 0; r < 18; r++) rect(x + 22 + r, y + 52 + r, w - 44 - 2 * r, 2, INK);
  line(x + 60, y + 52, x + 60, y + 20, INK);
  rect(x + 60, y + 20, 34, 20, RED);
  // waves
  for (let r = 0; r < 2; r++) {
    const yy = y + 96 + r * 18;
    for (let xx = x + 10; xx < x + w - 10; xx += 4) {
      const off = Math.round(5 * Math.sin((xx - x) / 12 + r));
      setPixel(xx, yy + off, BLUE);
      setPixel(xx, yy + off + 1, BLUE);
    }
  }
}

function picCapitol(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  const cx = x + Math.floor(w / 2);
  const baseY = y + 56;
  // flag pole and flag above the dome
  line(cx, y + 4, cx, y + 22, INK);
  rect(cx, y + 4, 16, 10, RED);
  // dome shell: two outline arcs (open, light inside) with ribs
  for (let a = 180; a <= 360; a++) {
    const rad = (a * Math.PI) / 180;
    for (const r of [34, 33]) {
      setPixel(Math.round(cx + r * Math.cos(rad)), Math.round(baseY + r * Math.sin(rad)), INK);
    }
  }
  line(cx, y + 24, cx - 24, baseY, INK);
  line(cx, y + 24, cx, baseY, INK);
  line(cx, y + 24, cx + 24, baseY, INK);
  // drum under the dome
  rect(cx - 26, baseY, 52, 8, INK);
  // entablature, columns, base
  rect(x + 26, y + 64, w - 52, 6, INK);
  for (let i = 0; i < 5; i++) rect(x + 38 + i * 24, y + 70, 8, h - 70 - 14, INK);
  rect(x + 26, y + h - 14, w - 52, 8, INK);
}

function picFilm(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  // camera body
  rect(x + 18, y + 46, w - 36, 56, INK);
  circle(x + w / 2 + 8, y + 74, 20, GOLD);
  circleOutline(x + w / 2 + 8, y + 74, 20, WHITE);
  circle(x + w / 2 + 8, y + 74, 9, INK);
  // film reel on top
  circle(x + 34, y + 30, 14, BLUE);
  circle(x + w - 34, y + 30, 14, BLUE);
  drawText("93", x + w - 52, y + 108, 2, RED);
  // star
  drawText("*", x + w - 30, y + 8, 3, GOLD);
}

// ------------------------------------------------------------------ layout ----
fill(PAPER);
border(14, 14, W - 28, H - 28, 4, INK);
border(24, 24, W - 48, H - 48, 1, INK);

// Masthead
drawTextCentered("THE WORLD TODAY", W / 2, 44, 8, INK);
rect(60, 128, W - 120, 3, INK);
drawTextCentered("THE DAY IN THE WORLD - IN ONE PAGE", W / 2, 140, 2, GREY);

// Date band — the day, prominent
rect(26, 164, W - 52, 46, RED);
drawTextCentered("THURSDAY 3 DECEMBER 2026", W / 2, 178, 4, WHITE);

// Lead stories — three columns
const colX = [26, 348, 670];
const colW = 310;
const leadY = 226;

function lead(i: number, tag: string, head: string, body: string, pic: (x: number, y: number, w: number, h: number) => void): void {
  const x = colX[i];
  let y = leadY;
  rect(x, y, textWidth(tag, 2) + 16, 24, RED);
  drawText(tag, x + 8, y + 5, 2, WHITE);
  y += 34;
  y += drawBlock(head, x, y, colW, 3, 24, INK);
  y += 8;
  pic(x, y, colW, 108);
  y += 126;
  drawBlock(body, x, y, colW, 2, 16, INK);
  // column divider
  if (i < 2) rect(x + colW + 6, leadY, 1, 308, GREY);
}

lead(0, "BUSINESS", "BUFFETT DIES AGED 96", "LEGENDARY INVESTOR AND BERKSHIRE HATHAWAY CHAIRMAN. TRIBUTES FROM OBAMA, CLINTON AND WORLD LEADERS.", picBuffett);
lead(1, "ASIA", "KIM IN BEIJING FOR FIRST STATE VISIT", "MEETS XI JINPING AS BOTH PLEDGE CLOSER TIES BETWEEN CHINA AND NORTH KOREA.", picKim);
lead(2, "EUROPE", "STRIKES KILL ABOUT 25 IN UKRAINE", "GERMAN EMBASSY IN KYIV DAMAGED, OPERA HOUSE HIT. RUBIO WARNS THE WAR RISKS SPREADING.", picKyiv);

rect(26, 542, W - 52, 3, INK);

// Grid — four more stories
function cell(x: number, y: number, w: number, h: number, tag: string, head: string, body: string, pic: (x: number, y: number, w: number, h: number) => void): void {
  border(x, y, w, h, 1, GREY);
  pic(x + 10, y + 10, 132, h - 20);
  const tx = x + 152;
  rect(tx, y + 12, textWidth(tag, 2) + 14, 22, INK);
  drawText(tag, tx + 7, y + 16, 2, WHITE);
  let ty = y + 42;
  ty += drawBlock(head, tx, ty, w - 164, 3, 24, INK);
  ty += 6;
  drawBlock(body, tx, ty, w - 164, 2, 15, INK);
}

const gw = 478;
const gh = 160;
cell(26, 560, gw, gh, "DISASTER", "7.5 QUAKE OFF ALASKA", "MAGNITUDE 7.5 EARTHQUAKE OFF THE ALEUTIAN ISLANDS. TSUNAMI WARNING ISSUED.", picQuake);
cell(520, 560, gw, gh, "AFRICA", "AT LEAST 224 FEARED DEAD AT SEA", "BOAT CAPSIZES OFF MAURITANIA. MIGRANTS FEARED DEAD.", picBoat);
cell(26, 728, gw, gh, "US POLITICS", "EPSTEIN FILES BILL PASSED", "US CONGRESS PASSES THE EPSTEIN FILES BILL. IT NOW HEADS TO PRESIDENT TRUMP.", picCapitol);
cell(520, 728, gw, gh, "CULTURE", "MICHAEL CAINE DIES AGED 93", "LEGENDARY BRITISH ACTOR DIES AGED 93.", picFilm);

// Footer — the rest of the day
rect(26, 900, W - 52, 3, INK);
drawText("ALSO:", 26, 916, 2, RED);
drawBlock(
  "PENTAGON CONFIRMS CHINA TESTED AN IN-ORBIT SPACE WEAPON IN OCTOBER. INDIA PASSES DELIMITATION AND WOMENS RESERVATION BILLS. SOUTH AFRICA: 122 BODIES FOUND IN CAPE TOWN FUNERAL-PARLOUR FRAUD PROBE.",
  26,
  934,
  W - 140,
  2,
  16,
  INK,
);
drawTextCentered("REPORTS OF THURSDAY 3 DECEMBER 2026", W / 2, 984, 2, GREY);

// ------------------------------------------------------------------- output ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());
