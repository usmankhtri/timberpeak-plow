import type { SaveStore } from '../game/storage';

export type BreakPoint = 'first' | 'restart' | 'resume' | 'summary';
export interface HostControls {
  pause(paused: boolean): void;
  mute(muted: boolean): void;
}

export interface PlatformAdapter {
  store?: SaveStore;
  banner?: {
    requestBanner(options: {id: string; width: number; height: number}): Promise<unknown>;
    clearBanner(id: string): void;
  };
  device?: 'desktop' | 'tablet' | 'mobile';
  loading?(percent: number): void;
  ready?(): void | Promise<unknown>;
  gameplay?(playing: boolean): void;
  breaks?: Partial<Record<BreakPoint, () => Promise<unknown>>>;
  // Reserved for explicitly opted-in placements. The game offers no ad rewards.
  rewarded?(): Promise<boolean>;
}

export function bounded<T>(task: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error('Platform timed out')), ms);
    task.then(resolve, reject).finally(() => clearTimeout(id));
  });
}

function notify(fn: () => unknown) {
  try { void Promise.resolve(fn()).catch(() => {}); } catch { /* Optional SDK */ }
}

export class PlatformManager {
  constructor(private readonly deviceHint?: PlatformAdapter['device']) {}

  private hostPaused = false;
  private inBreak = false;
  private requestedPlay = false;
  private reportedPlay = false;
  private readySent = false;
  private loaded = false;
  private listener?: () => void;
  private hostMuted = false;
  private adapter: PlatformAdapter = {};
  private readonly suspensions = new Set<() => void>();
  onSuspend(stop: () => void) {
    this.suspensions.add(stop);
    return () => this.suspensions.delete(stop);
  }

  get blocked() { return this.hostPaused || this.inBreak; }
  get muted() { return this.blocked || this.hostMuted; }
  get banner() { return this.adapter.banner; }
  get store() { return this.adapter.store; }
  get device() { return this.adapter.device ?? this.deviceHint; }

  async connect(factory: (host: HostControls) => Promise<PlatformAdapter>) {
    let active = true;
    try {
      this.adapter = await bounded(factory({
        pause: value => { if (active) { this.hostPaused = value; this.changed(); } },
        mute: value => { if (active) { this.hostMuted = value; this.changed(); } },
      }), 10000);
    } catch {
      active = this.hostPaused = this.hostMuted = false;
      this.adapter = {};
    }
  }

  subscribe(listener?: () => void) {
    this.listener = listener;
    listener?.();
  }

  private changed() {
    if (this.blocked) this.suspensions.forEach(stop=>stop());
    this.listener?.();
    this.sync();
  }

  loading(percent: number) {
    if (this.readySent) return;
    notify(() => this.adapter.loading?.(percent));
    if (percent < 100) return;
    this.readySent = true;
    const finish = () => { this.loaded = true; this.sync(); };
    try {
      const result = this.adapter.ready?.();
      if (result) void bounded(result, 5000).then(finish, finish);
      else finish();
    } catch { finish(); }
  }

  playing(value: boolean) {
    this.requestedPlay = value;
    this.sync();
  }

  private sync() {
    const play = this.loaded && this.requestedPlay && !this.blocked;
    if (play === this.reportedPlay) return;
    this.reportedPlay = play;
    notify(() => this.adapter.gameplay?.(play));
  }

  async transition(point: BreakPoint, proceed: () => void) {
    if (this.blocked) return;
    const request = this.adapter.breaks?.[point];
    if (request) {
      this.inBreak = true;
      this.changed();
      try {
        await bounded(request(), 90000);
      } catch { /* No fill or unavailable SDK. Continue without a reward. */ }
      this.inBreak = false;
      // A separate host pause still takes priority over the ad promise.
      this.requestedPlay = false;
      this.changed();
    }
    proceed();
  }
}
