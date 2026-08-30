// Alertas sonoros do simulado — bipes gerados via Web Audio (sem arquivos).
// Precisa ser "desbloqueado" por um gesto do usuário (política de autoplay mobile).

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** Chamar no 1º toque do usuário na tela do simulado. */
export function unlockAudio(): void {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone(freq: number, startAt: number, durationMs: number, volume = 0.2): void {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(c.destination);
  const t0 = c.currentTime + startAt;
  osc.start(t0);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
  osc.stop(t0 + durationMs / 1000 + 0.02);
}

/** Marco de 30 minutos: dois bipes calmos. */
export function playMeiaHora(): void {
  tone(660, 0, 180);
  tone(880, 0.22, 220);
}

/** 10 minutos finais: três bipes mais urgentes e agudos. */
export function playDezMinutos(): void {
  tone(988, 0, 160, 0.28);
  tone(988, 0.2, 160, 0.28);
  tone(1175, 0.42, 320, 0.3);
}

// --------------------------------------------------------------------------
// Lógica pura de "quando disparar" — testável sem áudio.
// --------------------------------------------------------------------------
export interface AlertaTick {
  tempoDecorridoSeg: number;
  tempoRestanteSeg: number;
}

export type AlertaTipo = 'meia-hora' | 'dez-minutos';

/**
 * Dado o tick atual e o conjunto de marcos já disparados, devolve o alerta a
 * tocar agora (ou null). O chamador deve registrar o marco retornado.
 */
export function alertaNoTick(
  { tempoDecorridoSeg, tempoRestanteSeg }: AlertaTick,
  jaDisparados: Set<number>,
): { tipo: AlertaTipo; marco: number } | null {
  if (tempoDecorridoSeg > 0 && tempoDecorridoSeg % 1800 === 0 && !jaDisparados.has(tempoDecorridoSeg)) {
    return { tipo: 'meia-hora', marco: tempoDecorridoSeg };
  }
  if (tempoRestanteSeg === 600 && !jaDisparados.has(-600)) {
    return { tipo: 'dez-minutos', marco: -600 };
  }
  return null;
}
