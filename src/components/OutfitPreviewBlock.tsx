import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getReadableInkColor } from '../ml/colorScience';
import { BOUNCY_SPRING, PLAYFUL_SPRING } from '../ml/springPhysics';
import type { RecommendedPalette } from '../types/haishoku';

interface OutfitPreviewBlockProps {
  palette: RecommendedPalette;
  anchorHex: string;
}

const GARMENT_SLOTS = [
  { key: 'Top', subtitle: 'Shirt / Blouse' },
  { key: 'Bottom', subtitle: 'Trouser / Skirt' },
  { key: 'Layer', subtitle: 'Coat / Blazer' },
  { key: 'Accent', subtitle: 'Belt / Bag / Scarf' },
] as const;

export function OutfitPreviewBlock({ palette, anchorHex }: OutfitPreviewBlockProps) {
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    setRotation(0);
  }, [palette.id]);

  const colors = palette.colors;
  const assignedSlots = GARMENT_SLOTS.map((slot, index) => {
    const color = colors[(index + rotation) % colors.length];
    return {
      ...slot,
      color,
      isAnchor: color.hex.toLowerCase() === anchorHex.toLowerCase(),
    };
  });

  return (
    <div className="rounded-2xl border border-[#1C1B1A]/12 bg-[#EAE0D0]/55 p-6 backdrop-blur-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1B1A]/10 pb-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/50">
            Interactive Outfit Block · Combination #{palette.id}
          </span>
          <h4 className="mt-1 font-serif text-2xl font-light text-[#1C1B1A]">
            Tailored Proportion Study
          </h4>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.06, y: -2 }}
          whileTap={{ scale: 0.92, rotate: -6 }}
          transition={BOUNCY_SPRING}
          onClick={() => setRotation((r) => (r + 1) % colors.length)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#1C1B1A]/18 bg-[#F6F1E7] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#1C1B1A]/80 hover:border-[#1C1B1A]/40"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Rotate Pieces</span>
        </motion.button>
      </div>

      {/* Editorial Silhouette & Slot Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex items-center justify-center rounded-xl border border-[#1C1B1A]/10 bg-[#F6F1E7] p-6 lg:col-span-5">
          <div className="flex w-full max-w-[230px] flex-col gap-2">
            <div className="grid grid-cols-12 gap-2">
              <motion.div
                layout
                whileHover={{ scale: 1.04, y: -2 }}
                transition={PLAYFUL_SPRING}
                className="col-span-5 flex h-28 flex-col justify-between rounded-t-xl rounded-bl-sm p-2.5 shadow-xs"
                style={{
                  backgroundColor: assignedSlots[2].color.hex,
                  color: getReadableInkColor(assignedSlots[2].color.hex),
                }}
              >
                <span className="font-mono text-[9px] uppercase tracking-widest opacity-80">
                  Layer
                </span>
                <span className="truncate font-serif text-xs italic">
                  {assignedSlots[2].color.name}
                </span>
              </motion.div>
              <motion.div
                layout
                whileHover={{ scale: 1.04, y: -2 }}
                transition={PLAYFUL_SPRING}
                className="col-span-7 flex h-28 flex-col justify-between rounded-t-xl rounded-br-sm p-2.5 shadow-xs"
                style={{
                  backgroundColor: assignedSlots[0].color.hex,
                  color: getReadableInkColor(assignedSlots[0].color.hex),
                }}
              >
                <span className="font-mono text-[9px] uppercase tracking-widest opacity-80">
                  Top
                </span>
                <span className="truncate font-serif text-xs italic">
                  {assignedSlots[0].color.name}
                </span>
              </motion.div>
            </div>

            <motion.div
              layout
              whileHover={{ scale: 1.03 }}
              transition={PLAYFUL_SPRING}
              className="flex h-7 items-center justify-between rounded-sm px-3 shadow-xs"
              style={{
                backgroundColor: assignedSlots[3].color.hex,
                color: getReadableInkColor(assignedSlots[3].color.hex),
              }}
            >
              <span className="font-mono text-[9px] uppercase tracking-widest opacity-85">
                Accent
              </span>
              <span className="font-mono text-[9px] uppercase">
                {assignedSlots[3].color.hex}
              </span>
            </motion.div>

            <motion.div
              layout
              whileHover={{ scale: 1.03, y: 2 }}
              transition={PLAYFUL_SPRING}
              className="flex h-36 flex-col justify-between rounded-b-xl p-3 shadow-xs"
              style={{
                backgroundColor: assignedSlots[1].color.hex,
                color: getReadableInkColor(assignedSlots[1].color.hex),
              }}
            >
              <span className="font-mono text-[9px] uppercase tracking-widest opacity-80">
                Bottom
              </span>
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-xs italic">{assignedSlots[1].color.name}</span>
                <span className="font-mono text-[9px] uppercase opacity-75">
                  {assignedSlots[1].color.hex}
                </span>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
          {assignedSlots.map((item) => (
            <motion.div
              key={item.key}
              layout
              whileHover={{ y: -3, scale: 1.02 }}
              transition={BOUNCY_SPRING}
              className="flex items-center gap-3.5 rounded-xl border border-[#1C1B1A]/10 bg-[#F6F1E7]/90 p-3.5"
            >
              <div
                className="h-12 w-12 shrink-0 rounded-lg border border-[#1C1B1A]/12 shadow-xs"
                style={{ backgroundColor: item.color.hex }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                    {item.key}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-[#1C1B1A]/50">
                    {item.color.hex}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-serif text-base font-medium text-[#1C1B1A]">
                  {item.color.name}
                </p>
                <p className="text-[11px] text-[#1C1B1A]/55">{item.subtitle}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
