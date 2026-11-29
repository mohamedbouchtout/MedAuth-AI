/** A short notification sound, enabled by the provider's Start visit click. */
let context: AudioContext | null = null;

/** Unlock audio during a user gesture so later WebSocket alerts can play it. */
export function enableNudgeSound(): void {
  try {
    if (context === null || context.state === 'closed') {
      context = new AudioContext();
    }
    if (context.state === 'suspended') {
      void context.resume().catch(() => {});
    }
  } catch {
    // Audio is optional: unsupported browsers still show the visual alert.
  }
}

/** Play two short sine beeps with a soft attack and release to avoid clicks. */
export function playNudgeSound(): void {
  if (context === null || context.state !== 'running') return;
  try {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime;
    const duration = 0.15;
    const secondBeep = start + duration + 0.085;
    oscillator.type = 'sine';
    oscillator.frequency.value = 740;
    for (const beep of [start, secondBeep]) {
      gain.gain.setValueAtTime(0, beep);
      gain.gain.linearRampToValueAtTime(0.065, beep + 0.015);
      gain.gain.linearRampToValueAtTime(0, beep + duration);
    }
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(secondBeep + duration);
  } catch {
    // A sound failure must never prevent the nudge from appearing.
  }
}
