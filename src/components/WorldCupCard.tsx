import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface WorldCupCardProps {
  name: string;
  companyName: string;
  avatarUrl?: string | null;
}

type Format = "square" | "horizontal";

const FORMATS: Record<Format, { w: number; h: number }> = {
  square: { w: 1080, h: 1080 },
  horizontal: { w: 1200, h: 627 },
};

// Brazil-inspired palette
const C = {
  greenDark: "#013220",
  greenDeep: "#024D2C",
  greenMid: "#009C3B",
  greenBright: "#1FB85A",
  greenGlow: "#5BE38A",
  yellow: "#FFDF00",
  yellowDeep: "#E5A100",
  yellowLight: "#FFEC6E",
  gold: "#FFD56B",
  goldDark: "#A66F00",
  white: "#FFFFFF",
  ink: "#001A0E",
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

// Deterministic pseudo-random based on seed
const mulberry32 = (seed: number) => {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// === DECORATIVE DRAWING HELPERS ===

const drawStadiumBackground = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  // Base deep green gradient (Brazil dark green field)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, C.greenDark);
  bg.addColorStop(0.45, C.greenDeep);
  bg.addColorStop(1, "#001508");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top stadium light cones
  const cone1 = ctx.createRadialGradient(w * 0.18, -h * 0.15, 0, w * 0.18, -h * 0.15, h * 0.85);
  cone1.addColorStop(0, "rgba(255, 223, 0, 0.45)");
  cone1.addColorStop(0.4, "rgba(255, 223, 0, 0.12)");
  cone1.addColorStop(1, "rgba(255, 223, 0, 0)");
  ctx.fillStyle = cone1;
  ctx.fillRect(0, 0, w, h);

  const cone2 = ctx.createRadialGradient(w * 0.82, -h * 0.1, 0, w * 0.82, -h * 0.1, h * 0.85);
  cone2.addColorStop(0, "rgba(91, 227, 138, 0.4)");
  cone2.addColorStop(0.4, "rgba(31, 184, 90, 0.12)");
  cone2.addColorStop(1, "rgba(0, 156, 59, 0)");
  ctx.fillStyle = cone2;
  ctx.fillRect(0, 0, w, h);

  // Center bottom green glow (field)
  const fieldGlow = ctx.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, h * 0.7);
  fieldGlow.addColorStop(0, "rgba(31, 184, 90, 0.55)");
  fieldGlow.addColorStop(1, "rgba(31, 184, 90, 0)");
  ctx.fillStyle = fieldGlow;
  ctx.fillRect(0, 0, w, h);

  // Subtle field lines (perspective grid)
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  // Horizontal "field stripes"
  for (let i = 0; i < 8; i++) {
    const y = h * 0.55 + i * (h * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Vanishing-point verticals
  const vpX = w / 2;
  const vpY = h * 0.5;
  for (let i = -6; i <= 6; i++) {
    if (i === 0) continue;
    const xBottom = vpX + i * (w * 0.18);
    ctx.beginPath();
    ctx.moveTo(vpX, vpY);
    ctx.lineTo(xBottom, h);
    ctx.stroke();
  }
  ctx.restore();
};

const drawConfetti = (ctx: CanvasRenderingContext2D, w: number, h: number, count: number, seed: number) => {
  const rand = mulberry32(seed);
  const palette = [C.yellow, C.greenBright, C.white, C.gold, C.greenGlow];
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const size = 4 + rand() * 10;
    const rot = rand() * Math.PI * 2;
    const color = palette[Math.floor(rand() * palette.length)];
    const opacity = 0.35 + rand() * 0.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    // Rectangle confetti
    if (rand() > 0.4) {
      ctx.fillRect(-size / 2, -size / 4, size, size / 2);
    } else {
      // Tiny circle (particle)
      ctx.beginPath();
      ctx.arc(0, 0, size / 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
};

const drawSparkles = (ctx: CanvasRenderingContext2D, w: number, h: number, count: number, seed: number) => {
  const rand = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.7;
    const r = 1 + rand() * 2.5;
    ctx.globalAlpha = 0.4 + rand() * 0.5;
    ctx.fillStyle = rand() > 0.5 ? C.yellow : C.white;
    ctx.shadowColor = C.yellow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

const drawTrophy = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) => {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;

  // Glow behind
  ctx.shadowColor = C.yellow;
  ctx.shadowBlur = 25;

  const grad = ctx.createLinearGradient(0, -50 * s, 0, 50 * s);
  grad.addColorStop(0, C.yellowLight);
  grad.addColorStop(0.5, C.yellow);
  grad.addColorStop(1, C.yellowDeep);
  ctx.fillStyle = grad;

  // Cup body
  ctx.beginPath();
  ctx.moveTo(-30 * s, -45 * s);
  ctx.lineTo(30 * s, -45 * s);
  ctx.lineTo(25 * s, 5 * s);
  ctx.quadraticCurveTo(0, 20 * s, -25 * s, 5 * s);
  ctx.closePath();
  ctx.fill();

  // Handles
  ctx.lineWidth = 5 * s;
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.arc(-35 * s, -25 * s, 12 * s, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(35 * s, -25 * s, 12 * s, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();

  // Stem
  ctx.fillRect(-5 * s, 5 * s, 10 * s, 18 * s);
  // Base
  ctx.fillRect(-22 * s, 23 * s, 44 * s, 8 * s);
  ctx.fillRect(-28 * s, 31 * s, 56 * s, 6 * s);

  // Shine highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.beginPath();
  ctx.ellipse(-12 * s, -25 * s, 4 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
};

const drawSoccerBall = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) => {
  ctx.save();
  ctx.translate(cx, cy);
  const r = size / 2;
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 15;

  // White ball
  ctx.fillStyle = C.white;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Pentagon pattern (simplified)
  ctx.shadowBlur = 0;
  ctx.fillStyle = C.ink;
  // Center pentagon
  const pent = (cx2: number, cy2: number, rad: number, rot = 0) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5 - Math.PI / 2;
      const x = cx2 + Math.cos(a) * rad;
      const y = cy2 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };
  pent(0, 0, r * 0.28);

  // Surrounding pentagons (5 around)
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.62;
    const py = Math.sin(a) * r * 0.62;
    pent(px, py, r * 0.16, a + Math.PI);
  }

  // Outline
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Highlight
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.18, r * 0.1, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
};

const drawStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string) => {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.shadowColor = C.yellow;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

// Rounded rect helper
const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

// Hexagon avatar frame helper
const hexPath = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
};

// === MAIN DRAW ===
const drawCard = async (
  canvas: HTMLCanvasElement,
  format: Format,
  data: { name: string; companyName: string; avatarUrl?: string | null }
) => {
  const { w, h } = FORMATS[format];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isSquare = format === "square";

  // 1) Stadium background
  drawStadiumBackground(ctx, w, h);

  // 2) Sparkles & confetti layer (background)
  drawSparkles(ctx, w, h, isSquare ? 60 : 50, 42);
  drawConfetti(ctx, w, h, isSquare ? 45 : 40, 7);

  // 3) Outer gold border frame
  const pad = Math.round(w * 0.022);
  const borderGrad = ctx.createLinearGradient(0, 0, w, h);
  borderGrad.addColorStop(0, C.gold);
  borderGrad.addColorStop(0.5, C.yellow);
  borderGrad.addColorStop(1, C.goldDark);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  // Inner thin line
  ctx.strokeStyle = "rgba(255, 223, 0, 0.4)";
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 14, pad + 14, w - (pad + 14) * 2, h - (pad + 14) * 2);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // === TOP: COPA DO MUNDO 2026 ===
  const topY = isSquare ? h * 0.085 : h * 0.13;

  // Stars row
  const starR = w * 0.012;
  const starGap = w * 0.04;
  for (let i = -2; i <= 2; i++) {
    drawStar(ctx, w / 2 + i * starGap, topY - w * 0.035, starR, C.yellow);
  }

  // Title text
  ctx.fillStyle = C.yellow;
  ctx.font = `900 ${Math.round(w * 0.042)}px Inter, system-ui, sans-serif`;
  ctx.shadowColor = "rgba(255, 223, 0, 0.7)";
  ctx.shadowBlur = 20;
  ctx.fillText("COPA DO MUNDO 2026", w / 2, topY);
  ctx.shadowBlur = 0;

  // Decorative double underline
  const lineW = w * 0.18;
  ctx.strokeStyle = C.yellow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - lineW, topY + w * 0.028);
  ctx.lineTo(w / 2 + lineW, topY + w * 0.028);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 223, 0, 0.4)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w / 2 - lineW * 0.7, topY + w * 0.034);
  ctx.lineTo(w / 2 + lineW * 0.7, topY + w * 0.034);
  ctx.stroke();

  // === AVATAR ===
  // Larger and more prominent
  const avatarR = isSquare ? Math.round(w * 0.19) : Math.round(h * 0.32);
  const avatarX = isSquare ? w / 2 : w * 0.24;
  const avatarY = isSquare ? h * 0.36 : h * 0.55;

  // Outer glow halo
  ctx.save();
  const halo = ctx.createRadialGradient(avatarX, avatarY, avatarR * 0.9, avatarX, avatarY, avatarR * 1.8);
  halo.addColorStop(0, "rgba(255, 223, 0, 0.5)");
  halo.addColorStop(0.5, "rgba(31, 184, 90, 0.25)");
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(avatarX - avatarR * 2, avatarY - avatarR * 2, avatarR * 4, avatarR * 4);
  ctx.restore();

  // Outer hex frame (gold)
  ctx.save();
  ctx.shadowColor = C.yellow;
  ctx.shadowBlur = 30;
  const hexGrad = ctx.createLinearGradient(
    avatarX - avatarR,
    avatarY - avatarR,
    avatarX + avatarR,
    avatarY + avatarR
  );
  hexGrad.addColorStop(0, C.yellowLight);
  hexGrad.addColorStop(0.5, C.yellow);
  hexGrad.addColorStop(1, C.goldDark);
  ctx.fillStyle = hexGrad;
  hexPath(ctx, avatarX, avatarY, avatarR + 18);
  ctx.fill();
  ctx.restore();

  // Inner green ring
  ctx.save();
  ctx.fillStyle = C.greenMid;
  hexPath(ctx, avatarX, avatarY, avatarR + 6);
  ctx.fill();
  ctx.restore();

  // Avatar image clipped in hexagon
  ctx.save();
  hexPath(ctx, avatarX, avatarY, avatarR);
  ctx.clip();

  if (data.avatarUrl) {
    try {
      const img = await loadImage(data.avatarUrl);
      const dia = avatarR * 2;
      const scale = Math.max(dia / img.width, dia / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, avatarX - dw / 2, avatarY - dh / 2, dw, dh);
    } catch {
      const fillGrad = ctx.createLinearGradient(
        avatarX - avatarR,
        avatarY - avatarR,
        avatarX + avatarR,
        avatarY + avatarR
      );
      fillGrad.addColorStop(0, C.greenBright);
      fillGrad.addColorStop(1, C.greenDeep);
      ctx.fillStyle = fillGrad;
      ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      ctx.fillStyle = C.white;
      ctx.font = `900 ${Math.round(avatarR * 0.7)}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(getInitials(data.name), avatarX, avatarY);
    }
  } else {
    const fillGrad = ctx.createLinearGradient(
      avatarX - avatarR,
      avatarY - avatarR,
      avatarX + avatarR,
      avatarY + avatarR
    );
    fillGrad.addColorStop(0, C.greenBright);
    fillGrad.addColorStop(1, C.greenDeep);
    ctx.fillStyle = fillGrad;
    ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
    ctx.fillStyle = C.white;
    ctx.font = `900 ${Math.round(avatarR * 0.7)}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(data.name), avatarX, avatarY);
  }
  ctx.restore();

  // Decorative trophy on top-left of avatar (only square)
  if (isSquare) {
    drawTrophy(ctx, avatarX - avatarR - w * 0.04, avatarY - avatarR * 0.5, w * 0.08);
    drawSoccerBall(ctx, avatarX + avatarR + w * 0.04, avatarY + avatarR * 0.4, w * 0.07);
  } else {
    // Horizontal: ball + trophy decorations on sides
    drawTrophy(ctx, w * 0.92, h * 0.25, h * 0.13);
    drawSoccerBall(ctx, w * 0.06, h * 0.85, h * 0.1);
  }

  // === TEXT BLOCK ===
  const textX = isSquare ? w / 2 : w * 0.5;
  const textAlign: CanvasTextAlign = isSquare ? "center" : "left";
  ctx.textAlign = textAlign;

  // "PARTICIPANTE OFICIAL" pill above name
  const pillY = isSquare ? avatarY + avatarR + w * 0.07 : h * 0.33;
  const pillLabel = "PARTICIPANTE OFICIAL";
  ctx.font = `900 ${Math.round(w * 0.022)}px Inter, sans-serif`;
  const pillTextW = ctx.measureText(pillLabel).width;
  const pillPadX = w * 0.025;
  const pillPadY = w * 0.012;
  const pillW = pillTextW + pillPadX * 2;
  const pillH = w * 0.04;
  const pillX = (isSquare ? w / 2 - pillW / 2 : textX) - 0;

  ctx.save();
  ctx.shadowColor = "rgba(255, 223, 0, 0.7)";
  ctx.shadowBlur = 18;
  const pillGrad = ctx.createLinearGradient(pillX, pillY - pillH / 2, pillX + pillW, pillY + pillH / 2);
  pillGrad.addColorStop(0, C.yellow);
  pillGrad.addColorStop(1, C.yellowDeep);
  ctx.fillStyle = pillGrad;
  roundRect(ctx, pillX, pillY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = C.greenDark;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(pillLabel, pillX + pillW / 2, pillY);

  // === Participant name (HUGE, bold, sport feel) ===
  ctx.textAlign = textAlign;
  const nameY = pillY + (isSquare ? w * 0.075 : w * 0.06);
  const nameSize = isSquare ? Math.round(w * 0.07) : Math.round(w * 0.05);

  // Truncate
  ctx.font = `900 ${nameSize}px Inter, system-ui, sans-serif`;
  let displayName = data.name.toUpperCase();
  const maxNameW = isSquare ? w * 0.86 : w * 0.46;
  while (ctx.measureText(displayName).width > maxNameW && displayName.length > 3) {
    displayName = displayName.slice(0, -2);
  }
  if (displayName !== data.name.toUpperCase()) displayName += "…";

  // Shadow stroke for sport energy
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = C.white;
  ctx.fillText(displayName, textX, nameY);
  ctx.restore();

  // Yellow underline accent below name
  const underlineY = nameY + nameSize * 0.6;
  const undW = isSquare ? w * 0.1 : w * 0.08;
  ctx.save();
  ctx.shadowColor = C.yellow;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = C.yellow;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (isSquare) {
    ctx.moveTo(w / 2 - undW, underlineY);
    ctx.lineTo(w / 2 + undW, underlineY);
  } else {
    ctx.moveTo(textX, underlineY);
    ctx.lineTo(textX + undW * 2, underlineY);
  }
  ctx.stroke();
  ctx.restore();

  // === LIGA BANNER (BIG, EYE-CATCHING) ===
  const bannerY = underlineY + (isSquare ? w * 0.07 : w * 0.055);
  const ligaText = `LIGA: ${data.companyName.toUpperCase()}`;
  const ligaSize = isSquare ? Math.round(w * 0.032) : Math.round(w * 0.026);
  ctx.font = `900 ${ligaSize}px Inter, sans-serif`;
  const ligaW = ctx.measureText(ligaText).width;
  // Truncate long company names
  let displayLiga = ligaText;
  const maxLigaW = isSquare ? w * 0.82 : w * 0.45;
  while (ctx.measureText(displayLiga).width > maxLigaW && displayLiga.length > 10) {
    displayLiga = displayLiga.slice(0, -2);
  }
  if (displayLiga !== ligaText) displayLiga += "…";
  const finalLigaW = ctx.measureText(displayLiga).width;

  const bannerPadX = w * 0.035;
  const bannerPadY = w * 0.018;
  const bannerW = finalLigaW + bannerPadX * 2;
  const bannerH = ligaSize + bannerPadY * 2;
  const bannerX = isSquare ? w / 2 - bannerW / 2 : textX;

  // Banner shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;

  // Banner gradient (yellow)
  const banGrad = ctx.createLinearGradient(bannerX, bannerY, bannerX + bannerW, bannerY);
  banGrad.addColorStop(0, C.yellowDeep);
  banGrad.addColorStop(0.5, C.yellow);
  banGrad.addColorStop(1, C.yellowDeep);
  ctx.fillStyle = banGrad;
  roundRect(ctx, bannerX, bannerY, bannerW, bannerH, 8);
  ctx.fill();
  ctx.restore();

  // Banner inner border
  ctx.strokeStyle = "rgba(0, 26, 14, 0.4)";
  ctx.lineWidth = 2;
  roundRect(ctx, bannerX + 4, bannerY + 4, bannerW - 8, bannerH - 8, 6);
  ctx.stroke();

  // Banner text
  ctx.fillStyle = C.greenDark;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(displayLiga, bannerX + bannerW / 2, bannerY + bannerH / 2);

  // Tiny stars on banner edges
  drawStar(ctx, bannerX + 18, bannerY + bannerH / 2, 6, C.greenDark);
  drawStar(ctx, bannerX + bannerW - 18, bannerY + bannerH / 2, 6, C.greenDark);

  // === BOTTOM: brand discreet ===
  const brandY = h - pad - Math.round(w * 0.028);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.font = `600 ${Math.round(w * 0.018)}px Inter, sans-serif`;
  ctx.fillText("palpitando.com.br", w / 2, brandY);

  // Tiny green dots
  ctx.fillStyle = "rgba(255, 223, 0, 0.7)";
  ctx.beginPath();
  ctx.arc(w / 2 - 100, brandY, 2.5, 0, Math.PI * 2);
  ctx.arc(w / 2 + 100, brandY, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Final foreground sparkles to add depth
  drawSparkles(ctx, w, h, 25, 99);
};

const WorldCupCard = ({ name, companyName, avatarUrl }: WorldCupCardProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<Format>("square");
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);

  const generate = useCallback(async () => {
    if (!canvasRef.current) return;
    setGenerating(true);
    try {
      await drawCard(canvasRef.current, format, { name, companyName, avatarUrl });
      setGenerated(true);
    } catch (err) {
      console.error("[WorldCupCard] erro ao gerar:", err);
      toast.error("Erro ao gerar o card. Tente novamente.");
    } finally {
      setGenerating(false);
    }
  }, [format, name, companyName, avatarUrl]);

  useEffect(() => {
    generate();
  }, [generate]);

  const handleDownload = () => {
    if (!canvasRef.current || !generated) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.download = `card-copa-2026-${safeName}-${format}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Card baixado!");
    }, "image/png");
  };

  if (!name || !companyName) {
    return (
      <p className="text-sm text-muted-foreground">
        Para gerar seu card, é necessário ter nome e empresa cadastrados.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs value={format} onValueChange={(v) => setFormat(v as Format)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="square">Quadrado 1080×1080</TabsTrigger>
          <TabsTrigger value="horizontal">Horizontal 1200×627</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="rounded-lg border bg-muted/30 p-3 sm:p-4 flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          className="max-w-full h-auto rounded-md shadow-lg"
          style={{
            aspectRatio: format === "square" ? "1 / 1" : "1200 / 627",
            maxHeight: 480,
          }}
          aria-label="Pré-visualização do card da Copa do Mundo 2026"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} variant="outline" disabled={generating}>
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Gerando...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Gerar card
            </>
          )}
        </Button>
        <Button onClick={handleDownload} disabled={!generated || generating}>
          <Download className="h-4 w-4" /> Baixar imagem
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Compartilhe no LinkedIn para mostrar que você está na disputa! O card é gerado
        localmente no seu navegador com seus dados reais.
      </p>
    </div>
  );
};

export default WorldCupCard;
