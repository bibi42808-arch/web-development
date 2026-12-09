import { useEffect, useState } from 'react';
import {
  ArrowRight, AudioLines, Bot, Check, Cpu, Eye, EyeOff, Github, LockKeyhole,
  Mail, ShieldCheck, Smartphone, Sparkles, UserRound,
} from 'lucide-react';
import { isSupabaseConfigured, setRememberSession, supabase } from '../lib/supabase.js';

const sensorModes = [
  { icon: ShieldCheck, label: 'Privacy first', detail: 'Sensor input stays local' },
  { icon: AudioLines, label: 'Wellness cues', detail: 'Posture, sound & movement' },
  { icon: Cpu, label: 'Any device', detail: 'Phone or desktop browser' },
];

const configurationMessage = 'Connect Supabase to enable account sign-in. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your local environment.';

export default function AuthScreen({ mode, onModeChange, onEnterGuest, initialError }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(initialError ? { type: 'error', text: initialError } : null);
  const isRecovery = mode === 'recovery';
  const isEmailMode = mode === 'login' || mode === 'signup';
  const isPasswordMode = isEmailMode || isRecovery;
  const isSignup = mode === 'signup';

  useEffect(() => {
    if (initialError) setNotice({ type: 'error', text: initialError });
  }, [initialError]);

  const changeMode = (nextMode) => {
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
    onModeChange(nextMode);
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setNotice(null);

    if ((isSignup || isRecovery) && password !== confirmPassword) {
      setNotice({ type: 'error', text: 'Those passwords do not match. Please check and try again.' });
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setNotice({ type: 'error', text: configurationMessage });
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        setRememberSession(remember);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setNotice({ type: 'success', text: 'Signed in. Opening your playground…' });
      } else if (isSignup) {
        setRememberSession(remember);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.href.split(/[?#]/)[0] },
        });
        if (error) throw error;
        setNotice({
          type: 'success',
          text: data.session
            ? 'Your account is ready. Opening the playground…'
            : 'Check your email for a confirmation link to finish creating your account.',
        });
      } else if (mode === 'forgot') {
        const recoveryUrl = new URL(window.location.href);
        recoveryUrl.searchParams.set('view', 'recovery');
        recoveryUrl.hash = '';
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: recoveryUrl.toString() });
        if (error) throw error;
        setNotice({ type: 'success', text: 'If an account exists for that address, a reset link is on its way.' });
      } else if (isRecovery) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setNotice({ type: 'success', text: 'Password updated. Your playground is ready.' });
        onModeChange('login');
      }
    } catch (error) {
      setNotice({
        type: 'error',
        text: error instanceof Error ? error.message : 'Authentication failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const continueWithProvider = async (provider) => {
    setNotice(null);
    if (!isSupabaseConfigured || !supabase) {
      setNotice({ type: 'error', text: configurationMessage });
      return;
    }

    setRememberSession(remember);
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.href.split(/[?#]/)[0] },
      });
      if (error) throw error;
      if (!data.url) {
        setNotice({ type: 'error', text: `${provider} sign-in could not be started. Check that the provider is enabled in Supabase.` });
      }
    } catch (error) {
      setNotice({
        type: 'error',
        text: error instanceof Error ? error.message : `${provider} sign-in could not be started.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const heading = isRecovery
    ? 'Choose a new password'
    : mode === 'forgot' ? 'Reset your password'
      : isSignup ? 'Create your account' : 'Welcome back!';
  const subtitle = isRecovery
    ? 'Make it strong, then jump back into the playground.'
    : mode === 'forgot' ? 'We’ll email you a secure password reset link.'
      : isSignup ? 'Create an account to continue your RoboSense journey.'
        : 'Sign in to continue your Robo journey.';
  const submitLabel = isRecovery ? 'Update password'
    : mode === 'forgot' ? 'Send reset link'
      : isSignup ? 'Create account' : 'Login';

  return (
    <main className="welcome-screen auth-screen">
      <div className="auth-ambient-lights" aria-hidden="true">
        <span className="auth-light auth-light--blue" />
        <span className="auth-light auth-light--violet" />
        <span className="auth-light auth-light--cyan" />
      </div>
      <header className="welcome-topbar">
        <a className="brand" href="#auth-home" aria-label="RoboSense home">
          <span className="brand-mark"><Bot size={21} strokeWidth={1.8} /></span>
          <span className="brand-name">robo<span>sense</span><small>AI PLAYGROUND</small></span>
        </a>
        <nav className="auth-nav" aria-label="Main navigation">
          <a href="#auth-home">Home</a>
          <a href="#auth-features">Features</a>
          <a href="#auth-about">About</a>
        </nav>
        <button className="auth-top-signup" type="button" onClick={() => changeMode('signup')} disabled={submitting}>
          <UserRound size={14} /> Sign up
        </button>
      </header>

      <div className="welcome-layout auth-layout" id="auth-home">
        <section className="welcome-intro auth-intro">
          <div className="welcome-eyebrow"><Sparkles size={14} /> YOUR SENSORS. YOUR SIDEKICK.</div>
          <h1 className="welcome-title">Welcome to <span>RoboSense AI!</span></h1>
          <p className="welcome-description">
            Meet your privacy-first wellness companion. Robo checks posture alignment, movement, and ambient sound right in your browser—without storing sensor data or diagnosing your health.
          </p>

          <div className="auth-robot-scene">
            <div className="auth-speech-bubble">A little awareness<br />goes a long way. <span>✦</span></div>
            <div className="auth-floating-icon auth-floating-icon--camera"><Eye size={21} /></div>
            <div className="auth-floating-icon auth-floating-icon--sound"><AudioLines size={20} /></div>
            <div className="auth-floating-icon auth-floating-icon--motion"><Smartphone size={20} /></div>
            <img className="auth-robot-illustration" src={`${import.meta.env.BASE_URL}images/auth-robot-hero.svg`} alt="Robo, a friendly neon robot on a glowing sensor platform" />
          </div>

          <div className="welcome-sensors auth-features" id="auth-features" aria-label="RoboSense features">
            {sensorModes.map(({ icon: Icon, label, detail }) => (
              <div className="welcome-sensor" key={label}>
                <span className="welcome-sensor__icon"><Icon size={16} /></span>
                <span><b>{label}</b><small>{detail}</small></span>
              </div>
            ))}
          </div>
        </section>

        <section className="auth-panel" aria-label="Account access">
          <div className="auth-panel__glow" />
          {isEmailMode && (
            <div className="auth-tabs" role="tablist" aria-label="Account options">
              <button id="auth-login-tab" type="button" role="tab" aria-selected={!isSignup} className={!isSignup ? 'auth-tab auth-tab--active' : 'auth-tab'} onClick={() => changeMode('login')} disabled={submitting}>
                <UserRound size={16} /> Login
              </button>
              <button id="auth-signup-tab" type="button" role="tab" aria-selected={isSignup} className={isSignup ? 'auth-tab auth-tab--active' : 'auth-tab'} onClick={() => changeMode('signup')} disabled={submitting}>
                <UserRound size={16} /> Sign Up
              </button>
            </div>
          )}

          <div className="auth-form-content" role={isEmailMode ? 'tabpanel' : undefined} aria-labelledby={isEmailMode ? `auth-${mode}-tab` : undefined}>
            <span className="section-kicker">ROBOSENSE AI ACCOUNT</span>
            <h2>{heading}</h2>
            <p className="auth-subtitle">{subtitle}</p>

            {!isSupabaseConfigured && (
              <div className="auth-config-note" role="status">
                <ShieldCheck size={16} />
                <span>Secure sign-in needs your Supabase project settings. Guest mode is ready to use.</span>
              </div>
            )}
            {notice && (
              <div className={`auth-notice auth-notice--${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
                {notice.type === 'success' ? <Check size={15} /> : <ShieldCheck size={15} />}
                <span>{notice.text}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={submitForm}>
              {mode !== 'recovery' && (
                <label className="auth-field">
                  <span className="sr-only">Email address</span>
                  <Mail size={17} />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </label>
              )}

              {isPasswordMode && (
                <label className="auth-field">
                  <span className="sr-only">{isRecovery ? 'New password' : 'Password'}</span>
                  <LockKeyhole size={17} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete={isSignup || isRecovery ? 'new-password' : 'current-password'}
                    placeholder={isRecovery ? 'Create a new password' : 'Enter your password'}
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button className="auth-password-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </label>
              )}

              {(isSignup || isRecovery) && (
                <label className="auth-field">
                  <span className="sr-only">Confirm password</span>
                  <LockKeyhole size={17} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirm-password"
                    autoComplete="new-password"
                    placeholder="Confirm your password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                </label>
              )}

              {mode === 'login' && (
                <div className="auth-form-options">
                  <label className="auth-remember">
                    <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                    <span>Remember me</span>
                  </label>
                  <button className="auth-text-button" type="button" onClick={() => changeMode('forgot')}>Forgot password?</button>
                </div>
              )}

              {isRecovery && (
                <p className="auth-recovery-note">Reset link verified. Choose a new password to secure your account.</p>
              )}

              <button className="auth-submit" type="submit" disabled={submitting}>
                <ArrowRight size={17} /> {submitting ? 'Please wait…' : submitLabel}
              </button>
            </form>

            {isEmailMode && (
              <>
                <div className="auth-divider"><span /> or continue with <span /></div>
                <div className="auth-social-buttons">
                  <button type="button" onClick={() => continueWithProvider('google')} disabled={submitting}>
                    <span className="google-mark">G</span> Continue with Google
                  </button>
                  <button type="button" onClick={() => continueWithProvider('github')} disabled={submitting}>
                    <Github size={16} /> Continue with GitHub
                  </button>
                </div>
              </>
            )}

            {(mode === 'forgot' || isRecovery) && (
              <button className="auth-text-button auth-back-button" type="button" onClick={() => changeMode('login')}>
                Back to login
              </button>
            )}

            {!isRecovery && (
              <div className="auth-bottom-note">
                {isSignup ? (
                  <>Already have an account? <button type="button" onClick={() => changeMode('login')}>Login</button></>
                ) : (
                  <>Just exploring? <button type="button" onClick={onEnterGuest}>Continue as guest</button></>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <footer className="welcome-footer auth-footer" id="auth-about">
        <span><span className="welcome-footer__dot" /> SENSOR INPUT STAYS ON YOUR DEVICE</span>
        <span><LockKeyhole size={12} /> {isSupabaseConfigured ? 'AUTHENTICATION SECURED BY SUPABASE' : 'AUTH SETUP OPTIONAL · USE GUEST MODE'}</span>
      </footer>
    </main>
  );
}
