import test from 'node:test';
import assert from 'node:assert/strict';
import { getRobotBehavior } from './robotBehavior.js';

test('Robo stays idle until the selected mode sensor is running', () => {
  const behavior = getRobotBehavior({
    microphone: 'off',
    camera: 'on',
    motion: 'off',
    cameraMovement: 90,
  }, 'sound');

  assert.equal(behavior.active, false);
  assert.equal(behavior.mood, 'robot--calm');
  assert.match(behavior.activity, /start mic/);
});

test('sound mode maps quiet, audible, and loud input to clear reactions', () => {
  const sensors = { microphone: 'on', soundLevel: 0 };
  assert.equal(getRobotBehavior(sensors, 'sound').mood, 'robot--calm');

  sensors.soundLevel = 24;
  assert.equal(getRobotBehavior(sensors, 'sound').mood, 'robot--curious');
  assert.equal(getRobotBehavior(sensors, 'sound').activity, 'Listening closely');

  sensors.soundLevel = 70;
  assert.equal(getRobotBehavior(sensors, 'sound').mood, 'robot--excited');
  assert.equal(getRobotBehavior(sensors, 'sound').activity, 'That was a loud one!');
});

test('vision and motion modes react to their own sensor readings', () => {
  const sensors = {
    camera: 'on',
    motion: 'off',
    cameraMovement: 36,
    motionLevel: 90,
  };
  assert.equal(getRobotBehavior(sensors, 'vision').mood, 'robot--curious');
  assert.equal(getRobotBehavior(sensors, 'vision').activity, 'I see you moving!');

  sensors.motion = 'on';
  assert.equal(getRobotBehavior(sensors, 'motion').active, true);
  assert.equal(getRobotBehavior(sensors, 'motion').mood, 'robot--excited');
});

test('Robo shows connecting and sensor error states without claiming to be active', () => {
  const sensors = { camera: 'starting' };
  const connecting = getRobotBehavior(sensors, 'vision');
  assert.equal(connecting.active, false);
  assert.match(connecting.activity, /Connecting/);

  sensors.camera = 'error';
  assert.match(getRobotBehavior(sensors, 'vision').activity, /needs attention/);
});
