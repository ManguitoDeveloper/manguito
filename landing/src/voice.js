// The voice note: records with the microphone of the visitor, and keeps how loud it was to draw it.
const BARS = 36, MOST = 180; // MOST: seconds
export const canRecord = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export async function record({ onLevel, onEnd }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)), tape = new MediaRecorder(stream, type ? { mimeType: type } : {}), pieces = [], levels = [], sound = new AudioContext(), ear = sound.createAnalyser(), wave = new Uint8Array(512), born = performance.now(); let thrown = false;
  sound.createMediaStreamSource(stream).connect(ear); ear.fftSize = 512; tape.ondataavailable = (e) => pieces.push(e.data);
  const beat = setInterval(() => { ear.getByteTimeDomainData(wave); levels.push(Math.min(1, Math.max(...wave.map((v) => Math.abs(v - 128))) / 70)); const seconds = (performance.now() - born) / 1000; onLevel(levels.slice(-BARS), seconds); if (seconds >= MOST) tape.stop(); }, 90);
  tape.onstop = () => { clearInterval(beat); stream.getTracks().forEach((t) => t.stop()); sound.close(); if (thrown) return; const blob = new Blob(pieces, { type: tape.mimeType }), step = levels.length / BARS; onEnd({ blob, url: URL.createObjectURL(blob), seconds: Math.max(1, Math.round((performance.now() - born) / 1000)), levels: Array.from({ length: BARS }, (_, i) => Math.max(0, ...levels.slice(Math.floor(i * step), Math.floor(i * step) + Math.max(1, Math.ceil(step))))) }); };
  tape.start(); return { stop: () => tape.state === "recording" && tape.stop(), drop() { thrown = true; if (tape.state === "recording") tape.stop(); } };
}
