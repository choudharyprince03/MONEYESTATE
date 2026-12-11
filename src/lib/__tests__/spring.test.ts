import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SpringAnimator,
  VelocityTracker,
  prefersReducedMotion,
  project,
  rubberband,
} from '../spring';

describe('spring physics utilities', () => {
  describe('project', () => {
    it('projects resting distance from velocity and deceleration rate', () => {
      // (1000 / 1000) * 0.998 / 0.002 = 499
      expect(project(1000, 0.998)).toBeCloseTo(499, 5);
      expect(project(-500, 0.998)).toBeCloseTo(-249.5, 5);
      expect(project(0, 0.998)).toBe(0);
    });

    it('returns 0 for out-of-range deceleration rates', () => {
      expect(project(1000, 1)).toBe(0);
      expect(project(1000, 0)).toBe(0);
    });
  });

  describe('rubberband', () => {
    it('applies non-linear resistance that never exceeds dimension * constant', () => {
      const small = rubberband(20, 400, 0.55);
      const large = rubberband(2000, 400, 0.55);
      expect(small).toBeGreaterThan(0);
      expect(small).toBeLessThan(20);
      expect(large).toBeLessThan(400);
      expect(rubberband(-50, 400, 0.55)).toBeCloseTo(
        -rubberband(50, 400, 0.55),
        5,
      );
    });

    it('returns 0 when dimension is non-positive', () => {
      expect(rubberband(50, 0)).toBe(0);
      expect(rubberband(50, -100)).toBe(0);
    });
  });

  describe('VelocityTracker', () => {
    it('computes px/sec velocity over recent samples within 120ms', () => {
      const tracker = new VelocityTracker();
      // Stale sample older than 120ms before latest
      tracker.addSample(0, 0);
      tracker.addSample(100, 200);
      tracker.addSample(160, 260); // +60px in 60ms = 1000 px/s
      expect(tracker.getVelocity()).toBeCloseTo(1000, 3);
    });

    it('returns 0 with fewer than 2 samples or after reset', () => {
      const tracker = new VelocityTracker();
      expect(tracker.getVelocity()).toBe(0);
      tracker.addSample(10, 100);
      expect(tracker.getVelocity()).toBe(0);
      tracker.addSample(50, 150);
      expect(tracker.getVelocity()).toBeCloseTo(800, 3);
      tracker.reset();
      expect(tracker.getVelocity()).toBe(0);
    });
  });

  describe('SpringAnimator', () => {
    let rafCallbacks: Array<(time: number) => void> = [];
    let nextId = 1;
    let reducedMotion = false;

    beforeEach(() => {
      rafCallbacks = [];
      nextId = 1;
      reducedMotion = false;

      vi.stubGlobal(
        'requestAnimationFrame',
        vi.fn((cb: (time: number) => void) => {
          rafCallbacks.push(cb);
          return nextId++;
        }),
      );
      vi.stubGlobal('cancelAnimationFrame', vi.fn());
      vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({
          matches:
            query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('animates smoothly to target and calls onRest', () => {
      const values: number[] = [];
      const onRest = vi.fn();
      const spring = new SpringAnimator({
        response: 0.3,
        dampingRatio: 1.0,
        onUpdate: (v) => values.push(v),
        onRest,
      });

      spring.setImmediate(0);
      spring.setTarget(100);

      let t = 0;
      for (let i = 0; i < 120 && rafCallbacks.length > 0; i++) {
        const cb = rafCallbacks.shift()!;
        t += 16;
        cb(t);
      }

      expect(onRest).toHaveBeenCalledTimes(1);
      expect(spring.getValue()).toBe(100);
      expect(spring.getVelocity()).toBe(0);
      expect(values[values.length - 1]).toBe(100);
    });

    it('preserves live position and velocity on mid-flight target interruption', () => {
      const spring = new SpringAnimator({
        response: 0.35,
        dampingRatio: 1.0,
        onUpdate: () => {},
      });

      spring.setImmediate(0);
      spring.setTarget(200);

      // Advance a few frames so position and velocity are non-zero
      let t = 0;
      for (let i = 0; i < 5 && rafCallbacks.length > 0; i++) {
        const cb = rafCallbacks.shift()!;
        t += 16;
        cb(t);
      }

      const midPos = spring.getValue();
      const midVel = spring.getVelocity();
      expect(midPos).toBeGreaterThan(0);
      expect(midPos).toBeLessThan(200);
      expect(midVel).toBeGreaterThan(0);

      // Retarget mid-flight without resetting position or velocity
      spring.setTarget(50);
      expect(spring.getValue()).toBe(midPos);
      expect(spring.getVelocity()).toBe(midVel);
    });

    it('snaps immediately when prefersReducedMotion is true', () => {
      reducedMotion = true;
      expect(prefersReducedMotion()).toBe(true);

      const onUpdate = vi.fn();
      const onRest = vi.fn();
      const spring = new SpringAnimator({ onUpdate, onRest });

      spring.setImmediate(0);
      onUpdate.mockClear();

      spring.setTarget(250);
      expect(onUpdate).toHaveBeenCalledWith(250);
      expect(onRest).toHaveBeenCalledTimes(1);
      expect(spring.getValue()).toBe(250);
      expect(rafCallbacks).toHaveLength(0);
    });
  });
});
