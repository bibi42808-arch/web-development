import { Activity, Sparkles } from 'lucide-react';

export default function Robot({ mood, activity, active }) {
  return (
    <section className={`robot-stage ${active ? 'robot-stage--active' : ''}`} aria-label="Robo, the sensor-reactive robot">
      <div className="stage-orbit stage-orbit--one" />
      <div className="stage-orbit stage-orbit--two" />
      <div className="stage-grid" />
      <div className={`robot ${mood}`} aria-hidden="true">
        <div className="robot-antenna"><span /></div>
        <div className="robot-ear robot-ear--left" />
        <div className="robot-ear robot-ear--right" />
        <div className="robot-head">
          <div className="robot-glass">
            <div className="robot-brow" />
            <div className="robot-eyes"><span /><span /></div>
            <div className="robot-mouth" />
          </div>
          <div className="robot-cheek robot-cheek--left" />
          <div className="robot-cheek robot-cheek--right" />
        </div>
        <div className="robot-neck" />
        <div className="robot-body">
          <div className="robot-core"><Sparkles size={18} strokeWidth={1.6} /></div>
          <div className="robot-body-line" />
          <div className="robot-arm robot-arm--left" />
          <div className="robot-arm robot-arm--right" />
        </div>
      </div>
      <div className="robot-shadow" />
      <div className="robot-caption">
        <span className="robot-status"><span className={active ? 'pulse-dot' : ''} />{active ? 'SENSOR LINK ACTIVE' : 'READY TO CONNECT'}</span>
        <div className="robot-activity"><Activity size={14} /> {activity}</div>
      </div>
    </section>
  );
}
