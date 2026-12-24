// Only Auto uses this feedback. Sample real frame time separately from capped physics dt.
export class AutoResolution {
  private ceiling = 1;
  private seconds = 0;
  private frames = 0;
  private fastWindows = 0;

  reset(ceiling: number) {
    this.ceiling = ceiling;
    this.clearSample();
  }

  clearSample() {
    this.seconds = this.frames = this.fastWindows = 0;
  }

  sample(dt: number, current: number): number | undefined {
    if (this.ceiling <= 1 || dt <= 0 || dt > 0.5) return;
    this.frames++;
    this.seconds += dt;
    if (this.seconds < 6) return;
    const fps = this.frames / this.seconds;
    this.seconds = this.frames = 0;
    this.fastWindows = fps >= 52 ? this.fastWindows + 1 : 0;
    if (fps < 28 && current > 1) return Math.max(1, current - 0.25);
    if (this.fastWindows >= 3 && current < this.ceiling) {
      this.fastWindows = 0;
      return Math.min(this.ceiling, current + 0.25);
    }
  }
}
