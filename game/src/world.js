// The game's rules and state, with no drawing and no browser in it: the seeded pass of nine
// regions, the quest and its true clue, the gear that gates danger, the creatures and their
// encounters, the pass changing on the way back, and death ending the run. step() is one
// keyboard turn; choose() answers an open encounter. Nothing here allocates after createWorld.

import { CREATURES, GEAR, PLAYER_MAX_HP, QUESTS, REGIONS, REGION_COLS, REGION_ROWS } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_MOVE = 1;
export const EVENT_PICKUP = 2;
export const EVENT_ENCOUNTER = 4;
export const EVENT_QUEST = 8;
export const EVENT_CHANGED = 16;
export const EVENT_HURT = 32;
export const EVENT_OVER = 64;
export const EVENT_WIN = 128;

const COLS = 78;
const ROWS = 36;
const START = { x: 2, y: 6 };

function regionIndex(x, y) {
  return Math.floor(y / REGION_ROWS) * 3 + Math.floor(x / REGION_COLS);
}

function regionRect(index) {
  return { x0: (index % 3) * REGION_COLS, y0: Math.floor(index / 3) * REGION_ROWS };
}

function interiorCell(random, index, margin) {
  const r = regionRect(index);
  return {
    x: r.x0 + margin + Math.floor(random() * (REGION_COLS - margin * 2)),
    y: r.y0 + margin + Math.floor(random() * (REGION_ROWS - margin * 2)),
  };
}

export function createWorld(random, seed) {
  const state = {
    seed,
    grid: [],
    gear: [],
    rations: [],
    creatures: [],
    goal: null,
    quest: 0,
    clue: '',
    phase: 'seek',
    changed: false,
    stalker: null,
    player: { x: START.x, y: START.y, hp: PLAYER_MAX_HP, rations: 0, gear: [] },
    encounter: null,
    turns: 0,
    log: [],
    cause: '',
    outcome: '',
  };

  let lastSaid = '';
  let lastCount = 0;
  function say(text) {
    // A repeated warning (the cold, the scree) reads once, with a count, not six times.
    if (text === lastSaid) {
      lastCount += 1;
      state.log[state.log.length - 1] = `${text} (x${lastCount})`;
      return;
    }
    lastSaid = text;
    lastCount = 1;
    state.log.push(text);
    if (state.log.length > 8) state.log.shift();
  }

  function cell(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
    return state.grid[y][x];
  }

  function setCell(x, y, ch) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    state.grid[y][x] = ch;
  }

  function floorCell(index) {
    for (let tries = 0; tries < 200; tries += 1) {
      const c = interiorCell(random, index, 2);
      if (!['#', '^', '='].includes(cell(c.x, c.y))) return c;
    }
    const r = regionRect(index);
    return { x: r.x0 + 3, y: r.y0 + 3 };
  }

  function carvePass(a, b) {
    // A 2-wide gap in the wall shared by two neighbouring regions: the shared wall sits on
    // the right-hand region's west edge (side by side) or the lower region's north edge.
    const ra = regionRect(a);
    const rb = regionRect(b);
    if (ra.y0 === rb.y0) {
      // Side by side: gap in the shared vertical wall.
      const x = rb.x0;
      const y = ra.y0 + 2 + Math.floor(random() * (REGION_ROWS - 4));
      setCell(x, y, '.');
      setCell(x, y + 1, '.');
    } else {
      // One above the other: gap in the shared horizontal wall.
      const y = rb.y0;
      const x = ra.x0 + 2 + Math.floor(random() * (REGION_COLS - 4));
      setCell(x, y, '.');
      setCell(x + 1, y, '.');
    }
  }

  function generate() {
    // Bare ground, then the mountain's outer wall.
    state.grid = [];
    for (let y = 0; y < ROWS; y += 1) {
      const row = [];
      for (let x = 0; x < COLS; x += 1) row.push('.');
      state.grid.push(row);
    }
    for (let x = 0; x < COLS; x += 1) { setCell(x, 0, '#'); setCell(x, ROWS - 1, '#'); }
    for (let y = 0; y < ROWS; y += 1) { setCell(0, y, '#'); setCell(COLS - 1, y, '#'); }
    // Region walls: the grid lines between regions, with a pass carved for each neighbour pair.
    for (let r = 0; r < 9; r += 1) {
      const rect = regionRect(r);
      for (let x = rect.x0; x < rect.x0 + REGION_COLS; x += 1) {
        if (rect.y0 > 0) setCell(x, rect.y0, '#');
      }
      for (let y = rect.y0; y < rect.y0 + REGION_ROWS; y += 1) {
        if (rect.x0 > 0) setCell(rect.x0, y, '#');
      }
    }
    for (let r = 0; r < 9; r += 1) {
      if (r % 3 < 2) carvePass(r, r + 1);
      if (r < 6) carvePass(r, r + 3);
    }
    // Scattered rock, pine and grass in every region.
    for (let r = 0; r < 9; r += 1) {
      const rect = regionRect(r);
      for (let i = 0; i < 26; i += 1) {
        const c = interiorCell(random, r, 1);
        if (cell(c.x, c.y) !== '.') continue;
        const roll = random();
        setCell(c.x, c.y, roll < 0.35 ? '#' : roll < 0.65 ? 'T' : ',');
      }
    }
    // Streams across two regions.
    for (const r of [1, 7]) {
      const rect = regionRect(r);
      const y = rect.y0 + 3 + Math.floor(random() * 6);
      for (let x = rect.x0 + 1; x < rect.x0 + REGION_COLS - 1; x += 1) {
        if (cell(x, y) === '.') setCell(x, y, '~');
      }
    }
    // Peaks crowd the Summit.
    for (let i = 0; i < 9; i += 1) {
      const c = interiorCell(random, 8, 1);
      if (cell(c.x, c.y) === '.') setCell(c.x, c.y, '^');
    }
    // The crevasse cuts Frozen Falls (region 4) north to south: only a rope crosses it.
    {
      const rect = regionRect(3);
      const x = rect.x0 + 8 + Math.floor(random() * 10);
      for (let y = rect.y0 + 1; y < rect.y0 + REGION_ROWS - 1; y += 1) {
        if (cell(x, y) === '.') setCell(x, y, '=');
      }
    }
    // Dark Hollow (region 5) is lightless floor: only a lantern lets you in.
    {
      const rect = regionRect(4);
      for (let y = rect.y0 + 1; y < rect.y0 + REGION_ROWS - 1; y += 1) {
        for (let x = rect.x0 + 1; x < rect.x0 + REGION_COLS - 1; x += 1) {
          if (cell(x, y) === '.') setCell(x, y, ' ');
        }
      }
    }
    // Scree Field (region 7) is loose stone underfoot.
    {
      const rect = regionRect(6);
      for (let i = 0; i < 60; i += 1) {
        const c = interiorCell(random, 6, 1);
        if (cell(c.x, c.y) === '.') setCell(c.x, c.y, '*');
      }
    }
    // The quest: one of three, its goal in a far region, and the clue that names it truly.
    state.quest = Math.floor(random() * QUESTS.length);
    const quest = QUESTS[state.quest];
    const goalRegions = state.quest === 0 ? [7, 8] : state.quest === 1 ? [2, 7] : [6, 8];
    const goalRegion = goalRegions[Math.floor(random() * goalRegions.length)];
    const goalCell = floorCell(goalRegion);
    state.goal = { x: goalCell.x, y: goalCell.y, region: goalRegion, quest: state.quest };
    state.clue = `${quest.goalName[0].toUpperCase() + quest.goalName.slice(1)} lies in ${REGIONS[goalRegion].name}, ${REGIONS[goalRegion].note}.`;
    // Gear, one piece in each of four early regions, shuffled by the seed.
    const gearRegions = [1, 2, 3, 5];
    for (let i = gearRegions.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [gearRegions[i], gearRegions[j]] = [gearRegions[j], gearRegions[i]];
    }
    state.gear = GEAR.map((g, i) => {
      const c = floorCell(gearRegions[i]);
      return { ...g, x: c.x, y: c.y, taken: false };
    });
    // Rations in the first three regions.
    state.rations = [0, 1, 2].map((r) => {
      const c = floorCell(r);
      return { x: c.x, y: c.y, taken: false };
    });
    // Creatures on the trail.
    const creatureSpots = [
      { kind: 1, region: 1 }, { kind: 0, region: 2 }, { kind: 2, region: 4 },
      { kind: 0, region: 5 }, { kind: 0, region: 7 }, { kind: 0, region: 6 },
    ];
    state.creatures = creatureSpots.map((s) => {
      const c = floorCell(s.region);
      return { ...CREATURES[s.kind], x: c.x, y: c.y, alive: true };
    });
    // The trailhead gate, where the run starts and where a finished quest returns.
    setCell(START.x, START.y, '>');
    state.player = { x: START.x, y: START.y, hp: PLAYER_MAX_HP, rations: 0, gear: [] };
    state.phase = 'seek';
    state.changed = false;
    state.stalker = null;
    state.encounter = null;
    state.turns = 0;
    state.log = [];
    state.cause = '';
    state.outcome = '';
    lastSaid = '';
    lastCount = 0;
    say(`Seed ${seed}. ${QUESTS[state.quest].verb}.`);
    say(state.clue);
  }

  function hasGear(key) {
    return state.player.gear.includes(key);
  }

  /** Why a cell cannot be entered, or null when it can. Costs (scree, cold) are charged on entry. */
  function gate(x, y) {
    const ch = cell(x, y);
    if (ch === '#' || ch === '^') return 'Rock blocks the way.';
    if (ch === '=' && !hasGear('rope')) return 'The crevasse is too wide — you need a climbing rope.';
    if (ch === ' ' && !hasGear('lantern')) return 'Too dark to see — you need a lantern.';
    return null;
  }

  function walkable(x, y) {
    return gate(x, y) === null;
  }

  function creatureAt(x, y) {
    return state.creatures.find((c) => c.alive && c.x === x && c.y === y) ?? null;
  }

  function hurt(amount, cause) {
    state.player.hp -= amount;
    state.cause = cause;
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.phase = 'dead';
      state.outcome = `The run ends in ${REGIONS[regionIndex(state.player.x, state.player.y)].name}. ${cause}.`;
      say(`You fall. ${cause}.`);
      return EVENT_OVER;
    }
    return EVENT_HURT;
  }

  function applyChange() {
    state.changed = true;
    // Rockfalls block two passes the seed picks, and a new shortcut opens elsewhere.
    const gaps = [];
    for (let y = 1; y < ROWS - 1; y += 1) {
      for (let x = 1; x < COLS - 1; x += 1) {
        // A pass gap is a '.' cell sitting on an inner region wall (x = 26/52, y = 12/24).
        if (cell(x, y) === '.' && ((x % REGION_COLS === 0) || (y % REGION_ROWS === 0))) gaps.push({ x, y });
      }
    }
    for (let i = 0; i < 2 && gaps.length > 0; i += 1) {
      const g = gaps.splice(Math.floor(random() * gaps.length), 1)[0];
      if (g.x % REGION_COLS === 0) {
        setCell(g.x, g.y, '#');
        setCell(g.x, g.y + 1, '#');
      } else {
        setCell(g.x, g.y, '#');
        setCell(g.x + 1, g.y, '#');
      }
    }
    // A new shortcut: a second gap in the wall between the Hollow and the Old Shrine.
    {
      const rect = regionRect(4);
      const y = rect.y0 + REGION_ROWS;
      const x = rect.x0 + 4 + Math.floor(random() * 16);
      setCell(x, y, '.');
      setCell(x + 1, y, '.');
    }
    // A beast takes up the trail behind you and stalks you home.
    const c = floorCell(6);
    state.stalker = { ...CREATURES[0], x: c.x, y: c.y, alive: true };
    say('THE PASS HAS CHANGED — rockfalls block the old way, a new cut opens, and something follows you.');
  }

  function completeQuest() {
    state.phase = 'return';
    const quest = QUESTS[state.quest];
    say(`${quest.verb} — done. Now get back to Pine Gate alive.`);
    applyChange();
    return EVENT_QUEST | EVENT_CHANGED;
  }

  function stalkerStep() {
    const s = state.stalker;
    if (!s || !s.alive || state.phase !== 'return') return 0;
    const p = state.player;
    const dx = Math.sign(p.x - s.x);
    const dy = Math.sign(p.y - s.y);
    const tries = dx !== 0 ? [{ x: s.x + dx, y: s.y }, { x: s.x, y: s.y + dy }] : [{ x: s.x, y: s.y + dy }];
    for (const t of tries) {
      if (t.x === p.x && t.y === p.y) {
        state.encounter = { creature: s, fromStalker: true };
        say('The stalking beast is on you!');
        return EVENT_ENCOUNTER;
      }
      if (walkable(t.x, t.y) && !creatureAt(t.x, t.y)) {
        s.x = t.x;
        s.y = t.y;
        return 0;
      }
    }
    return 0;
  }

  /** One keyboard turn: step dx, dy. Returns event flags; an open encounter blocks movement. */
  function move(dx, dy) {
    if (state.encounter || state.phase === 'dead' || state.phase === 'done') return EVENT_NONE;
    const p = state.player;
    const nx = p.x + dx;
    const ny = p.y + dy;
    const blocked = gate(nx, ny);
    if (blocked) {
      say(blocked);
      return EVENT_NONE;
    }
    const creature = creatureAt(nx, ny);
    if (creature) {
      state.encounter = { creature, fromStalker: false };
      say(`${creature.name[0].toUpperCase() + creature.name.slice(1)} blocks the trail!`);
      return EVENT_ENCOUNTER;
    }
    // The beast-quest goal is fought, not stepped on: bumping its lair rears it up, and
    // the adventurer stays put, so the fight can be joined again after a loss.
    if (state.phase === 'seek' && state.quest === 2 && state.goal && nx === state.goal.x && ny === state.goal.y) {
      let beast = state.creatures.find((c) => c.goalBeast && c.alive) ?? null;
      if (!beast) {
        beast = { ...CREATURES[0], letter: 'B', name: 'the beast of the summit', x: nx, y: ny, alive: true, goalBeast: true };
        state.creatures.push(beast);
        say('The beast of the summit rears up before you!');
      }
      state.encounter = { creature: beast, fromStalker: false };
      return EVENT_ENCOUNTER;
    }
    p.x = nx;
    p.y = ny;
    state.turns += 1;
    let events = EVENT_MOVE;
    const ch = cell(nx, ny);
    // Gear and rations on the ground.
    for (const g of state.gear) {
      if (!g.taken && g.x === nx && g.y === ny) {
        g.taken = true;
        p.gear.push(g.key);
        say(`Found ${g.name} — it opens ${g.opens}.`);
        events |= EVENT_PICKUP;
      }
    }
    for (const r of state.rations) {
      if (!r.taken && r.x === nx && r.y === ny) {
        r.taken = true;
        p.rations += 1;
        say('Found rations. (Use them in an encounter with 3.)');
        events |= EVENT_PICKUP;
      }
    }
    // The trailhead gate, on the way back, ends a finished quest.
    if (state.phase === 'return' && ch === '>') {
      state.phase = 'done';
      state.outcome = `Quest done: ${QUESTS[state.quest].verb.toLowerCase()} and home to Pine Gate in ${state.turns} turns.`;
      say('Home to Pine Gate. The mountain lets you go.');
      return events | EVENT_WIN;
    }
    // The quest's goal (the beast is fought from outside its lair, above).
    if (state.phase === 'seek' && state.goal && nx === state.goal.x && ny === state.goal.y) {
      return events | completeQuest();
    }
    // The ground itself bites: scree without boots, cold without a cloak.
    if (ch === '*' && !hasGear('boots')) {
      say('The scree slides under you. (-2 HP)');
      events |= hurt(2, 'the sliding scree');
    } else if (regionIndex(nx, ny) === 5 && !hasGear('cloak')) {
      say('The high wind cuts through you. (-1 HP)');
      events |= hurt(1, 'the cold of the high pass');
    }
    if (events & EVENT_OVER) return events;
    events |= stalkerStep();
    return events;
  }

  /** Answer an open encounter: 1 fight, 2 sneak, 3 use a ration, 4 retreat. */
  function choose(n) {
    const enc = state.encounter;
    if (!enc) return EVENT_NONE;
    const c = enc.creature;
    const p = state.player;
    state.turns += 1;
    let events = EVENT_NONE;
    if (n === 1) {
      if (random() < c.fight) {
        c.alive = false;
        say(`You drive off ${c.name}.`);
        events = EVENT_MOVE;
        if (c.goalBeast) events |= completeQuest();
      } else {
        say(`${c.name[0].toUpperCase() + c.name.slice(1)} mauls you. (-3 HP)`);
        events = hurt(3, c.name);
      }
    } else if (n === 2) {
      if (random() < 0.5) {
        c.alive = false;
        p.x = c.x;
        p.y = c.y;
        say(`You slip past ${c.name}, unseen.`);
        events = EVENT_MOVE;
        if (c.goalBeast) events |= completeQuest();
      } else {
        say(`${c.name[0].toUpperCase() + c.name.slice(1)} spots you. (-2 HP)`);
        events = hurt(2, c.name);
      }
    } else if (n === 3) {
      if (p.rations > 0) {
        p.rations -= 1;
        c.alive = false;
        p.x = c.x;
        p.y = c.y;
        say(`You throw rations; ${c.name} turns to them.`);
        events = EVENT_MOVE;
        if (c.goalBeast) events |= completeQuest();
      } else {
        say('No rations to throw.');
        state.turns -= 1;
        return EVENT_NONE;
      }
    } else {
      say('You step back from the trail.');
      events = EVENT_NONE;
    }
    state.encounter = null;
    if (events & EVENT_OVER) return events;
    events |= stalkerStep();
    return events;
  }

  function reset() {
    generate();
  }

  generate();
  return {
    state, reset, move, choose, gate, walkable, cell, regionIndex,
    quest() { return QUESTS[state.quest]; },
  };
}
