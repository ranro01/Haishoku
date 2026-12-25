import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import editorialGalleryJson from '../data/editorial_gallery.json';
import { BOUNCY_SPRING, PLAYFUL_SPRING } from '../ml/springPhysics';
import { EditorialFrame } from './EditorialFrame';
import type { GalleryPlate } from './EditorialMarquee';
import { HaishokuLogo } from './HaishokuLogo';

const GALLERY = editorialGalleryJson as GalleryPlate[];

interface HeroSectionProps {
  accentHex: string;
  onJumpToStudio: () => void;
  onSelectSwatch?: (hex: string) => void;
}

export function HeroSection({ accentHex, onJumpToStudio, onSelectSwatch }: HeroSectionProps) {
  const [cycle, setCycle] = useState(0);

  const slotA = useMemo(() => GALLERY.filter((_, i) => i % 3 === 0), []);
  const slotB = useMemo(() => GALLERY.filter((_, i) => i % 3 === 1), []);
  const slotC = useMemo(() => GALLERY.filter((_, i) => i % 3 === 2), []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCycle((c) => c + 1);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const plateA = slotA[cycle % slotA.length] ?? GALLERY[0];
  const plateB = slotB[cycle % slotB.length] ?? GALLERY[1] ?? GALLERY[0];
  const plateC = slotC[cycle % slotC.length] ?? GALLERY[2] ?? GALLERY[0];

  return (
    <section className="relative overflow-hidden border-b editorial-rule pb-20 pt-6 md:pb-28">
      {/* Editorial Top Bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 md:px-10">
        <a href="#top" className="focus:outline-none">
          <HaishokuLogo accentHex={accentHex} size="sm" />
        </a>

        <nav className="flex items-center gap-6 md:gap-8">
          {[
            { href: '#studio', label: 'Studio' },
            { href: '#lookbook', label: 'Lookbook' },
            { href: '#about', label: 'About' },
          ].map((link) => (
            <motion.a
              key={link.href}
              href={link.href}
              whileHover={{ y: -2, scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              transition={BOUNCY_SPRING}
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#1C1B1A]/70 transition-colors hover:text-[#1C1B1A]"
            >
              {link.label}
            </motion.a>
          ))}
        </nav>
      </header>

      {/* Main Hero Grid */}
      <div className="mx-auto mt-10 grid max-w-6xl grid-cols-1 items-center gap-12 px-6 md:mt-14 md:grid-cols-12 md:gap-10 md:px-10">
        {/* Left Editorial Title Column */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="md:col-span-6"
        >
          <div className="mb-6 flex items-center gap-3">
            <motion.span
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-block h-2.5 w-2.5 rounded-full accent-transition"
              style={{ backgroundColor: accentHex }}
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#1C1B1A]/55">
              Monograph No. 01 · Color Harmony
            </span>
          </div>

          <HaishokuLogo accentHex={accentHex} size="lg" showTagline />

          <p className="mt-8 max-w-md text-base leading-relaxed text-[#1C1B1A]/75">
            A quiet chromatic companion for dressing with timeless balance, pairing your garment’s
            true pigment with curated combinations from classic Japanese color theory.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <motion.button
              type="button"
              onClick={onJumpToStudio}
              whileHover={{ scale: 1.06, y: -3 }}
              whileTap={{ scale: 0.93, y: 1 }}
              transition={BOUNCY_SPRING}
              className="group inline-flex cursor-pointer items-center gap-3 rounded-full px-7 py-3.5 text-sm font-medium tracking-wide text-[#F6F1E7] shadow-sm accent-transition"
              style={{ backgroundColor: accentHex }}
            >
              <span>Enter Color Studio</span>
              <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </motion.button>

            <motion.a
              href="#lookbook"
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.94 }}
              transition={BOUNCY_SPRING}
              className="inline-flex items-center gap-2 rounded-full border border-[#1C1B1A]/20 bg-[#EAE0D0]/60 px-6 py-3.5 text-sm text-[#1C1B1A]/85 transition-colors hover:border-[#1C1B1A]/40 hover:bg-[#EAE0D0]"
            >
              <Sparkles className="h-3.5 w-3.5 opacity-60" />
              <span>Browse Lookbook</span>
            </motion.a>
          </div>

          {/* Signature Wada Swatch Strip */}
          <div className="mt-12 border-t editorial-rule pt-6">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/50">
              Archive Key Tones
            </span>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {[
                { hex: '#1B2A4A', label: 'Deep Navy' },
                { hex: '#4A5D3F', label: 'Olive Green' },
                { hex: '#6B2737', label: 'Burgundy' },
                { hex: '#521822', label: 'Maroon' },
                { hex: '#EAE0D0', label: 'Sun-Washed Beige' },
              ].map((item) => (
                <motion.button
                  key={item.hex}
                  type="button"
                  onClick={() => onSelectSwatch?.(item.hex)}
                  whileHover={{ scale: 1.35, y: -4 }}
                  whileTap={{ scale: 0.85 }}
                  transition={BOUNCY_SPRING}
                  className="h-5 w-5 cursor-pointer rounded-full border border-[#1C1B1A]/18 shadow-xs"
                  style={{ backgroundColor: item.hex }}
                  title={`${item.label} (${item.hex})`}
                  aria-label={`Select ${item.label}`}
                />
              ))}
              <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#1C1B1A]/50">
                348 Combinations · {GALLERY.length} Plates
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right Continuously Rotating Editorial Collage */}
        <div className="relative md:col-span-6">
          <div className="grid grid-cols-12 items-end gap-4 md:gap-5">
            <motion.div
              whileHover={{ y: -6, scale: 1.02 }}
              transition={PLAYFUL_SPRING}
              className="col-span-7"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={plateA.id}
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: -10 }}
                  transition={PLAYFUL_SPRING}
                >
                  <EditorialFrame
                    src={plateA.src}
                    alt={plateA.title}
                    caption={plateA.title}
                    plateNumber={`PL. ${String((cycle % slotA.length) + 1).padStart(2, '0')}`}
                    shape="arch"
                    aspectClass="aspect-[3/4]"
                    fallbackGradient="linear-gradient(155deg, #EAE0D0 0%, #D4C3A8 48%, #1B2A4A 100%)"
                    parallaxOffset={18}
                  />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <div className="col-span-5 flex flex-col gap-5">
              <motion.div
                whileHover={{ y: -6, scale: 1.03, rotate: 1 }}
                transition={PLAYFUL_SPRING}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={plateB.id}
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -10 }}
                    transition={PLAYFUL_SPRING}
                  >
                    <EditorialFrame
                      src={plateB.src}
                      alt={plateB.title}
                      caption={plateB.title}
                      plateNumber={`PL. ${String((cycle % slotB.length) + 21).padStart(2, '0')}`}
                      shape="rounded"
                      aspectClass="aspect-[4/3]"
                      fallbackGradient="linear-gradient(155deg, #355070 0%, #1B2A4A 65%, #EAE0D0 100%)"
                      parallaxOffset={24}
                    />
                  </motion.div>
                </AnimatePresence>
              </motion.div>

              <motion.div
                whileHover={{ y: -6, scale: 1.03, rotate: -1 }}
                transition={PLAYFUL_SPRING}
                className="pl-2"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={plateC.id}
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -10 }}
                    transition={PLAYFUL_SPRING}
                  >
                    <EditorialFrame
                      src={plateC.src}
                      alt={plateC.title}
                      caption={plateC.title}
                      plateNumber={`PL. ${String((cycle % slotC.length) + 41).padStart(2, '0')}`}
                      shape="rect"
                      aspectClass="aspect-[4/5]"
                      fallbackGradient="linear-gradient(155deg, #F6F1E7 0%, #B8C4B0 50%, #4A5D3F 100%)"
                      parallaxOffset={14}
                    />
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
