/** Capture linear PCM locally. No browser speech-recognition service is contacted. */
export async function capture(onLevel: (volume: number) => void) {
  if (!navigator.mediaDevices?.getUserMedia)
    throw new Error(
      "Microphone needs a browser on localhost. You can type below.",
    );
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const ctx = new AudioContext();
  const samples: Float32Array[] = [];
  const src = ctx.createMediaStreamSource(stream);
  // Broad local-browser support; connect through silent gain to avoid microphone feedback.
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const mute = ctx.createGain();
  mute.gain.value = 0;
  let count = 0;
  proc.onaudioprocess = (event) => {
    const a = event.inputBuffer.getChannelData(0);
    if (count >= ctx.sampleRate * 90) return;
    samples.push(new Float32Array(a));
    count += a.length;
    const rms = Math.sqrt(a.reduce((n, x) => n + x * x, 0) / a.length);
    onLevel(Math.min(1, rms * 8));
  };
  src.connect(proc);
  proc.connect(mute);
  mute.connect(ctx.destination);
  try {
    await ctx.resume();
  } catch (e) {
    stream.getTracks().forEach((t) => t.stop());
    await ctx.close();
    throw e;
  }
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    proc.onaudioprocess = null;
    proc.disconnect();
    src.disconnect();
    mute.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  }
  return {
    close,
    finish() {
      const rate = ctx.sampleRate;
      close();
      const out = new ArrayBuffer(44 + count * 2);
      const v = new DataView(out);
      const str = (at: number, s: string) => {
        for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i));
      };
      str(0, "RIFF");
      v.setUint32(4, 36 + count * 2, true);
      str(8, "WAVE");
      str(12, "fmt ");
      v.setUint32(16, 16, true);
      v.setUint16(20, 1, true);
      v.setUint16(22, 1, true);
      v.setUint32(24, rate, true);
      v.setUint32(28, rate * 2, true);
      v.setUint16(32, 2, true);
      v.setUint16(34, 16, true);
      str(36, "data");
      v.setUint32(40, count * 2, true);
      let off = 44;
      for (const part of samples)
        for (const x of part) {
          v.setInt16(
            off,
            Math.max(-1, Math.min(1, x)) * (x < 0 ? 32768 : 32767),
            true,
          );
          off += 2;
        }
      return new Blob([out], { type: "audio/wav" });
    },
  };
}
