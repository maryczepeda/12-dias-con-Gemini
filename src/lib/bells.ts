// Melodía de "Jingle Bells" (frecuencias en Hz y duración en segundos)
const NOTAS_CAMPANAS: Array<{ freq: number; dur: number }> = [
  // E5 E5 E5
  { freq: 659.25, dur: 0.28 },
  { freq: 659.25, dur: 0.28 },
  { freq: 659.25, dur: 0.56 },
  // E5 E5 E5
  { freq: 659.25, dur: 0.28 },
  { freq: 659.25, dur: 0.28 },
  { freq: 659.25, dur: 0.56 },
  // E5 G5 C5 D5 E5
  { freq: 659.25, dur: 0.28 },
  { freq: 783.99, dur: 0.28 },
  { freq: 523.25, dur: 0.42 },
  { freq: 587.33, dur: 0.14 },
  { freq: 659.25, dur: 0.84 },
  // F5 F5 F5 F5
  { freq: 698.46, dur: 0.28 },
  { freq: 698.46, dur: 0.28 },
  { freq: 698.46, dur: 0.42 },
  { freq: 698.46, dur: 0.14 },
  // F5 E5 E5 E5 E5
  { freq: 698.46, dur: 0.28 },
  { freq: 659.25, dur: 0.28 },
  { freq: 659.25, dur: 0.28 },
  { freq: 659.25, dur: 0.14 },
  { freq: 659.25, dur: 0.14 },
  // E5 D5 D5 E5 D5 G5
  { freq: 659.25, dur: 0.28 },
  { freq: 587.33, dur: 0.28 },
  { freq: 587.33, dur: 0.28 },
  { freq: 659.25, dur: 0.28 },
  { freq: 587.33, dur: 0.56 },
  { freq: 783.99, dur: 0.56 },
];

export class ReproductorCampanas {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private activo = false;
  private indice = 0;

  iniciar() {
    if (this.activo) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    this.activo = true;
    this.indice = 0;
    this.programarSiguiente();
  }

  detener() {
    this.activo = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.ctx.state === "running") {
      void this.ctx.suspend();
    }
  }

  destruir() {
    this.detener();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private tocarCampana(freq: number, dur: number) {
    if (!this.ctx) return;
    const ahora = this.ctx.currentTime;

    // Tono fundamental + armónico agudo para sonido suave de campana
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, ahora);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, ahora);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.18, ahora);

    gain.gain.setValueAtTime(0.001, ahora);
    gain.gain.exponentialRampToValueAtTime(0.11, ahora + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ahora + dur * 1.4);

    osc1.connect(gain);
    osc2.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(ahora);
    osc2.start(ahora);
    osc1.stop(ahora + dur * 1.5);
    osc2.stop(ahora + dur * 1.5);
  }

  private programarSiguiente() {
    if (!this.activo) return;
    const nota = NOTAS_CAMPANAS[this.indice];
    this.tocarCampana(nota.freq, nota.dur);

    this.indice = (this.indice + 1) % NOTAS_CAMPANAS.length;
    const pausaExtra = this.indice === 0 ? 450 : 0;

    this.timerId = window.setTimeout(() => {
      this.programarSiguiente();
    }, nota.dur * 1000 + pausaExtra);
  }
}
