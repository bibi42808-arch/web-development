import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePosture } from './posture.js';

function pose({ noseX = 0.5, leftY = 0.4, rightY = 0.4, visibility = 0.9 } = {}) {
  const landmarks = Array.from({ length: 13 }, () => ({ x: 0, y: 0, visibility }));
  landmarks[0] = { x: noseX, y: 0.28, visibility };
  landmarks[11] = { x: 0.4, y: leftY, visibility };
  landmarks[12] = { x: 0.6, y: rightY, visibility };
  return landmarks;
}

test('posture check waits when head or shoulders are not visible', () => {
  const landmarks = pose({ visibility: 0.3 });
  assert.equal(evaluatePosture(landmarks), null);
});

test('centered head and level shoulders produce a balanced score', () => {
  const result = evaluatePosture(pose());
  assert.equal(result.score, 100);
  assert.match(result.cue, /look centered/);
});

test('off-center head and uneven shoulders lower the score and return a cue', () => {
  const result = evaluatePosture(pose({ noseX: 0.78, leftY: 0.3, rightY: 0.5 }));
  assert.ok(result.score < 50);
  assert.match(result.cue, /level your shoulders/);
});
