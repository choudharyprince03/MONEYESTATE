import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { SpringAnimator } from '../../lib/spring';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  buttonClassName?: string;
  rounded?: 'full' | '2xl';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  buttonClassName = '',
  rounded = 'full',
}: SegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<T, HTMLButtonElement>>(new Map());
  const hasMeasuredRef = useRef(false);

  const leftSpringRef = useRef<SpringAnimator | null>(null);
  const widthSpringRef = useRef<SpringAnimator | null>(null);

  const applyIndicatorStyle = useCallback(() => {
    const indicator = indicatorRef.current;
    if (!indicator || !leftSpringRef.current || !widthSpringRef.current) {
      return;
    }
    const left = leftSpringRef.current.getValue();
    const width = widthSpringRef.current.getValue();
    indicator.style.transform = `translate3d(${left}px, 0, 0)`;
    indicator.style.width = `${Math.max(0, width)}px`;
    indicator.style.opacity = width > 0 ? '1' : '0';
  }, []);

  useEffect(() => {
    leftSpringRef.current = new SpringAnimator({
      response: 0.3,
      dampingRatio: 1.0,
      onUpdate: applyIndicatorStyle,
    });
    widthSpringRef.current = new SpringAnimator({
      response: 0.3,
      dampingRatio: 1.0,
      onUpdate: applyIndicatorStyle,
    });

    return () => {
      leftSpringRef.current?.stop();
      widthSpringRef.current?.stop();
      leftSpringRef.current = null;
      widthSpringRef.current = null;
    };
  }, [applyIndicatorStyle]);

  const measureAndMove = useCallback((immediate: boolean) => {
    const activeButton = buttonRefs.current.get(value);
    const leftSpring = leftSpringRef.current;
    const widthSpring = widthSpringRef.current;
    if (!activeButton || !leftSpring || !widthSpring) {
      return;
    }

    const targetLeft = activeButton.offsetLeft;
    const targetWidth = activeButton.offsetWidth;

    if (immediate) {
      leftSpring.setImmediate(targetLeft);
      widthSpring.setImmediate(targetWidth);
    } else {
      leftSpring.setTarget(targetLeft);
      widthSpring.setTarget(targetWidth);
    }
  }, [value]);

  useLayoutEffect(() => {
    measureAndMove(!hasMeasuredRef.current);
    hasMeasuredRef.current = true;
  }, [measureAndMove, options]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const handleResize = () => measureAndMove(true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(track);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [measureAndMove]);

  const trackRadius = rounded === '2xl' ? 'rounded-2xl' : 'rounded-full';
  const pillRadius = rounded === '2xl' ? 'rounded-[12px]' : 'rounded-full';

  return (
    <div
      ref={trackRef}
      role="group"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center border border-black/[0.05] bg-subtle p-1 ${trackRadius} ${className}`}
    >
      <div
        ref={indicatorRef}
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1 left-0 top-1 border border-black/[0.06] bg-surface shadow-xs ${pillRadius}`}
        style={{ opacity: 0 }}
      />

      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              if (el) {
                buttonRefs.current.set(option.value, el);
              } else {
                buttonRefs.current.delete(option.value);
              }
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`apple-press relative z-10 inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap px-4 text-sm font-semibold transition-colors ${pillRadius} ${
              active
                ? 'text-ink'
                : 'text-muted hover:text-ink'
            } ${buttonClassName}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
