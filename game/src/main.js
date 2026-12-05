// WORD ORCHARD Rev 10 — entry bootstrapper: builds the orchard, renderer and random source.
import { createOrchard } from './orchard.js';
import { createRenderer } from './render.js';
import { createRandom } from './random.js';
import * as CFG from './config.js';
import { runApp } from './app.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const seed = Number.isInteger(seedParam) ? seedParam : 42;
const orchard = createOrchard(createRandom(seed), CFG);
const renderer = createRenderer(canvas, CFG);

runApp({ canvas, status, orchard, renderer, seed, shot });
