import { ArrowUpRight, Camera, Check, Mic2, Play, Smartphone, Square } from 'lucide-react';

const iconMap = { camera: Camera, microphone: Mic2, motion: Smartphone };

export default function SensorCard({ type, title, description, status, level, onStart, onStop, videoRef, vector }) {
  const Icon = iconMap[type];
  const isOn = status === 'on';
  const isBusy = status === 'starting';
  return (
    <article className={`sensor-card sensor-card--${type} ${isOn ? 'sensor-card--active' : ''}`}>
      <div className="sensor-card__top">
        <div className={`sensor-icon sensor-icon--${type}`}><Icon size={18} strokeWidth={1.8} /></div>
        <span className={`status-pill ${isOn ? 'status-pill--on' : ''}`}><i />{isOn ? 'LIVE' : isBusy ? 'REQUESTING' : status === 'error' ? 'ISSUE' : 'STANDBY'}</span>
      </div>
      <div className="sensor-card__copy">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {type === 'camera' ? (
        <div className={`camera-preview ${isOn ? 'camera-preview--live' : ''}`}>
          <video ref={videoRef} autoPlay muted playsInline aria-label="Live camera preview, processed on this device" />
          {!isOn && <div className="preview-placeholder"><Camera size={19} /><span>Preview appears here</span></div>}
          {isOn && <span className="camera-local-tag"><span /> LOCAL</span>}
        </div>
      ) : type === 'microphone' ? (
        <div className={`audio-visualizer ${isOn ? 'audio-visualizer--live' : ''}`} aria-label={`Microphone intensity ${level} percent`}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((bar) => (
            <span key={bar} style={{ '--bar': bar, '--level': `${Math.max(7, Math.min(100, level + ((bar * 17) % 29)))}%` }} />
          ))}
        </div>
      ) : (
        <div className="motion-readout">
          <div className="motion-axis"><span>X</span><strong>{vector?.x ?? 0}<small> m/s²</small></strong></div>
          <div className="motion-axis"><span>Y</span><strong>{vector?.y ?? 0}<small> m/s²</small></strong></div>
          <div className="motion-axis"><span>Z</span><strong>{vector?.z ?? 0}<small> m/s²</small></strong></div>
        </div>
      )}
      <div className="sensor-meter">
        <div className="sensor-meter__labels"><span>{type === 'microphone' ? 'SOUND INTENSITY' : type === 'camera' ? 'MOVEMENT DETECTED' : 'MOVEMENT INTENSITY'}</span><strong>{level}%</strong></div>
        <div className="meter-track"><span style={{ width: `${level}%` }} /></div>
      </div>
      <div className="sensor-controls">
        <button className="sensor-action sensor-action--start" onClick={onStart} type="button" disabled={isOn || isBusy} aria-label={`Start ${title.toLowerCase()}`}>
          <Play size={13} fill="currentColor" /> Start
        </button>
        <button className={`sensor-action sensor-action--stop ${isOn || isBusy ? 'sensor-action--stop-active' : ''}`} onClick={onStop} type="button" disabled={!isOn && !isBusy} aria-label={`Stop ${title.toLowerCase()}`}>
          <Square size={12} fill="currentColor" /> Stop {isOn && <Check size={13} />}
        </button>
      </div>
    </article>
  );
}
