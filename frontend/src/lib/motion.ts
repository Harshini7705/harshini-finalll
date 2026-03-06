/**
 * Central animation tokens for Civic Connect
 * GPU-optimized, configurable motion intensity
 */
export const motionConfig = {
  duration: {
    fast: 0.2,
    normal: 0.35,
    slow: 0.5,
    slower: 0.7,
  },
  ease: {
    default: [0.4, 0, 0.2, 1],
    out: [0, 0, 0.2, 1],
    in: [0.4, 0, 1, 1],
    bounce: [0.68, -0.55, 0.265, 1.55],
  },
  stagger: 0.08,
};

export const fadeInUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: motionConfig.duration.normal, ease: motionConfig.ease.out },
};

export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: motionConfig.duration.fast },
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: motionConfig.duration.normal, ease: motionConfig.ease.out },
};

export const slideInRight = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: motionConfig.duration.normal },
};

export const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: motionConfig.stagger,
      delayChildren: 0.1,
    },
  },
};
