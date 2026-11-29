// Emberfall Lab: wires the toolbar, input, simulation, bodies and renderer
// together, runs the fixed-step loop, loads the opening volcano scene, and
// honours the ?shot= scene hooks the screenshot session uses.

import { MAT, MATERIALS, PALETTE } from './materials.js';
import { World, makeRng } from './world.js';
import { stepSimulation } from './simulation.js';
import { BodyWorld } from './bodies.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './sound.js';
import {
  buildVolcanoScene,
  buildAquariumScene,
  buildTowerScene,
  buildFireworksScene,
} from './scenes.js';

const SCENES = {
  volcano: buildVolcanoScene,
  aquarium: buildAquariumScene,
  tower: buildTowerScene,
  fireworks: buildFireworksScene,
};

const world = new World();
const bodies = new BodyWorld();
const rng = makeRng(20261129);
const sound = new SoundBank();

const canvas = document.getElementById('world-canvas');
const renderer = new Renderer(canvas);
renderer.prepare(world);

const state = {
  material: MAT.SAND,
  tool: 'paint',
  brush: 7,
  paused: false,
  scene: 'volcano',
  fireworkTimer: 30,
};

bodies.onIgnite = () => sound.boom(false);

function loadScene(name) {
  state.scene = name;
  state.fireworkTimer = 30;
  SCENES[name](world, bodies);
  state.paused = false;
  updatePauseButton();
}

function paintAt(x, y) {
  if (state.tool === 'paint') {
    world.paint(x, y, state.brush, state.material, rng);
    if (state.material === MAT.GUNPOWDER || state.material === MAT.FIRE) {
      // Painting fuel near a flame can set the world off; that is the fun.
    }
  } else if (state.tool === 'erase') {
    world.paint(x, y, state.brush, MAT.EMPTY, rng);
  }
}

function tapAt(x, y) {
  sound.unlock();
  if (state.tool === 'box') bodies.spawnBox(x, y, 7);
  else if (state.tool === 'ball') bodies.spawnBall(x, y, 4);
  else if (state.tool === 'bomb') {
    world.explode(x, y, 13, rng, bodies);
    sound.boom(true);
  } else {
    paintAt(x, y);
  }
}

const input = new Input(canvas, {
  onPaint: (x, y) => {
    if (state.tool === 'paint' || state.tool === 'erase') paintAt(x, y);
  },
  onTap: tapAt,
  onKey: (action) => handleKey(action),
});

function handleKey(action) {
  if (action === 'pause') togglePause();
  else if (action === 'clear') clearWorld();
  else if (action === 'brush-down') setBrush(state.brush - 1);
  else if (action === 'brush-up') setBrush(state.brush + 1);
  else if (action.startsWith('material-')) {
    selectMaterial(PALETTE[Number(action.slice('material-'.length))]);
  }
}

function clearWorld() {
  world.clear();
  bodies.clear();
}

// ---- toolbar wiring -------------------------------------------------------

const paletteEl = document.getElementById('material-palette');
for (const id of PALETTE) {
  const def = MATERIALS[id];
  const button = document.createElement('button');
  button.className = 'material-button' + (id === state.material ? ' selected' : '');
  button.dataset.material = String(id);
  const chip = document.createElement('span');
  chip.className = 'material-chip';
  const c = def.colors[0];
  chip.style.background = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  button.appendChild(chip);
  button.appendChild(document.createTextNode(def.name));
  button.addEventListener('click', () => {
    selectMaterial(id);
    selectTool('paint');
    sound.unlock();
    sound.click();
  });
  paletteEl.appendChild(button);
}

function selectMaterial(id) {
  state.material = id;
  for (const el of paletteEl.querySelectorAll('.material-button')) {
    el.classList.toggle('selected', Number(el.dataset.material) === id);
  }
}

function selectTool(tool) {
  state.tool = tool;
  for (const el of document.querySelectorAll('.tool-button')) {
    el.classList.toggle('selected', el.dataset.tool === tool);
  }
}

for (const el of document.querySelectorAll('.tool-button')) {
  el.addEventListener('click', () => {
    selectTool(el.dataset.tool);
    sound.unlock();
    sound.click();
  });
}

for (const el of document.querySelectorAll('.scene-button')) {
  el.addEventListener('click', () => {
    loadScene(el.dataset.scene);
    sound.unlock();
    sound.click();
  });
}

const brushSlider = document.getElementById('brush-size');
const brushReadout = document.getElementById('brush-size-readout');
function setBrush(value) {
  state.brush = Math.max(1, Math.min(26, value));
  brushSlider.value = String(state.brush);
  brushReadout.textContent = String(state.brush);
}
brushSlider.addEventListener('input', () => setBrush(Number(brushSlider.value)));

const pauseButton = document.getElementById('sim-pause');
function togglePause() {
  state.paused = !state.paused;
  updatePauseButton();
}
function updatePauseButton() {
  pauseButton.textContent = state.paused ? 'Resume' : 'Pause';
}
pauseButton.addEventListener('click', togglePause);
document.getElementById('sim-clear').addEventListener('click', clearWorld);
const soundButton = document.getElementById('sim-sound');
soundButton.addEventListener('click', () => {
  const on = sound.toggle();
  soundButton.textContent = on ? 'Sound: on' : 'Sound: off';
});

// ---- main loop ------------------------------------------------------------

const statsEl = document.getElementById('stats-line');
let lastTime = performance.now();
let fpsCount = 0;
let fpsTime = 0;
let fpsShown = 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = now - lastTime;
  lastTime = now;
  fpsCount++;
  fpsTime += dt;
  if (fpsTime >= 500) {
    fpsShown = Math.round((fpsCount * 1000) / fpsTime);
    fpsCount = 0;
    fpsTime = 0;
    statsEl.textContent =
      `particles ${world.particleCount} · bodies ${bodies.bodies.length} · ${fpsShown} fps`;
  }
  if (!state.paused) {
    stepSimulation(world, rng, bodies);
    bodies.step(world, rng);
    if (state.scene === 'fireworks') tickFireworks();
    if (input.pointerDown && (state.tool === 'paint' || state.tool === 'erase')) {
      paintAt(input.pointerCell.x, input.pointerCell.y);
    }
  }
  renderer.draw(world, bodies, {
    x: input.pointerCell.x,
    y: input.pointerCell.y,
    radius: state.brush,
    inside: input.pointerCell.inside,
  });
}

function tickFireworks() {
  state.fireworkTimer--;
  if (state.fireworkTimer > 0) return;
  state.fireworkTimer = 34 + Math.floor(rng() * 30);
  const x = 24 + Math.floor(rng() * (world.width - 48));
  const y = 18 + Math.floor(rng() * 34);
  world.burst(x, y, rng);
  sound.pop();
}

// ---- opening state ----------------------------------------------------------

const params = new URLSearchParams(window.location.search);
const openingScene = SCENES[params.get('shot')] ? params.get('shot') : 'volcano';
loadScene(openingScene);
// Pre-step so a first paint (and the screenshots) already show a living
// scene: lava mid-flow, sand mid-sink, the tower mid-settle.
const preSteps = params.get('shot') ? 150 : 40;
for (let s = 0; s < preSteps; s++) {
  stepSimulation(world, rng, bodies);
  bodies.step(world, rng);
  if (openingScene === 'fireworks' && s % 40 === 20) {
    world.burst(50 + ((s * 37) % 130), 26 + ((s * 13) % 26), rng);
  }
}
requestAnimationFrame(frame);
