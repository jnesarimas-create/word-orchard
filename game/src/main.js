// WORD ORCHARD Rev 6 — entry bootstrapper. The game lives in the domain
// modules (orchard, ripening, scoring, dictionary, season) and the app
// wiring in app.js, which loads last. This file only builds the orchard,
// the renderer and the random source and hands them to runApp.
//
// ?seed=N fixes the orchard. ?shot=start|play|harvest|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. Staged shots paint with a fixed clock
// (600 ms) so the overripe halo always freezes in the same phase.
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
