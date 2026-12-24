// Records the live app (this tab) plus the microphone, so a demo video shows
// exactly what the two people saw and heard. Stops automatically at the limit.
export const MAX_DEMO_SECONDS = 115; // 1:55

export class DemoRecorder {
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private streams: MediaStream[] = [];
  private timer = 0;
  private ctx: AudioContext | null = null;

  async start(onTick: (s: number) => void, onDone: (file: File) => void) {
    const screen = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30, width: 1920, height: 1080 },
      audio: true, // tab audio = the app's synthesised voice
      // Chrome-specific hints: offer this tab first
      ...({ preferCurrentTab: true, selfBrowserSurface: "include", systemAudio: "include" } as object),
    });
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    this.streams = [screen, mic];

    // mix tab audio + microphone into one track
    this.ctx = new AudioContext();
    const dest = this.ctx.createMediaStreamDestination();
    for (const s of [screen, mic]) if (s.getAudioTracks().length) this.ctx.createMediaStreamSource(s).connect(dest);
    const stream = new MediaStream([...screen.getVideoTracks(), ...dest.stream.getAudioTracks()]);

    const types = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
    const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
    this.chunks = [];
    this.rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
    this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.rec.onstop = () => {
      const type = this.rec?.mimeType || "video/webm";
      const ext = type.includes("mp4") ? "mp4" : "webm";
      onDone(new File(this.chunks, `signbridge-demo.${ext}`, { type }));
      this.cleanup();
    };
    screen.getVideoTracks()[0].addEventListener("ended", () => this.stop()); // user pressed "Stop sharing"
    this.rec.start(1000);
    const t0 = performance.now();
    this.timer = window.setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      onTick(s);
      if (s >= MAX_DEMO_SECONDS) this.stop();
    }, 250);
  }

  stop() {
    window.clearInterval(this.timer);
    if (this.rec?.state === "recording") this.rec.stop();
  }

  private cleanup() {
    this.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    this.ctx?.close();
    this.rec = null;
  }
}
