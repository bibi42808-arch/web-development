import { useCallback, useEffect, useRef, useState } from 'react';

const initialState = {
  microphone: 'off',
  camera: 'off',
  motion: 'off',
  soundLevel: 0,
  cameraMovement: 0,
  motionLevel: 0,
  motionVector: { x: 0, y: 0, z: 0 },
  error: '',
};

function readableMediaError(error, kind) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return `${kind} permission was denied. Allow access in your browser settings and try again.`;
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return `No ${kind.toLowerCase()} device was found. Connect a device and try again.`;
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return `${kind} is busy in another app. Close that app and try again.`;
  }
  if (!window.isSecureContext) {
    return `${kind} access requires HTTPS or localhost. Open this playground on a secure connection.`;
  }
  return `Could not start ${kind.toLowerCase()}. Check browser support and device settings.`;
}

export default function useSensors() {
  const [sensors, setSensors] = useState(initialState);
  const [videoNode, setVideoNode] = useState(null);
  const audioStreamRef = useRef(null);
  const videoStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioFrameRef = useRef(0);
  const audioRequestIdRef = useRef(0);
  const videoCanvasRef = useRef(null);
  const videoFrameRef = useRef(0);
  const videoRequestIdRef = useRef(0);
  const motionRequestIdRef = useRef(0);
  const motionPreviousRef = useRef(null);
  const motionTimerRef = useRef(0);
  const aliveRef = useRef(false);

  const update = useCallback((patch) => {
    if (aliveRef.current) setSensors((current) => ({ ...current, ...patch }));
  }, []);

  const stopMicrophone = useCallback(() => {
    audioRequestIdRef.current += 1;
    cancelAnimationFrame(audioFrameRef.current);
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    audioContextRef.current = null;
    update({ microphone: 'off', soundLevel: 0 });
  }, [update]);

  const startMicrophone = useCallback(async () => {
    const requestId = ++audioRequestIdRef.current;
    if (!window.isSecureContext && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      update({ microphone: 'error', error: 'Microphone access requires HTTPS or localhost. Open this playground on a secure connection.' });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      update({ microphone: 'error', error: 'Microphone access is not supported in this browser.' });
      return;
    }
    update({ microphone: 'starting', error: '' });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (requestId !== audioRequestIdRef.current || !aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      audioStreamRef.current = stream;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Web Audio API is not supported in this browser.');
      const context = new AudioContextClass();
      audioContextRef.current = context;
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let lastUpdate = 0;
      update({ microphone: 'on', error: '' });

      const sample = (now) => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (let index = 0; index < samples.length; index += 1) {
          const value = (samples[index] - 128) / 128;
          sum += value * value;
        }
        const rms = Math.sqrt(sum / samples.length);
        if (now - lastUpdate >= 90) {
          lastUpdate = now;
          update({ soundLevel: Math.min(100, Math.round(rms * 240)) });
        }
        audioFrameRef.current = requestAnimationFrame(sample);
      };
      audioFrameRef.current = requestAnimationFrame(sample);
    } catch (error) {
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close();
      audioContextRef.current = null;
      if (requestId !== audioRequestIdRef.current || !aliveRef.current) return;
      update({ microphone: 'error', error: readableMediaError(error, 'Microphone') });
    }
  }, [update]);

  const stopCamera = useCallback(() => {
    videoRequestIdRef.current += 1;
    cancelAnimationFrame(videoFrameRef.current);
    videoStreamRef.current?.getTracks().forEach((track) => track.stop());
    videoStreamRef.current = null;
    if (videoNode) videoNode.srcObject = null;
    videoCanvasRef.current = null;
    update({ camera: 'off', cameraMovement: 0 });
  }, [update, videoNode]);

  const startCamera = useCallback(async () => {
    const requestId = ++videoRequestIdRef.current;
    if (!window.isSecureContext && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      update({ camera: 'error', error: 'Camera access requires HTTPS or localhost. Open this playground on a secure connection.' });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      update({ camera: 'error', error: 'Camera access is not supported in this browser.' });
      return;
    }
    update({ camera: 'starting', error: '' });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (requestId !== videoRequestIdRef.current || !aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      videoStreamRef.current = stream;
      if (videoNode) {
        videoNode.srcObject = stream;
        await videoNode.play();
      }
      if (requestId !== videoRequestIdRef.current || !aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      update({ camera: 'on', error: '' });
      let previous = null;
      let lastSample = 0;
      const sample = (now) => {
        if (!videoNode || videoNode.readyState < 2) {
          videoFrameRef.current = requestAnimationFrame(sample);
          return;
        }
        if (now - lastSample >= 160) {
          lastSample = now;
          const canvas = videoCanvasRef.current || document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 48;
          videoCanvasRef.current = canvas;
          const context = canvas.getContext('2d', { willReadFrequently: true });
          context.drawImage(videoNode, 0, 0, canvas.width, canvas.height);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          if (previous) {
            let difference = 0;
            for (let index = 0; index < pixels.length; index += 4) {
              difference += (Math.abs(pixels[index] - previous[index])
                + Math.abs(pixels[index + 1] - previous[index + 1])
                + Math.abs(pixels[index + 2] - previous[index + 2])) / 3;
            }
            const averageDifference = difference / (pixels.length / 4);
            update({ cameraMovement: Math.min(100, Math.round(averageDifference * 1.7)) });
          }
          previous = new Uint8ClampedArray(pixels);
        }
        videoFrameRef.current = requestAnimationFrame(sample);
      };
      videoFrameRef.current = requestAnimationFrame(sample);
    } catch (error) {
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
      if (requestId !== videoRequestIdRef.current || !aliveRef.current) return;
      update({ camera: 'error', error: readableMediaError(error, 'Camera') });
    }
  }, [update, videoNode]);

  const stopMotion = useCallback(() => {
    motionRequestIdRef.current += 1;
    window.removeEventListener('devicemotion', onDeviceMotion);
    window.clearTimeout(motionTimerRef.current);
    motionPreviousRef.current = null;
    update({ motion: 'off', motionLevel: 0, motionVector: { x: 0, y: 0, z: 0 } });
  }, [update]);

  const onDeviceMotion = useCallback((event) => {
    const acceleration = event.acceleration;
    const gravity = event.accelerationIncludingGravity;
    const vector = acceleration && [acceleration.x, acceleration.y, acceleration.z].every(Number.isFinite)
      ? { x: acceleration.x, y: acceleration.y, z: acceleration.z }
      : gravity && [gravity.x, gravity.y, gravity.z].every(Number.isFinite)
        ? { x: gravity.x, y: gravity.y, z: gravity.z }
        : null;
    if (!vector) return;

    window.clearTimeout(motionTimerRef.current);
    const previous = motionPreviousRef.current;
    const delta = previous
      ? Math.sqrt((vector.x - previous.x) ** 2 + (vector.y - previous.y) ** 2 + (vector.z - previous.z) ** 2)
      : 0;
    motionPreviousRef.current = vector;
    update({
      motionVector: {
        x: Number(vector.x.toFixed(1)),
        y: Number(vector.y.toFixed(1)),
        z: Number(vector.z.toFixed(1)),
      },
      motionLevel: Math.min(100, Math.round(delta * 12)),
    });
  }, [update]);

  const startMotion = useCallback(async () => {
    const requestId = ++motionRequestIdRef.current;
    if (!('DeviceMotionEvent' in window)) {
      update({ motion: 'error', error: 'Device motion is unavailable. Try a supported mobile device.' });
      return;
    }
    update({ motion: 'starting', error: '' });
    try {
      if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
        const permission = await window.DeviceMotionEvent.requestPermission();
        if (requestId !== motionRequestIdRef.current || !aliveRef.current) return;
        if (permission !== 'granted') {
          update({ motion: 'error', error: 'Motion permission was not granted. Allow it in your browser settings.' });
          return;
        }
      }
      if (requestId !== motionRequestIdRef.current || !aliveRef.current) return;
      window.addEventListener('devicemotion', onDeviceMotion);
      update({ motion: 'on', error: '' });
      motionTimerRef.current = window.setTimeout(() => {
        if (requestId !== motionRequestIdRef.current) return;
        window.removeEventListener('devicemotion', onDeviceMotion);
        update({ motion: 'error', error: 'No device-motion events were received. This browser or device may not provide a motion sensor.' });
      }, 2500);
    } catch (error) {
      if (requestId !== motionRequestIdRef.current || !aliveRef.current) return;
      update({
        motion: 'error',
        error: error?.name === 'NotAllowedError'
          ? 'Motion permission was denied. Allow it in your browser settings.'
          : 'Could not start motion sensing. Check browser support and settings.',
      });
    }
  }, [onDeviceMotion, update]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      audioRequestIdRef.current += 1;
      videoRequestIdRef.current += 1;
      motionRequestIdRef.current += 1;
      cancelAnimationFrame(audioFrameRef.current);
      cancelAnimationFrame(videoFrameRef.current);
      window.clearTimeout(motionTimerRef.current);
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close();
      window.removeEventListener('devicemotion', onDeviceMotion);
    };
  }, [onDeviceMotion]);

  return {
    sensors,
    setVideoNode,
    startMicrophone,
    stopMicrophone,
    startCamera,
    stopCamera,
    startMotion,
    stopMotion,
  };
}
