import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { startVisibleInterval, type VisibilitySource } from "../lib/visible-interval.ts";

function fakePage(initial: DocumentVisibilityState) {
  const target = new EventTarget();
  let state = initial;
  const page: VisibilitySource = {
    get visibilityState() { return state; },
    addEventListener: (type, listener) => target.addEventListener(type, listener),
    removeEventListener: (type, listener) => target.removeEventListener(type, listener),
  };
  const show = (next: DocumentVisibilityState) => {
    state = next;
    target.dispatchEvent(new Event("visibilitychange"));
  };
  return { page, show };
}

function withFakeTime(body: (tick: (ms: number) => void) => void) {
  mock.timers.enable({ apis: ["setInterval", "Date"] });
  try { body((ms) => mock.timers.tick(ms)); } finally { mock.timers.reset(); }
}

test("a visible page runs once per interval", () => withFakeTime((tick) => {
  let runs = 0;
  const stop = startVisibleInterval(() => { runs += 1; }, 1_000, fakePage("visible").page);
  tick(3_000);
  assert.equal(runs, 3);
  stop();
}));

test("a hidden page never runs", () => withFakeTime((tick) => {
  let runs = 0;
  const stop = startVisibleInterval(() => { runs += 1; }, 1_000, fakePage("hidden").page);
  tick(60_000);
  assert.equal(runs, 0);
  stop();
}));

test("returning to a stale page runs at once, a quick tab switch does not", () => withFakeTime((tick) => {
  let runs = 0;
  const { page, show } = fakePage("visible");
  const stop = startVisibleInterval(() => { runs += 1; }, 1_000, page);
  show("hidden");
  tick(400);
  show("visible");
  assert.equal(runs, 0);
  show("hidden");
  tick(5_300);
  assert.equal(runs, 0);
  show("visible");
  assert.equal(runs, 1);
  tick(1_000);
  assert.equal(runs, 2);
  stop();
}));

test("stopping removes the timer and the listener", () => withFakeTime((tick) => {
  let runs = 0;
  const { page, show } = fakePage("visible");
  const stop = startVisibleInterval(() => { runs += 1; }, 1_000, page);
  stop();
  show("hidden");
  tick(5_000);
  show("visible");
  assert.equal(runs, 0);
}));
