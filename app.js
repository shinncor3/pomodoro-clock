'use strict';

const els = {
  time: document.querySelector('#time'),
  mode: document.querySelector('#mode-label'),
  cycle: document.querySelector('#cycle'),
  toggle: document.querySelector('#toggle'),
  stop: document.querySelector('#stop'),
  reset: document.querySelector('#reset'),
  work: document.querySelector('#work-min'),
  brk: document.querySelector('#break-min'),
  long: document.querySelector('#long-min'),
};

const LABELS = { work: 'Focus', break: 'Break', long: 'Long break' };
const state = { mode: 'work', completedWork: 0, remaining: 0, endAt: 0, timerId: null };

function minutes(input, fallback) {
  const value = Math.floor(Number(input.value));
  return value >= 1 ? value : fallback;
}

function durationFor(mode) {
  if (mode === 'work') return minutes(els.work, 25) * 60;
  if (mode === 'break') return minutes(els.brk, 5) * 60;
  return minutes(els.long, 10) * 60;
}

function format(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function render() {
  els.time.textContent = format(state.remaining);
  els.mode.textContent = LABELS[state.mode];
  els.cycle.textContent = `Session ${(state.completedWork % 4) + 1} of 4`;
  els.toggle.textContent = state.timerId ? 'Pause' : 'Start';
  document.body.dataset.mode = state.mode;
  document.title = `${format(state.remaining)} · ${LABELS[state.mode]}`;
}

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.2;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.15);
    });
  } catch (error) {
    // Audio is a bonus; the timer works without it.
  }
}

function pause() {
  clearInterval(state.timerId);
  state.timerId = null;
}

function nextMode() {
  if (state.mode === 'work') {
    state.completedWork += 1;
    state.mode = state.completedWork % 4 === 0 ? 'long' : 'break';
  } else {
    state.mode = 'work';
  }
  state.remaining = durationFor(state.mode);
}

function tick() {
  state.remaining = Math.max(0, Math.round((state.endAt - Date.now()) / 1000));
  if (state.remaining === 0) {
    beep();
    nextMode();
    state.endAt = Date.now() + state.remaining * 1000;
  }
  render();
}

function start() {
  state.endAt = Date.now() + state.remaining * 1000;
  state.timerId = setInterval(tick, 250);
  render();
}

function stop() {
  pause();
  state.remaining = durationFor(state.mode);
  render();
}

function reset() {
  pause();
  state.mode = 'work';
  state.completedWork = 0;
  state.remaining = durationFor('work');
  render();
}

els.toggle.addEventListener('click', () => {
  if (state.timerId) {
    pause();
    render();
  } else {
    start();
  }
});
els.stop.addEventListener('click', stop);
els.reset.addEventListener('click', reset);
document.querySelector('#settings').addEventListener('submit', (event) => event.preventDefault());

reset();
