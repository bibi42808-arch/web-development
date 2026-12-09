import { Activity, Mic2, PersonStanding, ShieldCheck, Volume2 } from 'lucide-react';

const postureLabels = {
  off: 'CAMERA OFF',
  loading: 'LOADING MODEL',
  tracking: 'CHECKING ALIGNMENT',
  waiting: 'FINDING YOUR POSE',
  unavailable: 'CHECK UNAVAILABLE',
};

export default function WellnessPanel({ sensors }) {
  const posture = sensors.posture;
  const microphoneOn = sensors.microphone === 'on';
  const movementOn = sensors.camera === 'on' || sensors.motion === 'on';
  const soundLevel = microphoneOn ? sensors.soundLevel : 0;
  const movementLevel = Math.max(
    sensors.camera === 'on' ? sensors.cameraMovement : 0,
    sensors.motion === 'on' ? sensors.motionLevel : 0,
  );
  const soundLabel = !microphoneOn
    ? 'MIC OFF'
    : soundLevel > 55 ? 'ELEVATED' : soundLevel > 18 ? 'PRESENT' : 'QUIET';
  const movementLabel = !movementOn
    ? 'SENSORS OFF'
    : movementLevel > 24 ? 'MOVEMENT DETECTED' : 'MOSTLY STEADY';
  const postureScore = Number.isFinite(posture.score) ? posture.score : null;

  return (
    <section className="wellness-panel glass-panel" aria-labelledby="wellness-title">
      <header className="wellness-heading">
        <div>
          <span className="section-kicker">YOUR PRIVACY-FIRST WELLNESS COMPANION</span>
          <h2 id="wellness-title">A little more in tune.</h2>
        </div>
        <span className="wellness-local"><ShieldCheck size={14} /> ON-DEVICE CHECKS</span>
      </header>

      <div className="wellness-grid">
        <article className={`posture-card posture-card--${posture.status}`}>
          <div className="posture-copy">
            <div className="wellness-card-kicker"><PersonStanding size={14} /> POSTURE ALIGNMENT</div>
            <h3>Make room to reset.</h3>
            <p className="posture-cue">{posture.cue}</p>
            <div className="posture-score">
              <div className="posture-score__label"><span>HEAD + SHOULDER ALIGNMENT</span><span>{postureLabels[posture.status] ?? 'READY'}</span></div>
              <div className="posture-score__value">{postureScore ?? '--'}<small>{postureScore === null ? '' : ' / 100'}</small></div>
              <div className="wellness-meter"><span style={{ width: `${postureScore ?? 0}%` }} /></div>
            </div>
            <p className="posture-disclaimer">A front-facing alignment estimate, not a medical assessment.</p>
          </div>
          <div className="wellness-visual">
            <img src={`${import.meta.env.BASE_URL}images/wellness-desk.svg`} alt="Illustration of a person taking a mindful pause at a desk with Robo" />
            <span className="visual-float visual-float--one"><Activity size={14} /> gentle reset</span>
            <span className="visual-float visual-float--two"><span /> local vision</span>
          </div>
        </article>

        <div className="wellness-insights">
          <article className="wellness-insight wellness-insight--sound">
            <div className="wellness-insight__top">
              <span className="wellness-insight__icon"><Volume2 size={17} /></span>
              <span className={`wellness-state ${microphoneOn ? 'wellness-state--live' : ''}`}>{soundLabel}</span>
            </div>
            <h3>Your soundscape</h3>
            <p>{microphoneOn
              ? soundLevel > 55
                ? 'Sound is elevated right now. A quieter moment may help you focus.'
                : soundLevel > 18
                  ? 'There is some activity around you. Notice how it feels.'
                  : 'It is relatively quiet around you right now.'
              : 'Start the microphone to check relative ambient sound intensity.'}</p>
            <div className="insight-reading"><span>RELATIVE LEVEL · NOT DECIBELS</span><strong>{microphoneOn ? `${soundLevel}%` : '—'}</strong></div>
            <div className="wellness-meter wellness-meter--sound"><span style={{ width: `${soundLevel}%` }} /></div>
          </article>

          <article className="wellness-insight wellness-insight--movement">
            <div className="wellness-insight__top">
              <span className="wellness-insight__icon"><Activity size={17} /></span>
              <span className={`wellness-state ${movementOn ? 'wellness-state--live' : ''}`}>{movementLabel}</span>
            </div>
            <h3>Movement check-in</h3>
            <p>{movementOn
              ? movementLevel > 24
                ? 'Movement detected. Take a comfortable pause and reset if you need one.'
                : 'Things look steady. Stretch or shift whenever it feels right.'
              : 'Turn on the camera or motion sensor to see live movement.'}</p>
            <div className="insight-reading"><span>LIVE MOVEMENT SIGNAL</span><strong>{movementOn ? `${movementLevel}%` : '—'}</strong></div>
            <div className="wellness-meter wellness-meter--movement"><span style={{ width: `${movementLevel}%` }} /></div>
          </article>
        </div>
      </div>
      <p className="wellness-note"><Mic2 size={13} /> Only sensors you enable are used. Camera, audio, and pose landmarks stay in this browser; MediaPipe may send limited technical usage metrics, never sensor input.</p>
    </section>
  );
}
