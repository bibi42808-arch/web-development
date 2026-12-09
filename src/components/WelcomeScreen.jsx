import {
  ArrowRight, AudioLines, Cpu, Eye, LockKeyhole, ShieldCheck,
  Smartphone, Sparkles,
} from 'lucide-react';
import Robot from './Robot.jsx';

const sensorModes = [
  { icon: AudioLines, label: 'Sound', detail: 'Listen locally' },
  { icon: Eye, label: 'Vision', detail: 'Spot movement' },
  { icon: Smartphone, label: 'Motion', detail: 'Feel every tilt' },
];

export default function WelcomeScreen({ onEnter }) {
  return (
    <main className="welcome-screen">
      <header className="welcome-topbar">
        <a className="brand" href="#welcome" aria-label="RoboSense home">
          <span className="brand-mark"><Cpu size={21} strokeWidth={1.8} /></span>
          <span className="brand-name">robo<span>sense</span><small>AI PLAYGROUND</small></span>
        </a>
        <div className="welcome-topbar__label"><span /> YOUR PRIVATE SENSOR LAB</div>
        <div className="welcome-topbar__badge"><ShieldCheck size={14} /> NO ACCOUNT NEEDED</div>
      </header>

      <div className="welcome-layout" id="welcome">
        <section className="welcome-intro">
          <div className="welcome-eyebrow"><Sparkles size={14} /> A LITTLE MORE IN TUNE WITH YOUR WORLD</div>
          <h1 className="welcome-title">Meet the robot that <span>notices.</span></h1>
          <p className="welcome-description">
            A playful space where real-world sounds, movement, and motion bring Robo to life.
            Your sensors stay yours—everything happens right here in your browser.
          </p>

          <button className="welcome-cta" type="button" onClick={onEnter}>
            <span>Explore the playground</span><ArrowRight size={18} />
          </button>
          <div className="welcome-privacy-note"><LockKeyhole size={14} /><span>No sign-up. No uploads. Just you and Robo.</span></div>

          <div className="welcome-sensors" aria-label="Available sensor modes">
            {sensorModes.map(({ icon: Icon, label, detail }) => (
              <div className="welcome-sensor" key={label}>
                <span className="welcome-sensor__icon"><Icon size={16} /></span>
                <span><b>{label}</b><small>{detail}</small></span>
              </div>
            ))}
          </div>
        </section>

        <section className="welcome-showcase" aria-label="Meet Robo">
          <div className="welcome-showcase__glow" />
          <div className="welcome-showcase__grid" />
          <div className="welcome-showcase__top">
            <span><i /> COMPANION UNIT</span>
            <span>RB—01</span>
          </div>
          <Robot mood="robot--calm" activity="Ready when you are" active={false} />
          <div className="welcome-ready-card">
            <span className="welcome-ready-card__icon"><Sparkles size={16} /></span>
            <span><b>Robo is ready to meet you</b><small>Choose a sensor when you arrive</small></span>
            <span className="welcome-ready-card__dot" />
          </div>
          <div className="welcome-showcase__caption">CURIOUS BY DESIGN <span>·</span> PRIVATE BY NATURE</div>
        </section>
      </div>

      <footer className="welcome-footer">
        <span><span className="welcome-footer__dot" /> BUILT FOR REAL-WORLD CURIOSITY</span>
        <span>CAMERA, MIC &amp; MOTION <i>·</i> PROCESSED ON THIS DEVICE</span>
      </footer>
    </main>
  );
}
