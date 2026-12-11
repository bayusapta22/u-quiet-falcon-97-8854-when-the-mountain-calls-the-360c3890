// Boot and the one loop: input is read every frame, the world advances one turn per key
// press, and the renderer paints what is there. The game moves between five screens: title,
// play, encounter, paused and game over.
//
// ?seed=N fixes the pass. ?shot=start|play|return|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createWorld, EVENT_ENCOUNTER, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.state.clue}`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(world.state.outcome);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE && (actions & ACTION_CONFIRM)) startGame();
    else if (screen === SCREEN_OVER && (actions & (ACTION_CONFIRM | ACTION_RESTART))) {
      world.reset();
      screen = SCREEN_TITLE;
      announce('When the Mountain Calls. Press Enter to begin.');
    } else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const move = input.takeMove();
    if (move && screen === SCREEN_PLAY) {
      const events = world.move(move[0], move[1]);
      if (events & EVENT_ENCOUNTER) {
        screen = SCREEN_ENCOUNTER;
        announce('An encounter! Choose: 1 fight, 2 sneak, 3 use a ration, 4 retreat.');
      } else if (events & EVENT_OVER) {
        endGame();
      } else if (events & EVENT_WIN) {
        endGame();
      }
      return;
    }
    const choice = input.takeChoice();
    if (choice && screen === SCREEN_ENCOUNTER) {
      const events = world.choose(choice);
      if (events & EVENT_OVER) {
        endGame();
      } else if (events & EVENT_WIN) {
        endGame();
      } else if (!world.state.encounter) {
        screen = SCREEN_PLAY;
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    step();
    renderer.draw(world.state, screen);
  }

  // Leaving the tab pauses a running game rather than letting turns pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('When the Mountain Calls. Press Enter to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
