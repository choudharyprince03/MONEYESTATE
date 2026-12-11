/**
 * Apple WWDC "Designing Fluid Interfaces" physics & spring engine.
 * Provides reduced-motion detection, momentum projection, rubber-banding,
 * pointer velocity tracking, and an interruptible damped harmonic oscillator.
 */

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Projects a final resting offset given an initial velocity (px/sec)
 * and a UIScrollView-style deceleration rate (default 0.998).
 */
export function project(
  initialVelocityPxPerSec: number,
  decelerationRate = 0.998,
): number {
  if (decelerationRate >= 1 || decelerationRate <= 0) {
    return 0;
  }
  return (
    ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate)
  );
}

/**
 * Non-linear rubber-band resistance for over-drag past a boundary.
 */
export function rubberband(
  overshoot: number,
  dimension: number,
  constant = 0.55,
): number {
  if (dimension <= 0) {
    return 0;
  }
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

interface VelocitySample {
  position: number;
  timeMs: number;
}

/**
 * Tracks recent pointer positions to compute instantaneous release velocity (px/sec).
 */
export class VelocityTracker {
  private samples: VelocitySample[] = [];
  private readonly windowMs = 120;

  addSample(position: number, timeMs: number = performance.now()): void {
    this.samples.push({ position, timeMs });
    const cutoff = timeMs - this.windowMs;
    while (this.samples.length > 2 && this.samples[0].timeMs < cutoff) {
      this.samples.shift();
    }
  }

  getVelocity(): number {
    if (this.samples.length < 2) {
      return 0;
    }
    const latest = this.samples[this.samples.length - 1];
    const cutoff = latest.timeMs - this.windowMs;
    const recent = this.samples.filter((s) => s.timeMs >= cutoff);
    const pair = recent.length >= 2 ? recent : this.samples.slice(-2);

    const first = pair[0];
    const last = pair[pair.length - 1];
    const dtSeconds = (last.timeMs - first.timeMs) / 1000;
    if (dtSeconds <= 0) {
      return 0;
    }
    return (last.position - first.position) / dtSeconds;
  }

  reset(): void {
    this.samples = [];
  }
}

export interface SpringAnimatorOptions {
  /** Time (seconds) for one oscillation period; smaller = snappier. Default 0.35. */
  response?: number;
  /** Damping ratio (1.0 = critically damped, <1 = underdamped bounce). Default 1.0. */
  dampingRatio?: number;
  onUpdate: (value: number) => void;
  onRest?: () => void;
}

/**
 * Interruptible damped harmonic oscillator driven by requestAnimationFrame.
 */
export class SpringAnimator {
  private position = 0;
  private velocity = 0;
  private target = 0;
  private stiffness: number;
  private damping: number;
  private readonly onUpdate: (value: number) => void;
  private readonly onRest?: () => void;
  private rafId: number | null = null;
  private lastTimeMs: number | null = null;

  constructor(options: SpringAnimatorOptions) {
    const response = Math.max(0.05, options.response ?? 0.35);
    const dampingRatio = Math.max(0.1, options.dampingRatio ?? 1.0);
    const omega = (2 * Math.PI) / response;
    this.stiffness = omega * omega;
    this.damping = 2 * dampingRatio * omega;
    this.onUpdate = options.onUpdate;
    this.onRest = options.onRest;
  }

  setImmediate(val: number): void {
    this.stop();
    this.position = val;
    this.target = val;
    this.velocity = 0;
    this.onUpdate(val);
  }

  setTarget(target: number, initialVelocity?: number): void {
    this.target = target;
    if (initialVelocity !== undefined) {
      this.velocity = initialVelocity;
    }

    if (prefersReducedMotion()) {
      this.stop();
      this.position = target;
      this.velocity = 0;
      this.onUpdate(target);
      this.onRest?.();
      return;
    }

    if (this.rafId === null) {
      this.lastTimeMs = null;
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  getValue(): number {
    return this.position;
  }

  getVelocity(): number {
    return this.velocity;
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTimeMs = null;
  }

  private tick = (nowMs: number): void => {
    if (this.lastTimeMs === null) {
      this.lastTimeMs = nowMs;
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    // Clamp frame delta to prevent instability after tab switches
    const frameDt = Math.min(Math.max((nowMs - this.lastTimeMs) / 1000, 0), 0.064);
    this.lastTimeMs = nowMs;

    // Sub-step integration at <= 1/120s for numerical stability
    const maxStep = 1 / 120;
    let remaining = frameDt;
    while (remaining > 0) {
      const dt = Math.min(remaining, maxStep);
      const displacement = this.position - this.target;
      const acceleration =
        -this.stiffness * displacement - this.damping * this.velocity;
      this.velocity += acceleration * dt;
      this.position += this.velocity * dt;
      remaining -= dt;
    }

    const isAtRest =
      Math.abs(this.position - this.target) < 0.05 &&
      Math.abs(this.velocity) < 0.5;

    if (isAtRest) {
      this.position = this.target;
      this.velocity = 0;
      this.rafId = null;
      this.lastTimeMs = null;
      this.onUpdate(this.target);
      this.onRest?.();
      return;
    }

    this.onUpdate(this.position);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
