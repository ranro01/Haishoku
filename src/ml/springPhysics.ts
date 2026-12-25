import type { Transition } from 'framer-motion';

export const BOUNCY_SPRING: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 16,
  mass: 0.85,
};

export const PLAYFUL_SPRING: Transition = {
  type: 'spring',
  stiffness: 360,
  damping: 14,
  mass: 0.95,
};

export const GENTLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 18,
};
