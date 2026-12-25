import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef, useState } from 'react';

export type FrameShape = 'arch' | 'pill' | 'rect' | 'rounded';

interface EditorialFrameProps {
  src: string;
  alt: string;
  caption?: string;
  plateNumber?: string;
  shape?: FrameShape;
  aspectClass?: string;
  fallbackGradient?: string;
  parallaxOffset?: number;
  className?: string;
}

const SHAPE_CLASSES: Record<FrameShape, string> = {
  arch: 'rounded-t-full rounded-b-xl',
  pill: 'rounded-full',
  rect: 'rounded-sm',
  rounded: 'rounded-2xl',
};

export function EditorialFrame({
  src,
  alt,
  caption,
  plateNumber,
  shape = 'rounded',
  aspectClass = 'aspect-[3/4]',
  fallbackGradient = 'linear-gradient(155deg, #EAE0D0 0%, #C8B89E 52%, #4A5D3F 100%)',
  parallaxOffset = 22,
  className = '',
}: EditorialFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imgError, setImgError] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [-parallaxOffset, parallaxOffset]);

  return (
    <figure ref={containerRef} className={`group relative flex flex-col ${className}`}>
      <div
        className={`relative overflow-hidden border border-[#1C1B1A]/10 bg-[#EAE0D0] shadow-[0_18px_45px_-28px_rgba(28,27,26,0.35)] ${SHAPE_CLASSES[shape]} ${aspectClass}`}
      >
        {!imgError ? (
          <motion.div style={{ y }} className="h-[116%] w-full -translate-y-[8%]">
            <img
              src={src}
              alt={alt}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
            />
          </motion.div>
        ) : (
          <div
            className="flex h-full w-full items-end p-5"
            style={{ background: fallbackGradient }}
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F6F1E7]/85">
              {alt}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1B1A]/20 via-transparent to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-35" />
      </div>

      {(caption || plateNumber) && (
        <figcaption className="mt-2.5 flex items-baseline justify-between gap-3 px-0.5">
          {caption && (
            <span className="font-serif text-sm italic text-[#1C1B1A]/75">{caption}</span>
          )}
          {plateNumber && (
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1C1B1A]/45">
              {plateNumber}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
