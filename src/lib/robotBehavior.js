const modeConfig = {
  sound: {
    sensor: 'microphone',
    reading: 'soundLevel',
    sensorName: 'microphone',
    modeName: 'Sound',
    startLabel: 'mic',
    curiousAt: 12,
    excitedAt: 55,
    curiousText: 'Listening closely',
    excitedText: 'That was a loud one!',
    idleText: 'Listening for a sound',
  },
  vision: {
    sensor: 'camera',
    reading: 'cameraMovement',
    sensorName: 'camera',
    modeName: 'Vision',
    startLabel: 'camera',
    curiousAt: 14,
    excitedAt: 55,
    curiousText: 'I see you moving!',
    excitedText: 'Movement spotted!',
    idleText: 'Watching for movement',
  },
  motion: {
    sensor: 'motion',
    reading: 'motionLevel',
    sensorName: 'motion sensor',
    modeName: 'Motion',
    startLabel: 'motion sensor',
    curiousAt: 14,
    excitedAt: 60,
    curiousText: 'Feeling the motion',
    excitedText: 'Whoa, nice shake!',
    idleText: 'Ready for a move',
  },
};

export function getRobotBehavior(sensors, mode) {
  const config = modeConfig[mode] ?? modeConfig.sound;
  const status = sensors[config.sensor];

  if (status !== 'on') {
    const activity = status === 'starting'
      ? `Connecting to ${config.sensorName}…`
      : status === 'error'
        ? `${config.sensorName} needs attention`
        : `${config.modeName} mode · start ${config.startLabel}`;
    return { mood: 'robot--calm', activity, active: false };
  }

  const level = Number.isFinite(sensors[config.reading])
    ? Math.max(0, Math.min(100, sensors[config.reading]))
    : 0;
  const mood = level >= config.excitedAt
    ? 'robot--excited'
    : level >= config.curiousAt ? 'robot--curious' : 'robot--calm';
  const activity = level >= config.excitedAt
    ? config.excitedText
    : level >= config.curiousAt ? config.curiousText : config.idleText;

  return { mood, activity, active: true };
}
