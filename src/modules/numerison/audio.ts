// Lecture A/B : l'original (A) et le son numérisé (B) tournent en boucle en même temps ;
// basculer de l'un à l'autre ne fait que croiser les gains, la comparaison est donc instantanée.

export class Player {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private gains: Record<"A" | "B", GainNode> | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private nodes: AudioNode[] = [];
  private volume = 0.2;
  private which: "A" | "B" = "B";

  /** Contexte créé à la première utilisation (après un geste de l'utilisateur). */
  get context(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  get playing(): boolean { return this.sources.length > 0; }

  /** Joue a et b (échantillons à la fréquence du contexte) ; b passe par un passe-bas à `cutoff` Hz si donné. */
  play(a: Float32Array, b: Float32Array, cutoff: number | null): void {
    this.stop();
    const ctx = this.context;
    void ctx.resume();
    const src = (data: Float32Array) => {
      const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
      const s = ctx.createBufferSource();
      s.buffer = buf; s.loop = true;
      return s;
    };
    const sa = src(a), sb = src(b);
    const gA = ctx.createGain(), gB = ctx.createGain();
    this.gains = { A: gA, B: gB };
    gA.gain.value = this.which === "A" ? 1 : 0;
    gB.gain.value = this.which === "B" ? 1 : 0;
    sa.connect(gA).connect(this.master!);
    let tail: AudioNode = sb;
    if (cutoff) {
      // 4 passe-bas d'ordre 2 en cascade (−48 dB/octave) : filtre de reconstruction d'un convertisseur
      for (let i = 0; i < 4; i++) {
        const f = ctx.createBiquadFilter();
        f.type = "lowpass"; f.frequency.value = cutoff; f.Q.value = Math.SQRT1_2;
        tail.connect(f); tail = f; this.nodes.push(f);
      }
    }
    tail.connect(gB).connect(this.master!);
    this.nodes.push(gA, gB);
    const t = ctx.currentTime + 0.03;
    sa.start(t); sb.start(t);
    this.master!.gain.setTargetAtTime(this.volume, t, 0.03);
    this.sources = [sa, sb];
  }

  select(which: "A" | "B"): void {
    this.which = which;
    if (!this.gains || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.gains.A.gain.setTargetAtTime(which === "A" ? 1 : 0, t, 0.01);
    this.gains.B.gain.setTargetAtTime(which === "B" ? 1 : 0, t, 0.01);
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.playing && this.ctx) this.master!.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  stop(): void {
    for (const s of this.sources) { s.stop(); s.disconnect(); }
    for (const n of this.nodes) n.disconnect();
    this.sources = []; this.nodes = []; this.gains = null;
    if (this.master) { this.master.gain.cancelScheduledValues(0); this.master.gain.value = 0; }
  }

  close(): void {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
