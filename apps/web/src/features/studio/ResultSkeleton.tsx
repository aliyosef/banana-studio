import { motion } from 'motion/react';

/** The one place warmth appears in motion: a soft amber pulse resolving to the image. */
export function ResultSkeleton({ ratio, index = 0 }: { ratio: { w: number; h: number }; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: index * 0.04 }}
      className="relative overflow-hidden rounded-lg border border-border"
      style={{ aspectRatio: `${ratio.w} / ${ratio.h}` }}
    >
      <div
        className="absolute inset-0 motion-safe:animate-[pulse-glow_1.6s_ease-in-out_infinite]"
        style={{
          backgroundImage:
            'radial-gradient(120% 120% at 30% 20%, var(--accent-wash), transparent 60%), linear-gradient(135deg, var(--surface-2), var(--surface))',
        }}
      />
      <div className="absolute inset-0 surface-grid opacity-40" />
    </motion.div>
  );
}
