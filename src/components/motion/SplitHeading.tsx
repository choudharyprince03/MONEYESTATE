import { useRef, type ElementType } from 'react';
import { gsap, NO_REDUCED_MOTION, SplitText, useGSAP } from '../../lib/gsap';

interface SplitHeadingProps {
  as?: ElementType;
  className?: string;
  children: string;
}

/** Line-by-line masked rise on first scroll into view. Plain text children only. */
export function SplitHeading({ as: Tag = 'h2', className, children }: SplitHeadingProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(NO_REDUCED_MOTION, () => {
        let split: SplitText | undefined;
        document.fonts.ready.then(() => {
          if (!ref.current) return;
          split = SplitText.create(ref.current, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 110,
                duration: 0.9,
                ease: 'expo.out',
                stagger: 0.09,
                scrollTrigger: { trigger: el, start: 'top 88%', once: true },
              }),
          });
        });
        return () => split?.revert();
      });
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
