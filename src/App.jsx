import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, AudioLines, Check, ChevronDown,
  CircleHelp, Cpu, Eye, LockKeyhole, LogOut, Mic2, Radio, ShieldCheck, Smartphone, Waves, X,
} from 'lucide-react';
import Robot from './components/Robot.jsx';
import SensorCard from './components/SensorCard.jsx';
import WellnessPanel from './components/WellnessPanel.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import useSensors from './hooks/useSensors.js';
import { supabase } from './lib/supabase.js';

const modes = [
  { id: 'sound', name: 'Sound mode', detail: 'React to your voice', icon: AudioLines, sensor: 'microphone' },
  { id: 'vision', name: 'Vision mode', detail: 'Notice what moves', icon: Eye, sensor: 'camera' },
  { id: 'motion', name: 'Motion mode', detail: 'Feel every tilt', icon: Smartphone, sensor: 'motion' },
];

export default function App() {
  const {
    sensors, setVideoNode, startMicrophone, stopMicrophone,
    startCamera, stopCamera, startMotion, stopMotion,
  } = useSensors();
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authMessage, setAuthMessage] = useState('');
  const [guestMode, setGuestMode] = useState(false);
  const [mode, setMode] = useState('sound');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [dismissedError, setDismissedError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return undefined;
    }

    let mounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      setAuthUser(session?.user ?? null);
      if (session) setAuthMessage('');
      if (event === 'PASSWORD_RECOVERY') setAuthMode('recovery');
      if (event === 'SIGNED_OUT') setAuthMode('login');
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) setAuthMessage(error.message);
        setAuthUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch((error) => {
        if (!mounted) return;
        setAuthMessage(error instanceof Error ? error.message : 'Unable to load your sign-in session.');
        setAuthReady(true);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const activeMode = modes.find((item) => item.id === mode);
  const movementLevel = mode === 'vision' ? sensors.cameraMovement : sensors.motionLevel;
  const focusedLevel = mode === 'sound' ? sensors.soundLevel : movementLevel;
  const active = sensors.microphone === 'on' || sensors.camera === 'on' || sensors.motion === 'on';
  const focusedSensorOn = sensors[activeMode.sensor] === 'on';
  const mood = useMemo(() => {
    if (focusedLevel > 55) return 'robot--excited';
    if (focusedLevel > 18 && focusedSensorOn) return 'robot--curious';
    return 'robot--calm';
  }, [focusedLevel, focusedSensorOn]);
  const activity = focusedSensorOn
    ? mode === 'sound' ? (sensors.soundLevel > 55 ? 'That was a loud one!' : sensors.soundLevel > 18 ? 'Listening closely' : 'Listening for a sound')
      : mode === 'vision' ? (sensors.cameraMovement > 18 ? 'I see you moving!' : 'Watching for movement')
        : (sensors.motionLevel > 30 ? 'Whoa, nice shake!' : 'Feeling the motion')
    : `${activeMode.name} selected · activate ${activeMode.sensor === 'microphone' ? 'mic' : activeMode.sensor}`;
  const dismissibleError = sensors.error && sensors.error !== dismissedError ? sensors.error : '';

  const startMic = () => {
    setDismissedError('');
    return startMicrophone();
  };
  const startCameraSensor = () => {
    setDismissedError('');
    return startCamera();
  };
  const startMotionSensor = () => {
    setDismissedError('');
    return startMotion();
  };

  const stopAllSensors = () => {
    stopMicrophone();
    stopCamera();
    stopMotion();
  };

  const signOut = async () => {
    stopAllSensors();
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setAuthMessage(error.message);
      else setAuthMessage('');
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'Unable to sign out right now.');
    }
  };

  if (!authReady) {
    return <main className="auth-loading" aria-live="polite"><span className="auth-loading__spinner" /> Securing your RoboSense session…</main>;
  }

  if ((!authUser || authMode === 'recovery') && !guestMode) {
    return (
      <AuthScreen
        mode={authMode}
        onModeChange={setAuthMode}
        onEnterGuest={() => { setGuestMode(true); setAuthMessage(''); }}
        initialError={authMessage}
      />
    );
  }

  return (
    <main className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true">
        <span className="ambient-orb ambient-orb--cyan" />
        <span className="ambient-orb ambient-orb--purple" />
        <span className="ambient-orb ambient-orb--mint" />
      </div>
      <header className="topbar">
        <a className="brand" href="#" aria-label="RoboSense home">
          <span className="brand-mark"><Cpu size={21} strokeWidth={1.8} /></span>
          <span className="brand-name">robo<span>sense</span><small>AI PLAYGROUND</small></span>
        </a>
        <div className="topbar-center"><span className="live-indicator"><i /> PLAYGROUND LIVE</span><span className="topbar-divider" /><span className="workspace-label">WELLNESS STUDIO</span></div>
        <div className="topbar-actions">
          {authUser ? (
            <>
              <span className="account-email">{authUser.email}</span>
              <button className="account-action" type="button" onClick={signOut}><LogOut size={14} /><span>Sign out</span></button>
            </>
          ) : (
            <button className="account-action" type="button" onClick={() => { stopAllSensors(); setGuestMode(false); }}><span>Sign in</span></button>
          )}
          <button className="privacy-trigger" type="button" onClick={() => setPrivacyOpen(true)}><ShieldCheck size={16} /><span>Privacy first</span><ChevronDown size={14} /></button>
        </div>
      </header>

      <div className="dashboard">
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR SENSORS, YOUR PLAYGROUND</div>
            <h1>Meet <span>Robo.</span><br className="mobile-break" /> Your wellness companion.</h1>
            <p className="welcome-copy">Check posture, movement, and ambient sound with live sensor feedback. Robo helps you tune into your workspace—without diagnosing your health.</p>
          </div>
          <div className="session-chip"><span className="session-icon"><Radio size={16} /></span><span><b>SESSION 01</b><small>Ready when you are</small></span><i /></div>
        </section>

        <section className="playground-grid">
          <div className="hero-panel glass-panel">
            <div className="panel-heading">
              <div><span className="section-kicker">ROBOT COMPANION</span><h2>Robo's playground</h2></div>
              <span className="robot-id"><span /> RB-01</span>
            </div>
            <Robot mood={mood} activity={activity} active={active} />
            <div className="mode-selector">
              <div className="mode-heading"><span>INTERACTION MODE</span><span className="mode-hint"><CircleHelp size={13} /> Pick how Robo reacts</span></div>
              <div className="mode-options">
                {modes.map(({ id, name, detail, icon: Icon }) => (
                  <button key={id} type="button" className={`mode-option ${mode === id ? 'mode-option--selected' : ''}`} onClick={() => setMode(id)} aria-pressed={mode === id}>
                    <span className="mode-option__icon"><Icon size={17} /></span>
                    <span className="mode-option__copy"><b>{name}</b><small>{detail}</small></span>
                    {mode === id && <span className="mode-check"><Check size={12} /></span>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <aside className="sensor-column">
            <div className="sensor-column-heading"><div><span className="section-kicker">INPUT / OUTPUT</span><h2>Sensor deck</h2></div><span className="sensor-count">{[sensors.camera, sensors.microphone, sensors.motion].filter((status) => status === 'on').length} / 3 ON</span></div>
            <div className="sensor-stack">
              <SensorCard type="microphone" title="Microphone" description="Robo listens for your sound." status={sensors.microphone} level={sensors.soundLevel} onStart={startMic} onStop={stopMicrophone} />
              <SensorCard type="camera" title="Camera" description="Local motion and posture alignment check." status={sensors.camera} level={sensors.cameraMovement} onStart={startCameraSensor} onStop={stopCamera} videoRef={setVideoNode} />
              <SensorCard type="motion" title="Motion sensor" description="Device acceleration detects movement." status={sensors.motion} level={sensors.motion === 'on' ? sensors.motionLevel : 0} onStart={startMotionSensor} onStop={stopMotion} vector={sensors.motionVector} />
            </div>
          </aside>
        </section>

        <section className="telemetry-panel glass-panel" aria-label="Live sensor telemetry">
          <div className="telemetry-title"><span className="telemetry-icon"><Waves size={16} /></span><div><span className="section-kicker">LIVE TELEMETRY</span><h2>Signal overview</h2></div></div>
          <div className="telemetry-stats">
            <div className="telemetry-stat"><span className="stat-label"><Mic2 size={13} /> SOUND LEVEL</span><strong>{sensors.soundLevel}<small>%</small></strong><div className="mini-track"><i style={{ width: `${sensors.soundLevel}%` }} /></div></div>
            <div className="telemetry-stat"><span className="stat-label"><Activity size={13} /> MOVEMENT</span><strong>{movementLevel}<small>%</small></strong><div className="mini-track mini-track--purple"><i style={{ width: `${movementLevel}%` }} /></div></div>
            <div className="telemetry-stat"><span className="stat-label"><Radio size={13} /> ACTIVE INPUTS</span><strong>{[sensors.microphone, sensors.camera, sensors.motion].filter((status) => status === 'on').length}<small> / 3</small></strong><div className="input-dots">{[sensors.microphone, sensors.camera, sensors.motion].map((status, index) => <i key={index} className={status === 'on' ? 'input-dot--on' : ''} />)}</div></div>
          </div>
          <div className="signal-note"><span className="signal-live"><i /> LIVE</span><span>Signals are measured in real time, on this device.</span></div>
        </section>

        <WellnessPanel sensors={sensors} />

        <footer className="page-footer">
          <div className="footer-privacy"><LockKeyhole size={14} /><span><b>Private by design.</b> Your camera and microphone never leave this device.</span></div>
          <button type="button" className="footer-details" onClick={() => setPrivacyOpen(true)}>How your data is handled <ArrowUpRight size={13} /></button>
          <span className="footer-version">ROBOSENSE AI <i>·</i> V1.0</span>
        </footer>
      </div>

      {dismissibleError && (
        <div className="error-toast" role="alert">
          <span className="error-icon"><X size={15} /></span><p>{dismissibleError}</p>
          <button type="button" aria-label="Dismiss error" onClick={() => setDismissedError(dismissibleError)}><X size={16} /></button>
        </div>
      )}
      {authMessage && (
        <div className="error-toast" role="alert">
          <span className="error-icon"><X size={15} /></span><p>{authMessage}</p>
          <button type="button" aria-label="Dismiss sign-in error" onClick={() => setAuthMessage('')}><X size={16} /></button>
        </div>
      )}
      {privacyOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPrivacyOpen(false); }}>
          <section className="privacy-modal" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
            <button type="button" className="modal-close" aria-label="Close privacy details" onClick={() => setPrivacyOpen(false)}><X size={18} /></button>
            <div className="modal-shield"><ShieldCheck size={22} /></div>
            <span className="section-kicker">YOUR PRIVACY COMES FIRST</span>
            <h2 id="privacy-title">Sensor processing stays here.</h2>
            <p>Camera frames, microphone audio, pose landmarks, and sensor readings are processed in your browser and never sent to a server. The MediaPipe library may send limited technical performance metrics to Google; these do not include your media or pose landmarks. If you sign in, Supabase handles your account email and authentication session.</p>
            <ul>
              <li><Check size={15} /><span><b>Camera:</b> frames are compared in memory on this device; no images are stored or sent.</span></li>
              <li><Check size={15} /><span><b>Microphone:</b> sound level is measured locally; no audio is recorded or sent.</span></li>
              <li><Check size={15} /><span><b>Posture:</b> head and shoulder landmarks are checked in memory; no images or landmarks are uploaded or saved.</span></li>
              <li><Check size={15} /><span><b>Motion:</b> acceleration is used only while the sensor is active; values are not saved.</span></li>
              <li><Check size={15} /><span><b>Account:</b> sign-in details are handled by Supabase; they are separate from sensor data.</span></li>
              <li><Check size={15} /><span>Switching a sensor off immediately stops its media stream or listener.</span></li>
            </ul>
            <button type="button" className="modal-done" onClick={() => setPrivacyOpen(false)}>Got it <ArrowDownRight size={15} /></button>
          </section>
        </div>
      )}
    </main>
  );
}
