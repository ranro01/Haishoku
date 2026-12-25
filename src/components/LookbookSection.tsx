import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import editorialGalleryJson from '../data/editorial_gallery.json';
import { getReadableInkColor } from '../ml/colorScience';
import { getArchivePalettes } from '../ml/recommender';
import { BOUNCY_SPRING, PLAYFUL_SPRING } from '../ml/springPhysics';
import { EditorialFrame, type FrameShape } from './EditorialFrame';
import type { GalleryPlate } from './EditorialMarquee';

const GALLERY = editorialGalleryJson as GalleryPlate[];

interface LookbookSectionProps {
  onSelectPaletteColor: (hex: string) => void;
}

const FAMILIES = ['All', 'Navy', 'Olive', 'Burgundy', 'Beige', 'Ochre'] as const;

const FAMILY_CATEGORIES: Record<string, string[]> = {
  Navy: ['Coast', 'Impressionist', 'Paris'],
  Olive: ['Fashion', 'Textile', 'Interior'],
  Burgundy: ['Fashion', 'Interior', 'Textile'],
  Beige: ['Paris', 'Details', 'Fashion'],
  Ochre: ['Impressionist', 'Details', 'Coast'],
  All: ['Paris', 'Coast', 'Fashion', 'Interior', 'Details', 'Textile', 'Impressionist'],
};

const SHAPES: FrameShape[] = ['arch', 'rounded', 'rect'];

export function LookbookSection({ onSelectPaletteColor }: LookbookSectionProps) {
  const [selectedFamily, setSelectedFamily] = useState<(typeof FAMILIES)[number]>('All');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [plateIndex, setPlateIndex] = useState(0);

  const archive = useMemo(() => getArchivePalettes(), []);

  const filteredPalettes = useMemo(() => {
    const list =
      selectedFamily === 'All'
        ? archive
        : archive.filter((p) => p.families.includes(selectedFamily));
    return [...list]
      .sort((a, b) => b.harmony_score - a.harmony_score)
      .slice(0, 12);
  }, [archive, selectedFamily]);

  const matchingPlates = useMemo(() => {
    const cats = FAMILY_CATEGORIES[selectedFamily] ?? FAMILY_CATEGORIES.All;
    const subset = GALLERY.filter((g) => cats.includes(g.category));
    return subset.length > 0 ? subset : GALLERY;
  }, [selectedFamily]);

  useEffect(() => {
    setPlateIndex(0);
  }, [selectedFamily]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlateIndex((i) => i + 1);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const activePlate = matchingPlates[plateIndex % matchingPlates.length] ?? GALLERY[0];
  const activeShape = SHAPES[plateIndex % SHAPES.length];

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex.toUpperCase()).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1200);
  };

  return (
    <section
      id="lookbook"
      className="border-t editorial-rule bg-[#EAE0D0]/35 py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        {/* Header & Bouncy Filter Pills */}
        <div className="flex flex-col justify-between gap-6 border-b editorial-rule pb-8 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#1C1B1A]/50">
              Section 02 · Curated Monograph
            </span>
            <h2 className="mt-2 font-serif text-4xl font-light tracking-[-0.015em] text-[#1C1B1A] md:text-5xl">
              Archive Lookbook
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-full border border-[#1C1B1A]/15 bg-[#F6F1E7]/75 p-1">
            {FAMILIES.map((family) => {
              const active = selectedFamily === family;
              return (
                <motion.button
                  key={family}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.92 }}
                  transition={BOUNCY_SPRING}
                  onClick={() => setSelectedFamily(family)}
                  className={`relative cursor-pointer rounded-full px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors ${
                    active ? 'text-[#F6F1E7]' : 'text-[#1C1B1A]/70 hover:text-[#1C1B1A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lookbook-family-pill"
                      transition={BOUNCY_SPRING}
                      className="absolute inset-0 rounded-full bg-[#1C1B1A]"
                    />
                  )}
                  <span className="relative z-10">{family}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Lookbook Editorial Layout */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="sticky top-8 space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${selectedFamily}-${activePlate.id}`}
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -12 }}
                  transition={PLAYFUL_SPRING}
                >
                  <EditorialFrame
                    src={activePlate.src}
                    alt={activePlate.title}
                    caption={activePlate.title}
                    plateNumber={`SERIES · ${selectedFamily.toUpperCase()}`}
                    shape={activeShape}
                    aspectClass="aspect-[3/4]"
                    parallaxOffset={18}
                  />
                </motion.div>
              </AnimatePresence>

              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                transition={BOUNCY_SPRING}
                className="rounded-2xl border border-[#1C1B1A]/12 bg-[#F6F1E7] p-5"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/50">
                  Editorial Note
                </span>
                <p className="mt-2 font-serif text-lg italic leading-relaxed text-[#1C1B1A]/80">
                  “Color harmony begins when one quiet neutral lets a single saturated pigment
                  breathe.”
                </p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/45">
                  Click any swatch band to load it into the Studio
                </p>
              </motion.div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
            {filteredPalettes.map((pal, idx) => (
              <motion.div
                key={`${selectedFamily}-${pal.id}`}
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ ...PLAYFUL_SPRING, delay: Math.min(idx * 0.03, 0.2) }}
                whileHover={{ y: -6, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex flex-col justify-between rounded-2xl border border-[#1C1B1A]/12 bg-[#F6F1E7] p-4 shadow-[0_12px_32px_-24px_rgba(28,27,26,0.3)] transition-shadow hover:shadow-[0_20px_44px_-24px_rgba(28,27,26,0.42)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1C1B1A]/55">
                      Plate #{String(pal.id).padStart(3, '0')} · {pal.size}-Color
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#4A5D3F]">
                      <Check className="h-3 w-3" />
                      {pal.harmony_score.toFixed(0)}%
                    </span>
                  </div>

                  <div className="mt-3 flex h-20 overflow-hidden rounded-xl border border-[#1C1B1A]/10">
                    {pal.colors.map((c) => (
                      <motion.button
                        key={c.id}
                        type="button"
                        whileHover={{ flexGrow: 1.55 }}
                        whileTap={{ scale: 0.96 }}
                        transition={BOUNCY_SPRING}
                        onClick={() => {
                          copyHex(c.hex);
                          onSelectPaletteColor(c.hex);
                        }}
                        className="group relative flex flex-1 cursor-pointer items-end p-2 text-left"
                        style={{
                          backgroundColor: c.hex,
                          color: getReadableInkColor(c.hex),
                        }}
                        title={`Load ${c.name} (${c.hex}) in Studio`}
                      >
                        <span className="truncate font-mono text-[9px] uppercase opacity-0 transition-opacity group-hover:opacity-90">
                          {copiedHex === c.hex ? 'Loaded' : c.hex}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="truncate font-serif text-sm text-[#1C1B1A]/80">
                    {pal.colors.map((c) => c.name).join(' · ')}
                  </p>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-[#1C1B1A]/45">
                    ΔL* {pal.lightness_span}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
