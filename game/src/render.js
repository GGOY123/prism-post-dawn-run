// Canvas rendering: dawn sky, floating islands, storm-beast sprites, cards.
// Everything is drawn from code — no external assets, fonts or images.
import { STAGE_W, STAGE_H, PALETTE, COLOR_HEX, COLOR_DARK, SPECTRUM } from './config.js';
import { cardStats } from './cards.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
export function wrapText(ctx, str, x, y, maxW, size, color, lineH = size * 1.25) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, 'center', '600'));
  return lines.length * lineH;
}

export function drawSky(ctx, t, dark = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  g.addColorStop(0, dark ? '#14122b' : PALETTE.skyTop);
  g.addColorStop(0.45, dark ? '#3a2b52' : PALETTE.skyMid);
  g.addColorStop(0.78, dark ? '#7a4a63' : PALETTE.skyLow);
  g.addColorStop(1, dark ? '#4a3350' : '#ffe9c4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  // Sun with rays
  const sx = 640; const sy = 470;
  const sunG = ctx.createRadialGradient(sx, sy, 10, sx, sy, 260);
  sunG.addColorStop(0, 'rgba(255,243,196,0.95)');
  sunG.addColorStop(0.35, 'rgba(255,214,140,0.55)');
  sunG.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(sx - 280, sy - 280, 560, 560);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
  // Spectrum arc over the sun
  SPECTRUM.forEach((color, i) => {
    ctx.strokeStyle = COLOR_HEX[color];
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(sx, sy, 150 + i * 11, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
  // Drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 173 + t * (6 + i)) % (STAGE_W + 240)) - 120;
    const cy = 60 + (i * 67) % 300;
    drawCloud(ctx, cx, cy, 0.7 + (i % 3) * 0.35);
  }
  // Distant islands
  drawIsland(ctx, 150, 430, 130, t);
  drawIsland(ctx, 1130, 400, 160, t + 2);
  drawIsland(ctx, 1010, 560, 90, t + 4);
  drawIsland(ctx, 250, 590, 100, t + 1);
}
function drawCloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 34 * s, y + 6 * s, 34 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 36 * s, y + 6 * s, 38 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}
export function drawIsland(ctx, x, y, w, t) {
  const bob = Math.sin(t * 0.8 + x) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w * 0.18, w * 0.55);
  ctx.lineTo(0, w * 0.72); ctx.lineTo(-w * 0.22, w * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.island;
  ctx.beginPath(); ctx.ellipse(0, 0, w / 2, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.islandDark;
  ctx.beginPath(); ctx.ellipse(0, 3, w / 2, w * 0.10, 0, 0, Math.PI); ctx.fill();
  // Little tree + mailbox
  ctx.strokeStyle = '#5a4232'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-w * 0.28, -4); ctx.lineTo(-w * 0.28, -34); ctx.stroke();
  ctx.fillStyle = '#2fa84f';
  ctx.beginPath(); ctx.arc(-w * 0.28, -46, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63b2e';
  roundRect(ctx, w * 0.22, -26, 26, 20, 4); ctx.fill();
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, w * 0.22 + 4, -22, 18, 5, 2); ctx.fill();
  ctx.restore();
}

// The courier hero, drawn big on the left of combat.
export function drawCourier(ctx, x, y, t, hurt = 0) {
  const bob = Math.sin(t * 2.2) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  if (hurt > 0) ctx.translate(-hurt * 8, 0);
  drawIsland(ctx, 0, 92, 210, t);
  // Scarf flowing
  ctx.fillStyle = '#f07d1a';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.quadraticCurveTo(-70, -46 + Math.sin(t * 5) * 8, -96, -28 + Math.sin(t * 5 + 1) * 10);
  ctx.quadraticCurveTo(-60, -30, -10, -36);
  ctx.closePath(); ctx.fill();
  // Coat
  ctx.fillStyle = '#2470d8';
  ctx.beginPath();
  ctx.moveTo(-26, 70); ctx.quadraticCurveTo(-34, -20, -16, -48);
  ctx.lineTo(18, -48); ctx.quadraticCurveTo(34, -16, 28, 70);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(-4, -48, 8, 118);
  // Satchel with letters
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, 16, 6, 44, 36, 6); ctx.fill();
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, 24, -4, 30, 18, 3); ctx.fill();
  text(ctx, '✉️', 39, 6, 15, '#e63b2e');
  // Head + cap
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -68, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath(); ctx.arc(0, -76, 25, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-25, -78, 58, 7);
  ctx.fillStyle = '#23203a';
  ctx.beginPath(); ctx.arc(9, -66, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#23203a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(6, -56, 7, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // Prism staff
  ctx.strokeStyle = '#6b5a4e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(44, 66); ctx.lineTo(58, -66); ctx.stroke();
  SPECTRUM.forEach((color, i) => {
    ctx.fillStyle = COLOR_HEX[color];
    ctx.save();
    ctx.translate(60, -84);
    ctx.rotate((i / SPECTRUM.length) * Math.PI * 2 + t * 0.7);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(9, -26); ctx.lineTo(-9, -26);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

// Storm-beast sprites: one silhouette family per kind.
export function drawEnemySprite(ctx, enemy, x, y, t, scale = 1) {
  const bob = Math.sin(t * 2 + x * 0.01) * 5;
  const lunge = enemy.lunge > 0 ? -enemy.lunge * 46 : 0;
  ctx.save();
  ctx.translate(x + lunge, y + bob);
  ctx.scale(scale, scale);
  drawIsland(ctx, 0, 86, 190, t + x);
  const c = enemy.color;
  const dark = '#23203a';
  ctx.fillStyle = c;
  const s = enemy.sprite;
  if (s === 'roc' || s === 'crow' || s === 'kite') {
    const flap = Math.sin(t * 6 + x) * 16;
    ctx.beginPath(); // wings
    ctx.moveTo(0, -10); ctx.quadraticCurveTo(-86, -52 - flap, -104, -6 - flap);
    ctx.quadraticCurveTo(-52, 6, 0, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.quadraticCurveTo(86, -52 - flap, 104, -6 - flap);
    ctx.quadraticCurveTo(52, 6, 0, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 6, 34, 44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -42, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5b921';
    ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(-34, -30); ctx.lineTo(-8, -24); ctx.closePath(); ctx.fill();
    if (s === 'roc') { // lightning crest
      ctx.strokeStyle = '#f2d13d'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(4, -62); ctx.lineTo(-6, -84); ctx.lineTo(8, -82); ctx.lineTo(-2, -104); ctx.stroke();
    }
  } else if (s === 'hound') {
    ctx.beginPath(); ctx.ellipse(0, 18, 58, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-52, -16, 28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-84, -4, 22, 13, 0.4, 0, Math.PI * 2); ctx.fill(); // snout
    ctx.beginPath(); ctx.moveTo(-64, -38); ctx.lineTo(-52, -68); ctx.lineTo(-38, -40); ctx.closePath(); ctx.fill(); // ear
    ctx.strokeStyle = c; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(54, 6); ctx.quadraticCurveTo(88, -18 + Math.sin(t * 7) * 8, 92, -40); ctx.stroke();
    ctx.lineWidth = 13;
    for (const lx of [-36, -12, 26, 46]) { ctx.beginPath(); ctx.moveTo(lx, 40); ctx.lineTo(lx, 76); ctx.stroke(); }
    ctx.fillStyle = 'rgba(91,141,217,0.8)'; // rain drops
    for (let i = 0; i < 7; i++) {
      const dx = -70 + i * 22; const dy = -70 + ((t * 90 + i * 31) % 90);
      ctx.beginPath(); ctx.ellipse(dx, dy, 3, 8, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s === 'golem' || s === 'turtle') {
    ctx.beginPath(); ctx.ellipse(0, 16, 62, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-40 + i * 20, -12 + (i % 2) * 22, 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(s === 'turtle' ? -58 : 0, s === 'turtle' ? 6 : -52, 24, 0, Math.PI * 2); ctx.fill();
    if (s === 'golem') {
      ctx.fillRect(-84, -24, 30, 74); ctx.fillRect(54, -24, 30, 74); // arms
      ctx.fillStyle = '#eaf6ff';
      for (let i = 0; i < 4; i++) { // hail spikes
        ctx.beginPath();
        ctx.moveTo(-36 + i * 24, -44); ctx.lineTo(-28 + i * 24, -78); ctx.lineTo(-18 + i * 24, -44);
        ctx.closePath(); ctx.fill();
      }
    }
  } else if (s === 'eel' || s === 'serpent') {
    ctx.strokeStyle = c; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(56, 70);
    ctx.quadraticCurveTo(-30, 44, -16, -6 + Math.sin(t * 3) * 8);
    ctx.quadraticCurveTo(-4, -44, -44, -52);
    ctx.stroke();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(-52, -52, 24, 0, Math.PI * 2); ctx.fill();
    if (s === 'eel') {
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const yy = -30 + i * 34;
        ctx.beginPath(); ctx.moveTo(6, yy); ctx.lineTo(-8, yy + 14); ctx.lineTo(6, yy + 14); ctx.lineTo(-6, yy + 30); ctx.stroke();
      }
    }
  } else if (s === 'jelly' || s === 'sprite' || s === 'imp') {
    ctx.globalAlpha = s === 'jelly' ? 0.88 : 1;
    ctx.beginPath(); ctx.arc(0, -18, 46, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -16, 46, 20, 0, 0, Math.PI); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const tx = -36 + i * 15;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.quadraticCurveTo(tx + Math.sin(t * 4 + i) * 10, 34, tx + Math.sin(t * 4 + i + 1) * 14, 66);
      ctx.stroke();
    }
    if (s === 'imp') { // horns + grin
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-30, -52); ctx.lineTo(-44, -82); ctx.lineTo(-14, -60); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(30, -52); ctx.lineTo(44, -82); ctx.lineTo(14, -60); ctx.closePath(); ctx.fill();
    }
  } else if (s === 'witch') {
    ctx.beginPath();
    ctx.moveTo(-44, 76); ctx.quadraticCurveTo(-30, -30, 0, -44);
    ctx.quadraticCurveTo(30, -30, 44, 76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8d8f5';
    ctx.beginPath(); ctx.arc(0, -52, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark; // pointed hat
    ctx.beginPath(); ctx.moveTo(-38, -64); ctx.lineTo(6, -128); ctx.lineTo(34, -64); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -62, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6b5a4e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(48, 70); ctx.lineTo(62, -52); ctx.stroke();
    ctx.fillStyle = '#b8a8e8';
    ctx.beginPath(); ctx.arc(64, -62, 13, 0, Math.PI * 2); ctx.fill();
  } else { // boss: The Long Night
    ctx.fillStyle = '#23203a';
    ctx.beginPath();
    ctx.moveTo(-86, 80);
    ctx.quadraticCurveTo(-96, -70, -40, -104);
    ctx.quadraticCurveTo(0, -132, 44, -102);
    ctx.quadraticCurveTo(98, -64, 86, 80);
    ctx.quadraticCurveTo(40, 58, 0, 80);
    ctx.quadraticCurveTo(-44, 58, -86, 80);
    ctx.closePath(); ctx.fill();
    // Crescent moon crown
    ctx.fillStyle = '#f5e6b8';
    ctx.beginPath(); ctx.arc(0, -118, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#23203a';
    ctx.beginPath(); ctx.arc(14, -126, 26, 0, Math.PI * 2); ctx.fill();
    // Stars in the cloak
    ctx.fillStyle = '#fff3c4';
    for (let i = 0; i < 16; i++) {
      const sx2 = -70 + ((i * 47) % 140); const sy2 = -70 + ((i * 61) % 130);
      const tw = 1.6 + Math.sin(t * 3 + i * 2) * 1.1;
      ctx.beginPath(); ctx.arc(sx2, sy2, tw, 0, Math.PI * 2); ctx.fill();
    }
    // Long arms
    ctx.strokeStyle = '#23203a'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-72, -30); ctx.quadraticCurveTo(-128, 6, -118, 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(72, -30); ctx.quadraticCurveTo(128, 6, 118, 52); ctx.stroke();
  }
  // Eyes (angry, readable)
  if (s !== 'boss') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-13, -30, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -30, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(-15, -29, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -29, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -42); ctx.lineTo(-6, -36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -42); ctx.lineTo(6, -36); ctx.stroke();
  } else {
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.ellipse(-22, -66, 11, 6, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, -66, 11, 6, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  if (enemy.flash > 0) {
    ctx.globalAlpha = enemy.flash * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -6, 72, 84, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// One card, drawn at (x,y) top-left with size w x h. Returns nothing.
export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const stats = cardStats(inst);
  const color = COLOR_HEX[stats.color];
  const dark = COLOR_DARK[stats.color];
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(20,16,40,0.45)';
  ctx.shadowBlur = opts.glow ? 26 : 10;
  ctx.shadowOffsetY = 5;
  if (opts.glow) ctx.shadowColor = color;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = PALETTE.paper;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // Color band + frame
  roundRect(ctx, x, y, w, h * 0.30, 14);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillRect(x, y + h * 0.30 - 14, w, 14);
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? '#fff' : dark;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  if (stats.rarity === 'rare') {
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
    roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 11); ctx.stroke();
  }
  // Cost orb
  ctx.fillStyle = PALETTE.energy;
  ctx.beginPath(); ctx.arc(x + 24, y + 24, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6503'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, stats.cost >= 99 ? '—' : String(opts.cost ?? stats.cost), x + 24, y + 25, 24, '#23203a');
  // Name + glyph art
  const nameSize = w > 170 ? 19 : 15;
  text(ctx, stats.name, x + w / 2 + 12, y + 24, nameSize, '#ffffff');
  text(ctx, stats.glyph, x + w / 2, y + h * 0.47, w * 0.34, color);
  text(ctx, `${stats.type.toUpperCase()} · ${stats.color}`, x + w / 2, y + h * 0.62, 12, '#8a8296');
  wrapText(ctx, stats.text, x + w / 2, y + h * 0.70, w - 22, w > 150 ? 16 : 14, PALETTE.ink, 19);
  if (opts.unplayable) {
    ctx.fillStyle = 'rgba(35,32,58,0.45)';
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
  }
  ctx.restore();
}

export function drawButton(ctx, x, y, w, h, label, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,16,40,0.4)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.color || PALETTE.gold;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(35,32,58,0.35)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 21, opts.textColor || '#23203a');
  ctx.restore();
}

export function drawPanel(ctx, x, y, w, h, light = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,16,40,0.35)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = light ? PALETTE.panelLight : PALETTE.panel;
  ctx.fill();
  ctx.restore();
}
