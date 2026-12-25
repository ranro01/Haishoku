import { motion } from 'framer-motion';
import { BOUNCY_SPRING } from '../ml/springPhysics';

interface HaishokuLogoProps {
  accentHex?: string;
  size?: 'sm' | 'lg';
  showTagline?: boolean;
}

export function HaishokuLogo({
  accentHex = '#1B2A4A',
  size = 'sm',
  showTagline = false,
}: HaishokuLogoProps) {
  const isLarge = size === 'lg';

  return (
    <div className="inline-flex flex-col items-start">
      <div className="inline-flex items-center gap-3.5">
        <motion.svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={isLarge ? 'h-12 w-12 md:h-14 md:w-14' : 'h-8 w-8'}
          whileHover={{ rotate: 20, scale: 1.12 }}
          whileTap={{ scale: 0.9, rotate: -10 }}
          transition={BOUNCY_SPRING}
        >
          <rect width="64" height="64" rx="14" fill="#EAE0D0" fillOpacity="0.65" />
          <motion.circle
            cx="25"
            cy="30"
            r="14"
            animate={{ fill: accentHex }}
            transition={{ duration: 0.7 }}
            fillOpacity="0.88"
          />
          <circle cx="39" cy="26" r="13" fill="#4A5D3F" fillOpacity="0.82" />
          <circle cx="34" cy="40" r="12.5" fill="#6B2737" fillOpacity="0.84" />
          <circle cx="32" cy="32" r="22" stroke="#1C1B1A" strokeOpacity="0.18" strokeWidth="1.2" />
        </motion.svg>

        <div className="flex items-baseline gap-2.5">
          <span
            className={`font-serif font-light tracking-[-0.02em] text-[#1C1B1A] ${
              isLarge ? 'text-4xl sm:text-5xl md:text-6xl' : 'text-2xl'
            }`}
          >
            Haishoku
          </span>
          <span
            className={`font-serif font-light tracking-widest text-[#1C1B1A]/55 ${
              isLarge ? 'text-lg md:text-xl' : 'text-sm'
            }`}
          >
            配色
          </span>
        </div>
      </div>

      {showTagline && (
        <p className="mt-2.5 pl-0.5 font-serif text-lg italic tracking-wide text-[#1C1B1A]/75 md:text-xl">
          Inspired by Sanzo Wada.
        </p>
      )}
    </div>
  );
}
