// One decoded recording per source message. All intervals are half-open, in seconds.
class VoiceSource {
  constructor(context, buffer, id) {
    this.context = context;
    this.buffer = buffer;
    this.id = id;
    this.duration = buffer.duration;
  }
  interval(start, end) {
    if (
      !(
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        start < end &&
        end <= this.duration
      )
    )
      throw RangeError("Invalid voice interval");
    return Object.freeze({ messageId: this.id, start, end });
  }
  peaks(count, start = 0, end = this.duration) {
    this.interval(start, end);
    const data = this.buffer.getChannelData(0),
      rate = this.buffer.sampleRate;
    const index = (i) =>
      Math.floor(rate * (start + ((end - start) * i) / count));
    const peaks = Array.from({ length: count }, (_, i) => {
      let peak = 0;
      const limit = index(i + 1);
      for (let j = index(i); j < limit; j++)
        peak = Math.max(peak, Math.abs(data[j]));
      return peak;
    });
    const max = Math.max(0.0001, ...peaks);
    return peaks.map((x) => Math.pow(x / max, 0.75));
  }
  stop() {
    if (this.node) {
      this.node.stop();
      this.node = null;
    }
    cancelAnimationFrame(this.frame);
    this.reset?.();
    this.reset = null;
  }
  play({ messageId, start, end }, progress, reset) {
    if (messageId !== this.id) throw Error("Wrong recording");
    this.interval(start, end);
    this.stop();
    const ctx = this.context,
      node = (this.node = ctx.createBufferSource());
    ctx.resume();
    node.buffer = this.buffer;
    node.connect(ctx.destination);
    this.reset = reset;
    const origin = ctx.currentTime;
    const tick = () => {
      progress(Math.min(1, (ctx.currentTime - origin) / (end - start)));
      this.frame = requestAnimationFrame(tick);
    };
    node.onended = () => {
      if (this.node === node) this.stop();
    };
    node.start(origin, start, end - start);
    tick();
  }
}
