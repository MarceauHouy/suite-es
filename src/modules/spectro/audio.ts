// Moteur Web Audio : une source (générateur, micro ou fichier) → analyseur ; l'écoute passe par un gain réglable.

export type SourceKind = "gen" | "mic" | "file";

export class AudioEngine {
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  private out: GainNode | null = null;
  private volume = 0.2;
  private muted = false;
  private osc: OscillatorNode | null = null;
  private node: AudioNode | null = null;
  private stream: MediaStream | null = null;
  /** Incrémenté à chaque arrêt : une demande (micro, fichier) devenue obsolète pendant son await est abandonnée. */
  private gen = 0;
  private closed = false;
  source: SourceKind | null = null;

  /** Le contexte n'est créé qu'au premier clic (politique d'autoplay des navigateurs). */
  ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 16384;
      this.analyser.smoothingTimeConstant = 0.5;
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      this.applyGain();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /** Sortie haut-parleur (volume et coupure appliqués). */
  get output(): GainNode { this.ensure(); return this.out!; }

  setVolume(v: number): void { this.volume = v; this.applyGain(); }
  setMuted(m: boolean): void { this.muted = m; this.applyGain(); }
  private applyGain(): void {
    if (this.out && this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
  }

  startGenerator(f0: number, amps: number[]): void {
    this.stop();
    const ctx = this.ensure();
    this.osc = ctx.createOscillator();
    this.setGenerator(f0, amps);
    this.osc.connect(this.analyser!);
    this.osc.connect(this.out!);
    this.osc.start();
    this.source = "gen";
  }

  setGenerator(f0: number, amps: number[]): void {
    if (!this.osc || !this.ctx) return;
    this.osc.frequency.setTargetAtTime(f0, this.ctx.currentTime, 0.01);
    // série de sinus : imag[n] = amplitude de l'harmonique n ; normalisée au pic par le navigateur
    const imag = new Float32Array(amps.length + 1);
    amps.forEach((a, i) => (imag[i + 1] = a));
    if (amps.some((a) => a > 0)) this.osc.setPeriodicWave(this.ctx.createPeriodicWave(new Float32Array(imag.length), imag));
  }

  /** Micro : jamais relié au haut-parleur (larsen). Lève une Error au message prêt à afficher. */
  async startMic(offline: boolean): Promise<void> {
    this.stop();
    const repli = " Repli : utilisez le générateur intégré ou importez un fichier audio.";
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error((offline
        ? "Le micro n'est pas accessible depuis le fichier hors ligne (file://) dans ce navigateur."
        : "Le micro n'est accessible que sur une page sécurisée (https:// ou localhost).") + repli);
    }
    const my = this.gen;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      const name = (e as DOMException).name;
      throw new Error((name === "NotAllowedError" || name === "SecurityError"
        ? "Accès au micro refusé. Autorisez-le dans la barre d'adresse du navigateur puis réessayez."
        : name === "NotFoundError" || name === "OverconstrainedError"
          ? "Aucun micro détecté sur cet appareil."
          : name === "NotReadableError"
            ? "Le micro est déjà utilisé par une autre application."
            : `Le micro n'a pas pu être activé (${name || "erreur inconnue"}).`) + repli, { cause: e });
    }
    if (my !== this.gen || this.closed) { for (const t of stream.getTracks()) t.stop(); return; }
    const ctx = this.ensure();
    this.stream = stream;
    this.node = ctx.createMediaStreamSource(stream);
    this.node.connect(this.analyser!);
    this.source = "mic";
  }

  /** Fichier audio lu en boucle. Lève une Error si le navigateur ne sait pas le décoder. */
  async startFile(file: File): Promise<number> {
    this.stop();
    const my = this.gen;
    const ctx = this.ensure();
    let buffer: AudioBuffer;
    try { buffer = await ctx.decodeAudioData(await file.arrayBuffer()); }
    catch (e) { throw new Error(`Impossible de lire « ${file.name} » : format audio non pris en charge par ce navigateur (essayez wav, mp3 ou ogg).`, { cause: e }); }
    if (my !== this.gen || this.closed || ctx !== this.ctx) return 0;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(this.analyser!);
    src.connect(this.out!);
    src.start();
    this.node = src;
    this.source = "file";
    return buffer.duration;
  }

  stop(): void {
    this.gen++;
    this.osc?.stop(); this.osc?.disconnect(); this.osc = null;
    if (this.node instanceof AudioBufferSourceNode) this.node.stop();
    this.node?.disconnect(); this.node = null;
    for (const t of this.stream?.getTracks() ?? []) t.stop();
    this.stream = null;
    this.source = null;
  }

  /** Son bref (écoute des notes de l'onglet Gammes). */
  tone(f: number, at: number, dur: number): void {
    const ctx = this.ensure();
    const o = ctx.createOscillator(), g = ctx.createGain();
    const t = ctx.currentTime + at;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.8, t + 0.02);
    g.gain.setValueAtTime(0.8, t + dur - 0.08);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.out!);
    o.start(t); o.stop(t + dur);
  }

  close(): void {
    this.closed = true;
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
