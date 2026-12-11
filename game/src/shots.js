// The screenshot scenes behind ?shot=start|play|return|end. Each one plays the real rules
// forward from a fresh seeded world, steered by a small autopilot that walks the pass with a
// breadth-first search, so every frame is what real play looks like and the same seed always
// gives the same frame.
import { EVENT_ENCOUNTER, EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_STEPS = 900;

/** Breadth-first path from (sx, sy) to (tx, ty) over cells the world lets you enter now. */
function findPath(world, sx, sy, tx, ty) {
  if (sx === tx && sy === ty) return [];
  const key = (x, y) => y * 78 + x;
  const seen = new Set([key(sx, sy)]);
  const prev = new Map();
  const queue = [[sx, sy]];
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= 78 || ny >= 36) continue;
      if (seen.has(key(nx, ny))) continue;
      if (!world.walkable(nx, ny)) continue;
      seen.add(key(nx, ny));
      prev.set(key(nx, ny), [x, y]);
      if (nx === tx && ny === ty) {
        const path = [];
        let at = [nx, ny];
        while (!(at[0] === sx && at[1] === sy)) {
          path.unshift(at);
          at = prev.get(key(at[0], at[1]));
        }
        return path;
      }
      queue.push([nx, ny]);
    }
  }
  return null;
}

/** The nearest thing of `list` (each {x, y}) the autopilot can walk to, with its path. */
function nearestPath(world, list) {
  let best = null;
  for (const target of list) {
    const path = findPath(world, world.state.player.x, world.state.player.y, target.x, target.y);
    if (path !== null && (best === null || path.length < best.path.length)) best = { target, path };
  }
  return best;
}

/** Walk one step along `path` (an array of [x, y] cells); returns the move's events. */
function walkStep(world, path) {
  if (path.length === 0) return 0;
  const [nx, ny] = path.shift();
  return world.move(nx - world.state.player.x, ny - world.state.player.y);
}

/** Walk to the nearest untaken gear, if one can be reached; false when none can. */
function fetchGear(world) {
  const open = world.state.gear.filter((g) => !g.taken);
  const found = nearestPath(world, open);
  if (!found) return false;
  for (let i = 0; i < found.path.length && !world.state.encounter; i += 1) {
    walkStep(world, found.path);
  }
  return true;
}

/**
 * Walk toward `targets` (cells to stand on), fetching gear when the way is shut, until the
 * player arrives, an encounter opens, the run ends, or the step budget runs out.
 */
function driveTo(world, targets, budget) {
  let steps = 0;
  while (steps < budget) {
    const s = world.state;
    if (s.encounter || s.phase === 'dead' || s.phase === 'done') return;
    const at = targets.some((t) => t.x === s.player.x && t.y === s.player.y);
    if (at) return;
    let found = nearestPath(world, targets);
    if (!found) {
      if (!fetchGear(world)) return;
      found = nearestPath(world, targets);
      if (!found) return;
    }
    const events = walkStep(world, found.path);
    steps += 1;
    if (events & (EVENT_ENCOUNTER | EVENT_OVER | EVENT_WIN)) return;
  }
}

/** Fight the open encounter until it closes (the creature falls or you do). */
function fightItOut(world) {
  let guard = 0;
  while (world.state.encounter && world.state.phase !== 'dead' && guard < 40) {
    world.choose(1);
    guard += 1;
  }
}

/**
 * Set `world` to the named scene (start, play, return or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'return' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Mid-pass, in the fourth region's neighbourhood: walk to the nearest creature and bump
    // it, so the frame shows an ordinary encounter with its choice menu. That is the cover.
    const creatures = world.state.creatures.filter((c) => c.alive);
    driveTo(world, creatures, MAX_STEPS);
    if (world.state.encounter) return { screen: SCREEN_ENCOUNTER };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return') {
    // Finish the quest by the real rules, fighting through whatever blocks the trail,
    // then walk part of the way home through the pass it changed: rockfalls, a new cut,
    // and something following.
    let guard = 0;
    while (world.state.phase === 'seek' && world.state.phase !== 'dead' && guard < 12) {
      driveTo(world, [world.state.goal], MAX_STEPS);
      if (world.state.encounter) fightItOut(world);
      guard += 1;
    }
    if (world.state.phase !== 'return') {
      // The way stayed shut or the mountain won first: show the pass as it stands.
      return { screen: world.state.phase === 'dead' ? SCREEN_OVER : SCREEN_PLAY };
    }
    driveTo(world, [{ x: 2, y: 6 }], 25);
    if (world.state.encounter) return { screen: SCREEN_ENCOUNTER };
    return { screen: SCREEN_PLAY };
  }
  // end: fight every creature on the trail, then pace the scree until the mountain wins.
  let guard = 0;
  while (world.state.phase !== 'dead' && guard < 60) {
    const creatures = world.state.creatures.filter((c) => c.alive);
    if (creatures.length === 0) break;
    driveTo(world, creatures, MAX_STEPS);
    if (world.state.encounter) fightItOut(world);
    guard += 1;
  }
  // The scree, without boots, takes 2 HP a step: pace it until the run ends.
  const scree = [];
  for (let y = 0; y < 36; y += 1) {
    for (let x = 0; x < 78; x += 1) {
      if (world.cell(x, y) === '*') scree.push({ x, y });
    }
  }
  let steps = 0;
  while (world.state.phase !== 'dead' && scree.length > 0 && steps < 400) {
    const found = nearestPath(world, scree);
    if (!found || found.path.length === 0) break;
    walkStep(world, found.path);
    steps += 1;
    // Step back and forth on the stones so the bleeding never stops.
    if (found.path.length === 0) {
      const back = nearestPath(world, scree.filter((c) => !(c.x === world.state.player.x && c.y === world.state.player.y)));
      if (!back) break;
      walkStep(world, back.path);
      steps += 1;
    }
  }
  return { screen: SCREEN_OVER };
}
