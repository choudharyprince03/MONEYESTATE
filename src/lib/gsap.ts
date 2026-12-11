import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** Emil's strong ease-out, as a GSAP ease. */
export const EASE_OUT = 'expo.out';
export const NO_REDUCED_MOTION = '(prefers-reduced-motion: no-preference)';
