import { useCallback, useEffect, useRef, useState } from 'react';
import { evaluatePosture } from '../lib/posture.js';
import { normalizeFrameMotion, normalizeMotionLevel, normalizeSoundLevel, smoothSensorLevel } from '../lib/sensorLevels.js';

const VISION_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const POSTURE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const initialState = {
  microphone: 'off',
  camera: 'off',
  motion: 'off',
  soundLevel: 0,
  cameraMovement: 0,
  motionLevel: 0,
  motionVector: { x: 0, y: 0, z: 0 },
  posture: {
    status: 'off',
    score: null,
    confidence: 0,
    cue: 'Start the camera for a local head-and-shoulder alignment check.',
  },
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
  const poseLandmarkerRef = useRef(null);
  const poseFrameRef = useRef(0);
  const poseRequestIdRef = useRef(0);
  const postureScoreRef = useRef(null);
  const motionRequestIdRef = useRef(0);
  const motionPreviousRef = useRef(null);
  const motionTimerRef = useRef(0);
  const motionDecayRef = useRef(0);
  const motionLevelRef = useRef(0);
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
      let level = 0;
      if (context.state === 'suspended') await context.resume();
      if (requestId !== audioRequestIdRef.current || !aliveRef.current) return;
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
          level = smoothSensorLevel(level, normalizeSoundLevel(rms), 0.65);
          update({ soundLevel: level });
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

  const stopPostureTracking = useCallback(() => {
    poseRequestIdRef.current += 1;
    cancelAnimationFrame(poseFrameRef.current);
    poseFrameRef.current = 0;
    poseLandmarkerRef.current?.close();
    poseLandmarkerRef.current = null;
    postureScoreRef.current = null;
    update({
      posture: {
        status: 'off',
        score: null,
        confidence: 0,
        cue: 'Start the camera for a local head-and-shoulder alignment check.',
      },
    });
  }, [update]);

  const stopCamera = useCallback(() => {
    videoRequestIdRef.current += 1;
    cancelAnimationFrame(videoFrameRef.current);
    videoStreamRef.current?.getTracks().forEach((track) => track.stop());
    videoStreamRef.current = null;
    if (videoNode) videoNode.srcObject = null;
    videoCanvasRef.current = null;
    stopPostureTracking();
    update({ camera: 'off', cameraMovement: 0 });
  }, [stopPostureTracking, update, videoNode]);

  const startPostureTracking = useCallback(async (videoNode, cameraRequestId) => {
    const requestId = ++poseRequestIdRef.current;
    postureScoreRef.current = null;
    update({
      posture: {
        status: 'loading',
        score: null,
        confidence: 0,
        cue: 'Loading the on-device posture model. Camera motion sensing is already active.',
      },
    });

    if (!videoNode) {
      update({
        posture: {
          status: 'unavailable',
          score: null,
          confidence: 0,
          cue: 'The camera preview is unavailable, so posture alignment cannot be checked.',
        },
      });
      return;
    }

    try {
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks(VISION_WASM_URL);
      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: POSTURE_MODEL_URL },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      if (!aliveRef.current || requestId !== poseRequestIdRef.current || cameraRequestId !== videoRequestIdRef.current) {
        landmarker.close();
        return;
      }

      poseLandmarkerRef.current = landmarker;
      update({
        posture: {
          status: 'tracking',
          score: null,
          confidence: 0,
          cue: 'Center your head and shoulders in the camera view.',
        },
      });

      let lastSample = 0;
      const sample = (timestamp) => {
        if (!aliveRef.current || requestId !== poseRequestIdRef.current || cameraRequestId !== videoRequestIdRef.current) return;
        if (timestamp - lastSample >= 300 && videoNode.readyState >= 2) {
          lastSample = timestamp;
          try {
            const result = landmarker.detectForVideo(videoNode, timestamp);
            const reading = evaluatePosture(result.landmarks?.[0]);
            if (!reading) {
              postureScoreRef.current = null;
              update({
                posture: {
                  status: 'waiting',
                  score: null,
                  confidence: 0,
                  cue: 'Keep your face and both shoulders visible to check alignment.',
                },
              });
            } else {
              const previous = postureScoreRef.current;
              const score = previous === null
                ? reading.score
                : Math.round(previous * 0.65 + reading.score * 0.35);
              postureScoreRef.current = score;
              update({
                posture: {
                  status: 'tracking',
                  score,
                  confidence: reading.confidence,
                  cue: reading.cue,
                },
              });
            }
          } catch (error) {
            console.error('Local posture estimation stopped unexpectedly.', error);
            poseLandmarkerRef.current?.close();
            poseLandmarkerRef.current = null;
            update({
              posture: {
                status: 'unavailable',
                score: null,
                confidence: 0,
                cue: 'Posture estimation stopped. Camera movement sensing is still available; restart the camera to try again.',
              },
            });
            return;
          }
        }
        poseFrameRef.current = requestAnimationFrame(sample);
      };
      poseFrameRef.current = requestAnimationFrame(sample);
    } catch (error) {
      if (!aliveRef.current || requestId !== poseRequestIdRef.current || cameraRequestId !== videoRequestIdRef.current) return;
      console.error('Unable to load the local posture model.', error);
      update({
        posture: {
          status: 'unavailable',
          score: null,
          confidence: 0,
          cue: 'Posture analysis could not load. Check your connection; camera movement sensing remains available.',
        },
      });
    }
  }, [update]);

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
      let movementLevel = 0;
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
            movementLevel = smoothSensorLevel(movementLevel, normalizeFrameMotion(previous, pixels), 0.68);
            update({ cameraMovement: movementLevel });
          }
          previous = new Uint8ClampedArray(pixels);
        }
        videoFrameRef.current = requestAnimationFrame(sample);
      };
      videoFrameRef.current = requestAnimationFrame(sample);
      void startPostureTracking(videoNode, requestId);
    } catch (error) {
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
      if (requestId !== videoRequestIdRef.current || !aliveRef.current) return;
      update({ camera: 'error', error: readableMediaError(error, 'Camera') });
    }
  }, [startPostureTracking, update, videoNode]);

  const stopMotion = useCallback(() => {
    motionRequestIdRef.current += 1;
    window.removeEventListener('devicemotion', onDeviceMotion);
    window.clearTimeout(motionTimerRef.current);
    window.clearTimeout(motionDecayRef.current);
    motionPreviousRef.current = null;
    motionLevelRef.current = 0;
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
    window.clearTimeout(motionDecayRef.current);
    const previous = motionPreviousRef.current;
    const delta = previous
      ? Math.sqrt((vector.x - previous.x) ** 2 + (vector.y - previous.y) ** 2 + (vector.z - previous.z) ** 2)
      : 0;
    motionPreviousRef.current = vector;
    motionLevelRef.current = smoothSensorLevel(motionLevelRef.current, normalizeMotionLevel(delta), 0.72);
    update({
      motionVector: {
        x: Number(vector.x.toFixed(1)),
        y: Number(vector.y.toFixed(1)),
        z: Number(vector.z.toFixed(1)),
      },
      motionLevel: motionLevelRef.current,
    });
    const requestId = motionRequestIdRef.current;
    motionDecayRef.current = window.setTimeout(() => {
      if (requestId !== motionRequestIdRef.current) return;
      motionLevelRef.current = 0;
      update({ motionLevel: 0 });
    }, 450);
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
      cancelAnimationFrame(poseFrameRef.current);
      window.clearTimeout(motionTimerRef.current);
      window.clearTimeout(motionDecayRef.current);
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close();
      poseLandmarkerRef.current?.close();
      poseLandmarkerRef.current = null;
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
