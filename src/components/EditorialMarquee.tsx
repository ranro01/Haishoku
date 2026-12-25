import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import editorialGalleryJson from '../data/editorial_gallery.json';
import { BOUNCY_SPRING } from '../ml/springPhysics';

export interface GalleryPlate {
  id: string;
  src: string;
  title: string;
  caption: string;
  category: string;
}

const GALLERY = editorialGalleryJson as GalleryPlate[];

interface EditorialMarqueeProps {
  onPickPlateForStudio: (plate: GalleryPlate) => void;
}

function MarqueeRow({
  plates,
  direction,
  durationSec,
  onPick,
}: {
  plates: GalleryPlate[];
  direction: 'left' | 'right';
  durationSec: number;
  onPick: (plate: GalleryPlate) => void;
}) {
  const [paused, setPaused] = useState(false);
  const doubled = useMemo(() => [...plates, ...plates], [plates]);

  return (
    <div
      className="relative overflow-hidden py-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <motion.div
        className="flex w-max gap-5 will-change-transform"
        animate={{
          x: direction === 'left' ? ['0%', '-50%'] : ['-50%', '0%'],
        }}
        transition={{
          x: {
            repeat: Infinity,
            repeatType: 'loop',
            duration: paused ? durationSec * 2.8 : durationSec,
            ease: 'linear',
          },
        }}
      >
        {doubled.map((plate, idx) => {
          const isArch = idx % 3 === 0;
          const isTall = idx % 2 === 0;
          return (
            <motion.button
              key={`${plate.id}-${idx}`}
              type="button"
              onClick={() => onPick(plate)}
              whileHover={{
                y: -12,
                scale: 1.07,
                rotate: idx % 2 === 0 ? -1.4 : 1.4,
              }}
              whileTap={{ scale: 0.94, rotate: 0 }}
              transition={BOUNCY_SPRING}
              className={`group relative shrink-0 cursor-pointer overflow-hidden border border-[#1C1B1A]/12 bg-[#EAE0D0] text-left shadow-[0_14px_34px_-22px_rgba(28,27,26,0.45)] ${
                isArch ? 'rounded-t-full rounded-b-xl' : 'rounded-2xl'
              } ${isTall ? 'h-56 w-44 sm:h-64 sm:w-48' : 'h-48 w-52 sm:h-56 sm:w-56'}`}
            >
              <img
                src={plate.src}
                alt={plate.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1B1A]/75 via-[#1C1B1A]/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F1E7]/90 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#1C1B1A]">
                  <Sparkles className="h-2.5 w-2.5" />
                  Extract Palette
                </span>
                <p className="mt-1 truncate font-serif text-sm text-[#F6F1E7]">{plate.title}</p>
              </div>
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}

export function EditorialMarquee({ onPickPlateForStudio }: EditorialMarqueeProps) {
  const midpoint = Math.ceil(GALLERY.length / 2);
  const topRow = useMemo(() => GALLERY.slice(0, midpoint), [midpoint]);
  const bottomRow = useMemo(() => GALLERY.slice(midpoint), [midpoint]);

  return (
    <section className="overflow-hidden border-t editorial-rule bg-[#EAE0D0]/25 py-16 md:py-20">
      <div className="mx-auto mb-8 flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 md:px-10">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#1C1B1A]/55">
            Living Archive · {GALLERY.length} Curated Editorial Plates
          </span>
          <h3 className="mt-1 font-serif text-3xl font-light text-[#1C1B1A] md:text-4xl">
            Continuous Monograph Reel
          </h3>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1C1B1A]/55">
          Click any plate to extract its palette in the Studio
        </p>
      </div>

      <MarqueeRow
        plates={topRow}
        direction="left"
        durationSec={Math.max(45, topRow.length * 2.2)}
        onPick={onPickPlateForStudio}
      />

      {bottomRow.length > 0 && (
        <MarqueeRow
          plates={bottomRow}
          direction="right"
          durationSec={Math.max(48, bottomRow.length * 2.3)}
          onPick={onPickPlateForStudio}
        />
      )}
    </section>
  );
}
