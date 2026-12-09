const clamp = (value) => Math.max(0, Math.min(100, value));

export function normalizeSoundLevel(rms) {
  if (!Number.isFinite(rms)) return 0;
  return clamp(Math.round(Math.max(0, rms - 0.012) * 850));
}

export function normalizeFrameMotion(previous, current) {
  if (!previous || !current || previous.length !== current.length || current.length < 4) return 0;

  let changedPixels = 0;
  const pixelCount = current.length / 4;
  for (let index = 0; index < current.length; index += 4) {
    const previousLuma = previous[index] * 0.299 + previous[index + 1] * 0.587 + previous[index + 2] * 0.114;
    const currentLuma = current[index] * 0.299 + current[index + 1] * 0.587 + current[index + 2] * 0.114;
    if (Math.abs(currentLuma - previousLuma) >= 24) changedPixels += 1;
  }

  const changedRatio = changedPixels / pixelCount;
  return clamp(Math.round(Math.max(0, changedRatio - 0.015) * 850));
}

export function normalizeMotionLevel(accelerationDelta) {
  if (!Number.isFinite(accelerationDelta)) return 0;
  return clamp(Math.round(Math.max(0, accelerationDelta - 0.3) * 12));
}

export function smoothSensorLevel(previous, target, targetWeight = 0.62) {
  return clamp(Math.round(previous * (1 - targetWeight) + target * targetWeight));
}
