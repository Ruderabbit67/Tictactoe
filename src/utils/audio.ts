// Web Audio API Synthesizer for game sounds
let isMutedRef = { value: false };

export function setMuteState(muted: boolean) {
  isMutedRef.value = muted;
}

export function getMuteState(): boolean {
  return isMutedRef.value;
}

function createOscillator(
  type: OscillatorType,
  freqStart: number,
  freqEnd: number,
  duration: number,
  gainStartValue: number
) {
  if (isMutedRef.value) return;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + duration);
    }

    gainNode.gain.setValueAtTime(gainStartValue, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (err) {
    console.warn('Audio Web API not permitted yet or not supported', err);
  }
}

export const playSound = {
  move: () => {
    // Sharp retro pluck for making a move
    createOscillator('triangle', 300, 450, 0.12, 0.3);
  },
  click: () => {
    // Quiet ui click
    createOscillator('sine', 600, 400, 0.08, 0.15);
  },
  playerJoined: () => {
    // Upward sliding notification chime
    createOscillator('sine', 200, 600, 0.3, 0.25);
  },
  msgRoom: () => {
    // Soft high pop
    createOscillator('sine', 800, 800, 0.08, 0.1);
  },
  draw: () => {
    // Flat descending draw tone
    createOscillator('sine', 300, 150, 0.5, 0.25);
  },
  win: () => {
    // Triumphant double chord sound
    setTimeout(() => createOscillator('square', 329.63, 659.25, 0.25, 0.2), 0); // E4 to E5
    setTimeout(() => createOscillator('square', 392.00, 783.99, 0.25, 0.2), 120); // G4 to G5
    setTimeout(() => createOscillator('square', 523.25, 1046.50, 0.4, 0.25), 240); // C5 to C6
  },
  lose: () => {
    // Sad descending minor buzz
    setTimeout(() => createOscillator('sawtooth', 293.66, 196.00, 0.3, 0.2), 0); // D4 to G3
    setTimeout(() => createOscillator('sawtooth', 196.00, 130.81, 0.4, 0.2), 200); // G3 to C3
  }
};
