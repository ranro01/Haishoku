import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Quote, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { COLOR_QUOTES } from '../data/colorQuotes';
import { BOUNCY_SPRING, PLAYFUL_SPRING } from '../ml/springPhysics';

interface ColorQuotesBandProps {
  onSelectColor: (hex: string) => void;
}

export function ColorQuotesBand({ onSelectColor }: ColorQuotesBandProps) {
  const [filter, setFilter] = useState<'All' | 'Fashion' | 'Art & Culture'>('All');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const items = useMemo(() => {
    if (filter === 'All') return COLOR_QUOTES;
    return COLOR_QUOTES.filter((q) => q.category === filter);
  }, [filter]);

  useEffect(() => {
    setIndex(0);
  }, [filter]);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  const current = items[index % items.length];

  return (
    <section className="border-t editorial-rule bg-[#F6F1E7] py-14 md:py-16">
      <div
        className="mx-auto max-w-6xl px-6 md:px-10"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="rounded-2xl border border-[#1C1B1A]/12 bg-[#EAE0D0]/45 p-6 md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1C1B1A]/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Quote className="h-3.5 w-3.5 text-[#1C1B1A]/55" />
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/55">
                Notes on Color · Fashion & Culture
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-[#1C1B1A]/15 bg-[#F6F1E7]/85 p-1">
              {(['All', 'Fashion', 'Art & Culture'] as const).map((cat) => (
                <motion.button
                  key={cat}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setFilter(cat)}
                  className={`relative cursor-pointer rounded-full px-3.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${
                    filter === cat ? 'text-[#F6F1E7]' : 'text-[#1C1B1A]/65 hover:text-[#1C1B1A]'
                  }`}
                >
                  {filter === cat && (
                    <motion.span
                      layoutId="quote-filter-pill"
                      transition={BOUNCY_SPRING}
                      className="absolute inset-0 rounded-full bg-[#1C1B1A]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </motion.button>
              ))}
            </div>
          </div>

          <div className="mt-6 min-h-[124px]">
            <AnimatePresence mode="wait">
              <motion.blockquote
                key={current.id}
                initial={{ opacity: 0, y: 14, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.985 }}
                transition={PLAYFUL_SPRING}
                className="grid grid-cols-1 items-center gap-6 md:grid-cols-12"
              >
                <div className="md:col-span-9">
                  <p className="font-serif text-2xl font-light italic leading-snug text-[#1C1B1A] md:text-3xl">
                    “{current.quote}”
                  </p>
                  <footer className="mt-4 flex flex-wrap items-center gap-2.5">
                    <span className="font-serif text-base font-medium text-[#1C1B1A]">
                      - {current.author}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1C1B1A]/50">
                      · {current.role}
                    </span>
                  </footer>
                </div>

                <div className="flex md:col-span-3 md:justify-end">
                  <motion.button
                    type="button"
                    whileHover={{ y: -4, scale: 1.05, rotate: -1 }}
                    whileTap={{ scale: 0.94 }}
                    transition={BOUNCY_SPRING}
                    onClick={() => onSelectColor(current.swatchHex)}
                    className="inline-flex cursor-pointer items-center gap-3 rounded-xl border border-[#1C1B1A]/15 bg-[#F6F1E7] px-3.5 py-2.5 text-left shadow-xs hover:border-[#1C1B1A]/40"
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded-lg border border-[#1C1B1A]/12"
                      style={{ backgroundColor: current.swatchHex }}
                    />
                    <div>
                      <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#1C1B1A]/50">
                        <Sparkles className="h-2.5 w-2.5" />
                        Try Tone
                      </span>
                      <span className="block font-serif text-sm text-[#1C1B1A]">
                        {current.swatchName}
                      </span>
                    </div>
                  </motion.button>
                </div>
              </motion.blockquote>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#1C1B1A]/10 pt-4">
            <div className="flex items-center gap-1.5">
              {items.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ scale: 1.35 }}
                  whileTap={{ scale: 0.85 }}
                  transition={BOUNCY_SPRING}
                  aria-label={`Show quote by ${item.author}`}
                  onClick={() => setIndex(idx)}
                  className={`h-1.5 cursor-pointer rounded-full transition-colors ${
                    idx === index
                      ? 'w-6 bg-[#1C1B1A]'
                      : 'w-1.5 bg-[#1C1B1A]/25 hover:bg-[#1C1B1A]/50'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.12, x: -2 }}
                whileTap={{ scale: 0.88 }}
                transition={BOUNCY_SPRING}
                aria-label="Previous quote"
                onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#1C1B1A]/15 bg-[#F6F1E7] text-[#1C1B1A]/75 hover:border-[#1C1B1A]/40 hover:text-[#1C1B1A]"
              >
                <ChevronLeft className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.12, x: 2 }}
                whileTap={{ scale: 0.88 }}
                transition={BOUNCY_SPRING}
                aria-label="Next quote"
                onClick={() => setIndex((i) => (i + 1) % items.length)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#1C1B1A]/15 bg-[#F6F1E7] text-[#1C1B1A]/75 hover:border-[#1C1B1A]/40 hover:text-[#1C1B1A]"
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
