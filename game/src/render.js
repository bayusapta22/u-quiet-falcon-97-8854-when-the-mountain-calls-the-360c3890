// Drawing only: the world's state and the current screen in, pixels out. The 78 by 36 pass
// is drawn as monospace ASCII on the left; the right panel names the seed, the region (1 to 9),
// the quest, the true clue and the gear, and carries the message log and the credits line, all
// readable when the frame is shrunk to a contact sheet.
import { FIELD, FONT, FONT_UI, PALETTE, QUESTS, REGIONS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ENCOUNTER = 'encounter';

const MAP_X = 12;
const MAP_Y = 14;
const CELL_W = 9.6;
const CELL_H = 19;
const PANEL_X = 800;
const PANEL_W = 468;
const LINE = 22;

function colorFor(ch) {
  switch (ch) {
    case '#': return PALETTE.wall;
    case '^': return PALETTE.peak;
    case '.': return PALETTE.trail;
    case ',': return PALETTE.grass;
    case 'T': return PALETTE.pine;
    case '~': return PALETTE.stream;
    case '=': return PALETTE.crevasse;
    case '*': return PALETTE.scree;
    case ' ': return '#2e3442';
    case '>': return PALETTE.gold;
    default: return PALETTE.text;
  }
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font) {
    context.font = `${size}px ${font || FONT_UI}`;
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  /** Wrap a line to the panel's width, in characters. */
  function wrap(value, width) {
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > width && line !== '') {
        lines.push(line);
        line = word;
      } else {
        line = (line + ' ' + word).trim();
      }
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  function drawMap(state) {
    context.fillStyle = PALETTE.map;
    context.fillRect(0, 0, PANEL_X - 12, FIELD.height);
    context.font = `16px ${FONT}`;
    context.textAlign = 'left';
    context.textBaseline = 'top';
    const p = state.player;
    for (let y = 0; y < state.grid.length; y += 1) {
      for (let x = 0; x < state.grid[y].length; x += 1) {
        const ch = state.grid[y][x];
        context.fillStyle = colorFor(ch);
        context.fillText(ch === ' ' ? '.' : ch, MAP_X + x * CELL_W, MAP_Y + y * CELL_H);
      }
    }
    // What stands on the ground: gear, rations, the quest's goal, creatures, the stalker.
    for (const g of state.gear) {
      if (g.taken) continue;
      context.fillStyle = PALETTE.gear;
      context.fillText(g.letter, MAP_X + g.x * CELL_W, MAP_Y + g.y * CELL_H);
    }
    for (const r of state.rations) {
      if (r.taken) continue;
      context.fillStyle = PALETTE.gold;
      context.fillText('!', MAP_X + r.x * CELL_W, MAP_Y + r.y * CELL_H);
    }
    if (state.phase === 'seek' && state.goal) {
      context.fillStyle = PALETTE.goal;
      context.fillText(QUESTS[state.quest].goal, MAP_X + state.goal.x * CELL_W, MAP_Y + state.goal.y * CELL_H);
    }
    for (const c of state.creatures) {
      if (!c.alive) continue;
      context.fillStyle = PALETTE.creature;
      context.fillText(c.letter, MAP_X + c.x * CELL_W, MAP_Y + c.y * CELL_H);
    }
    if (state.stalker && state.stalker.alive) {
      context.fillStyle = PALETTE.danger;
      context.fillText(state.stalker.letter, MAP_X + state.stalker.x * CELL_W, MAP_Y + state.stalker.y * CELL_H);
    }
    // The adventurer, bright against the mountain.
    context.fillStyle = PALETTE.player;
    context.font = `bold 16px ${FONT}`;
    context.fillText('@', MAP_X + p.x * CELL_W, MAP_Y + p.y * CELL_H);
    // Region borders, so the nine regions read at a glance.
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    for (let i = 1; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(MAP_X + i * 26 * CELL_W - CELL_W / 2, MAP_Y);
      context.lineTo(MAP_X + i * 26 * CELL_W - CELL_W / 2, MAP_Y + 36 * CELL_H);
      context.stroke();
      context.beginPath();
      context.moveTo(MAP_X, MAP_Y + i * 12 * CELL_H - CELL_H / 2);
      context.lineTo(MAP_X + 78 * CELL_W, MAP_Y + i * 12 * CELL_H - CELL_H / 2);
      context.stroke();
    }
  }

  function drawPanel(state) {
    const x = PANEL_X;
    let y = 26;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, 12, PANEL_W, FIELD.height - 24);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(x, 12, PANEL_W, FIELD.height - 24);
    text('WHEN THE MOUNTAIN CALLS', x + 18, y + 16, 20, PALETTE.text, 'left');
    y += 44;
    const regionIndex = Math.floor(state.player.y / 12) * 3 + Math.floor(state.player.x / 26);
    text(`SEED ${state.seed}`, x + 18, y, 16, PALETTE.muted, 'left');
    text(`REGION ${regionIndex + 1}/9 — ${REGIONS[regionIndex].name.toUpperCase()}`, x + 18, y + LINE, 16, PALETTE.text, 'left');
    y += LINE * 2 + 8;
    text(`QUEST: ${QUESTS[state.quest].verb.toUpperCase()}`, x + 18, y, 16, PALETTE.gold, 'left');
    y += LINE;
    for (const line of wrap(`CLUE: ${state.clue}`, 44)) {
      text(line, x + 18, y, 15, PALETTE.text, 'left');
      y += LINE;
    }
    y += 6;
    const gear = state.player.gear.length === 0 ? 'none yet — find it on the trail' : state.player.gear.join(', ');
    text(`GEAR: ${gear}`, x + 18, y, 15, PALETTE.gear, 'left');
    y += LINE;
    text(`RATIONS: ${state.player.rations}    HP: ${state.player.hp}/20    TURN ${state.turns}`, x + 18, y, 15, PALETTE.text, 'left');
    y += LINE;
    // HP bar.
    context.fillStyle = '#2a3040';
    context.fillRect(x + 18, y + 4, 200, 10);
    context.fillStyle = state.player.hp > 6 ? PALETTE.good : PALETTE.danger;
    context.fillRect(x + 18, y + 4, Math.max(0, (200 * state.player.hp) / 20), 10);
    y += LINE + 10;
    if (state.changed && state.phase === 'return') {
      text('THE PASS HAS CHANGED — head home to Pine Gate!', x + 18, y, 15, PALETTE.danger, 'left');
      y += LINE;
    } else if (state.phase === 'return') {
      text('Quest done — head home to Pine Gate!', x + 18, y, 15, PALETTE.good, 'left');
      y += LINE;
    }
    y += 4;
    context.strokeStyle = PALETTE.panelEdge;
    context.beginPath();
    context.moveTo(x + 18, y);
    context.lineTo(x + PANEL_W - 18, y);
    context.stroke();
    y += 12;
    for (const line of state.log.slice(-6)) {
      for (const piece of wrap(line, 44)) {
        text(piece, x + 18, y, 14, PALETTE.muted, 'left');
        y += 19;
      }
    }
    text('Art: none — pure ASCII. Built for make.fun', x + 18, FIELD.height - 30, 13, PALETTE.muted, 'left');
  }

  function drawOverlay(title, lines, prompt, titleColor) {
    const width = 640;
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(13, 15, 20, 0.88)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 58, 40, titleColor || PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 30, 18, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 20, PALETTE.gold, 'center');
  }

  function drawEncounter(state) {
    const c = state.encounter.creature;
    const lines = [
      `${c.name[0].toUpperCase() + c.name.slice(1)} blocks the trail. Choose:`,
      '',
      `1  FIGHT   — ${Math.round(c.fight * 100)}% to win; lose and it costs 3 HP`,
      `2  SNEAK   — 50% to slip past; spotted costs 2 HP`,
      `3  USE RATION — throw food, it turns away  (${state.player.rations} left)`,
      '4  RETREAT — step back, no harm',
    ];
    drawOverlay('An encounter!', lines, 'Press 1, 2, 3 or 4', PALETTE.danger);
  }

  /** Paint one frame: the map and panel, then a screen overlay where the game is on one. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'top';
    if (screen === SCREEN_TITLE) {
      drawMap(state);
      drawOverlay(
        'WHEN THE MOUNTAIN CALLS',
        [
          `Seed ${state.seed} — ${QUESTS[state.quest].verb}.`,
          state.clue,
          '',
          'Move with arrows, WASD or HJKL — one turn a key.',
          'Bump a creature to face it. Gear opens the way.',
          'Finish the quest, then get back to Pine Gate alive.',
        ],
        'Press Enter to begin',
        PALETTE.text,
      );
      text('Art: none — pure ASCII. Built for make.fun', FIELD.width / 2, FIELD.height - 24, 13, PALETTE.muted, 'center');
      return;
    }
    drawMap(state);
    drawPanel(state);
    if (screen === SCREEN_ENCOUNTER) drawEncounter(state);
    else if (screen === SCREEN_PAUSED) {
      drawOverlay('Paused', ['The mountain waits.'], 'Press P to carry on', PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      if (state.phase === 'done') {
        drawOverlay('HOME TO PINE GATE', [state.outcome, '', `Seed ${state.seed} — ${state.turns} turns.`], 'Press R for a new seed', PALETTE.good);
      } else {
        drawOverlay('THE MOUNTAIN KEEPS YOU', [state.outcome, '', `Seed ${state.seed} — ${state.turns} turns.`], 'Press R for a new seed', PALETTE.danger);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
