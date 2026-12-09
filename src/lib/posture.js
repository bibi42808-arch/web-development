export function evaluatePosture(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 13) return null;

  const nose = landmarks[0];
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const visible = (point) => Number.isFinite(point?.x)
    && Number.isFinite(point?.y)
    && (point.visibility ?? 1) >= 0.55;

  if (![nose, leftShoulder, rightShoulder].every(visible)) return null;

  const shoulderCenter = (leftShoulder.x + rightShoulder.x) / 2;
  const headOffset = Math.abs(nose.x - shoulderCenter);
  const shoulderTilt = Math.abs(leftShoulder.y - rightShoulder.y);
  const centerPenalty = Math.max(0, headOffset - 0.045) * 260;
  const tiltPenalty = Math.max(0, shoulderTilt - 0.025) * 310;
  const score = Math.max(0, Math.round(100 - centerPenalty - tiltPenalty));
  const confidence = Math.round(
    ((nose.visibility ?? 1) + (leftShoulder.visibility ?? 1) + (rightShoulder.visibility ?? 1)) / 3 * 100,
  );
  const cue = shoulderTilt > 0.07
    ? 'Gently level your shoulders and relax.'
    : headOffset > 0.12
      ? 'Try centering your head above your shoulders.'
      : 'Your head and shoulders look centered. Keep your shoulders relaxed.';

  return { score, confidence, cue };
}
