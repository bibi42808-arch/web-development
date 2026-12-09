import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeFrameMotion,
  normalizeMotionLevel,
  normalizeSoundLevel,
  smoothSensorLevel,
} from './sensorLevels.js';

function frameWithChangedPixels(pixelCount, changedCount, change = 255) {
  const frame = new Uint8ClampedArray(pixelCount * 4);
  for (let index = 0; index < changedCount; index += 1) {
    frame[index * 4] = change;
    frame[index * 4 + 1] = change;
    frame[index * 4 + 2] = change;
    frame[index * 4 + 3] = 255;
  }
  return frame;
}

test('sound level filters quiet input and scales real sound consistently', () => {
  const quiet = normalizeSoundLevel(0.01);
  const speech = normalizeSoundLevel(0.05);
  const loud = normalizeSoundLevel(0.1);

  assert.equal(quiet, 0);
  assert.ok(speech > 0);
  assert.ok(loud > speech);
  assert.equal(normalizeSoundLevel(1), 100);
});

test('camera motion ignores static frames and small pixel noise', () => {
  const still = new Uint8ClampedArray(100 * 4);
  const smallNoise = frameWithChangedPixels(100, 1, 23);
  const moving = frameWithChangedPixels(100, 12);

  assert.equal(normalizeFrameMotion(still, still), 0);
  assert.equal(normalizeFrameMotion(still, smallNoise), 0);
  assert.ok(normalizeFrameMotion(still, moving) > 0);
});

test('motion level has a quiet dead zone and remains capped', () => {
  assert.equal(normalizeMotionLevel(0.2), 0);
  assert.ok(normalizeMotionLevel(2) > 0);
  assert.equal(normalizeMotionLevel(100), 100);
});

test('sensor smoothing responds quickly and decays when readings stop', () => {
  const response = smoothSensorLevel(0, 60);
  const decay = smoothSensorLevel(response, 0);

  assert.ok(response >= 30);
  assert.ok(decay < response);
});
