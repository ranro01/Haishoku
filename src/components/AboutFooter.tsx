import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import delonPlatesJson from '../data/delon_plates.json';
import { getForestMetadata } from '../ml/harmonyModel';
import { BOUNCY_SPRING, PLAYFUL_SPRING } from '../ml/springPhysics';
import { HaishokuLogo } from './HaishokuLogo';

interface DelonPlate {
  src: string;
  title: string;
}

const DELON_PLATES = delonPlatesJson as DelonPlate[];

interface AboutFooterProps {
  accentHex: string;
}

export function AboutFooter({ accentHex }: AboutFooterProps) {
  const forestMeta = getForestMetadata();
  const [delonIdx, setDelonIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setDelonIdx((i) => (i + 1) % DELON_PLATES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  const currentDelon = DELON_PLATES[delonIdx % DELON_PLATES.length];
  const activeDot = Math.floor(((delonIdx % DELON_PLATES.length) / DELON_PLATES.length) * 4);
  const stripPlates = Array.from({ length: 5 }, (_, offset) => {
    const idx = (delonIdx + offset + 1) % DELON_PLATES.length;
    return { ...DELON_PLATES[idx], realIdx: idx };
  });

  return (
    <footer id="about" className="border-t editorial-rule bg-[#F6F1E7] pt-20 pb-14 md:pt-24">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        {/* About Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.65 }}
          className="grid grid-cols-1 gap-10 border-b editorial-rule pb-16 md:grid-cols-12 md:items-stretch"
        >
          <div className="flex flex-col justify-between gap-6 md:col-span-5">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#1C1B1A]/50">
                Section 03 · Craft & Methodology
              </span>
              <h2 className="mt-2 font-serif text-4xl font-light text-[#1C1B1A] md:text-5xl">
                About Haishoku
              </h2>
              <p className="mt-3 font-serif text-lg italic text-[#1C1B1A]/75">
                Classical machine learning and perceptual color physics.
              </p>

              {/* Compact Model Telemetry Pills */}
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-[#1C1B1A]/15 bg-[#EAE0D0]/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/75">
                  CIELAB · ΔE₂₀₀₀
                </span>
                <span className="rounded-full border border-[#1C1B1A]/15 bg-[#EAE0D0]/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/75">
                  K-Means++ & GMM
                </span>
                <span className="rounded-full border border-[#1C1B1A]/15 bg-[#EAE0D0]/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/75">
                  k-NN · RF AUC {forestMeta.cvRocAuc.toFixed(3)}
                </span>
              </div>
            </div>

            {/* Expanded Rotating Alain Delon Tribute Card */}
            <motion.div
              whileHover={{ y: -4, scale: 1.01 }}
              transition={BOUNCY_SPRING}
              className="flex flex-1 flex-col justify-between rounded-2xl border border-[#1C1B1A]/12 bg-[#EAE0D0]/55 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/55">
                  Personal Inspiration · {String((delonIdx % DELON_PLATES.length) + 1).padStart(2, '0')}/
                  {DELON_PLATES.length}
                </span>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <motion.button
                      key={dotIdx}
                      type="button"
                      whileHover={{ scale: 1.4 }}
                      whileTap={{ scale: 0.85 }}
                      transition={BOUNCY_SPRING}
                      aria-label={`Jump to chapter ${dotIdx + 1}`}
                      onClick={() =>
                        setDelonIdx(Math.floor((dotIdx * DELON_PLATES.length) / 4))
                      }
                      className={`h-1.5 cursor-pointer rounded-full transition-all ${
                        dotIdx === activeDot
                          ? 'w-5 bg-[#1C1B1A]'
                          : 'w-1.5 bg-[#1C1B1A]/25 hover:bg-[#1C1B1A]/55'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="my-5 flex items-center gap-5">
                <motion.button
                  type="button"
                  onClick={() => setDelonIdx((i) => (i + 1) % DELON_PLATES.length)}
                  whileHover={{ scale: 1.07, rotate: -2 }}
                  whileTap={{ scale: 0.92, rotate: 2 }}
                  transition={BOUNCY_SPRING}
                  title="Click to cycle Alain Delon portrait"
                  className="relative h-44 w-32 shrink-0 cursor-pointer overflow-hidden rounded-t-full rounded-b-xl border border-[#1C1B1A]/15 bg-[#F6F1E7] shadow-sm sm:h-48 sm:w-36"
                >
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={currentDelon.src}
                      src={currentDelon.src}
                      alt={currentDelon.title}
                      initial={{ opacity: 0, scale: 1.08, rotate: 2.5 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.94, rotate: -2.5 }}
                      transition={PLAYFUL_SPRING}
                      className="h-full w-full object-cover object-top grayscale-[15%] contrast-[1.04]"
                    />
                  </AnimatePresence>
                </motion.button>

                <div className="min-w-0">
                  <p className="font-serif text-xl italic leading-snug text-[#1C1B1A]">
                    “Defined by the enduring shadow of Alain Delon’s style.”
                  </p>
                  <p className="mt-2.5 line-clamp-2 font-mono text-[10px] uppercase tracking-[0.15em] text-[#1C1B1A]/55">
                    {currentDelon.title}
                  </p>
                </div>
              </div>

              {/* Rotating Mini Strip of Alain Delon Portraits & Film Stills */}
              <div className="grid grid-cols-5 gap-2 border-t border-[#1C1B1A]/10 pt-3.5">
                {stripPlates.map((item) => (
                  <motion.button
                    key={item.src}
                    type="button"
                    whileHover={{ y: -4, scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => setDelonIdx(item.realIdx)}
                    title={item.title}
                    className="aspect-[3/4] cursor-pointer overflow-hidden rounded-lg border border-[#1C1B1A]/12 bg-[#F6F1E7]"
                  >
                    <img
                      src={item.src}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover object-top grayscale-[18%]"
                    />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </div>

          <div className="flex flex-col justify-between gap-6 md:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#1C1B1A]/10 bg-[#EAE0D0]/45 p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                  01 · Perceptual Space
                </span>
                <p className="mt-2 text-sm leading-relaxed text-[#1C1B1A]/80">
                  Every swatch and pixel is converted from sRGB to perceptual{' '}
                  <strong className="font-medium text-[#1C1B1A]">CIELAB (L*a*b*)</strong> and
                  matched with the{' '}
                  <strong className="font-medium text-[#1C1B1A]">ΔE₂₀₀₀</strong> distance metric
                  so pairings track human vision rather than raw RGB Euclidean distance.
                </p>
              </div>

              <div className="rounded-2xl border border-[#1C1B1A]/10 bg-[#EAE0D0]/45 p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                  02 · Garment Extraction
                </span>
                <p className="mt-2 text-sm leading-relaxed text-[#1C1B1A]/80">
                  Uploaded photos pass through center-weighted foreground segmentation,{' '}
                  <strong className="font-medium text-[#1C1B1A]">K-Means++</strong> seeding, and a{' '}
                  <strong className="font-medium text-[#1C1B1A]">Gaussian Mixture Model (GMM)</strong>{' '}
                  to separate true fabric pigment from folds and studio backdrops.
                </p>
              </div>

              <div className="rounded-2xl border border-[#1C1B1A]/10 bg-[#EAE0D0]/45 p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                  03 · k-NN Archive Retrieval
                </span>
                <p className="mt-2 text-sm leading-relaxed text-[#1C1B1A]/80">
                  A <strong className="font-medium text-[#1C1B1A]">k-Nearest Neighbors</strong>{' '}
                  index across Sanzo Wada’s 159 pigments and 348 combinations retrieves authentic
                  2-, 3-, and 4-color pairings anchored to your garment.
                </p>
              </div>

              <div className="rounded-2xl border border-[#1C1B1A]/10 bg-[#EAE0D0]/45 p-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                  04 · Random Forest Scorer
                </span>
                <p className="mt-2 text-sm leading-relaxed text-[#1C1B1A]/80">
                  A {forestMeta.nEstimators}-tree{' '}
                  <strong className="font-medium text-[#1C1B1A]">Random Forest</strong> trained
                  offline on authentic Wada plates versus perturbed discordant palettes scores
                  lightness contrast and chromatic balance.
                </p>
              </div>
            </div>

            {/* Personal Note */}
            <div className="rounded-2xl border border-[#1C1B1A]/14 bg-[#EAE0D0]/70 p-6">
              <p className="font-serif text-xl font-light leading-relaxed text-[#1C1B1A]">
                Built by{' '}
                <a
                  href="https://github.com/ranro01"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#1C1B1A]/35 underline-offset-4 transition-colors hover:decoration-[#1C1B1A]"
                >
                  ranro (github.com/ranro01)
                </a>
                , a physicist, data scientist, and ML engineer who loves fashion and machine
                learning, too broke to buy the clothes, so he built this for pure fun.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Footer Bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <HaishokuLogo accentHex={accentHex} size="sm" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/45">
              Inspired by Sanzo Wada
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <motion.a
              whileHover={{ y: -3, scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              transition={BOUNCY_SPRING}
              href="https://github.com/sponsors/ranro01"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#1C1B1A]/20 bg-[#EAE0D0]/75 px-4 py-2 text-xs font-medium text-[#1C1B1A] transition-colors hover:border-[#1C1B1A]/45 hover:bg-[#EAE0D0]"
            >
              <Heart className="h-3.5 w-3.5 text-[#6B2737]" />
              <span>Support via GitHub Sponsors</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </motion.a>
          </div>
        </div>
      </div>
    </footer>
  );
}
