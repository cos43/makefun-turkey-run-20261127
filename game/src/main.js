// Boot: size the canvas, hand it to the game, and get out of the way.
import { VIEW } from './config.js';
import { createGame } from './game.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

// A handle for automated play-testing (screenshot runs read the state).
window.__turkeyRun = createGame(canvas).game;
