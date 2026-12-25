import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  ImagePlus,
  Layers,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getReadableInkColor } from '../ml/colorScience';
import {
  extractGarmentFromFile,
  getAllSwatches,
  recommendWadaPalettes,
} from '../ml/recommender';
import type {
  ExtractionResult,
  RecommendedPalette,
} from '../types/haishoku';
import { BOUNCY_SPRING, PLAYFUL_SPRING } from '../ml/springPhysics';
import type { GalleryPlate } from './EditorialMarquee';
import { OutfitPreviewBlock } from './OutfitPreviewBlock';

interface ColorStudioProps {
  activeHex: string;
  onAccentChange: (hex: string) => void;
  externalPlate?: { plate: GalleryPlate; seq: number } | null;
}

const EDITORIAL_SWATCHES = [
  { name: 'Deep Navy', hex: '#1B2A4A' },
  { name: 'Olive Green', hex: '#4A5D3F' },
  { name: 'Burgundy', hex: '#6B2737' },
  { name: 'Maroon', hex: '#521822' },
  { name: 'Yellow Ochre', hex: '#C9963B' },
  { name: 'Sun-Washed Beige', hex: '#EAE0D0' },
  { name: 'Burnt Sienna', hex: '#AE5224' },
  { name: 'Slate Blue', hex: '#355070' },
];

const SAMPLE_GARMENTS = [
  {
    label: 'Archival Linen Shirt',
    src: '/editorial/linen.jpg',
    filename: 'linen-shirt.jpg',
  },
  {
    label: 'Boteh Wool Coat',
    src: '/editorial/coat.jpg',
    filename: 'wool-coat.jpg',
  },
];

export function ColorStudio({ activeHex, onAccentChange, externalPlate }: ColorStudioProps) {
  const [mode, setMode] = useState<'upload' | 'swatch'>('swatch');
  const [sizeFilter, setSizeFilter] = useState<'all' | 2 | 3 | 4>('all');
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const [expandedPaletteId, setExpandedPaletteId] = useState<number | null>(null);
  const [selectedPalette, setSelectedPalette] = useState<RecommendedPalette | null>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [swatchSearch, setSwatchSearch] = useState('');
  const [hexInput, setHexInput] = useState(activeHex);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const allSwatches = useMemo(() => getAllSwatches(), []);

  useEffect(() => {
    setHexInput(activeHex.toUpperCase());
  }, [activeHex]);

  const recommendations = useMemo(
    () => recommendWadaPalettes(activeHex, 4),
    [activeHex]
  );

  const visiblePalettes = useMemo(() => {
    if (sizeFilter === 2) return recommendations.recommendations['2'];
    if (sizeFilter === 3) return recommendations.recommendations['3'];
    if (sizeFilter === 4) return recommendations.recommendations['4'];
    return [
      ...recommendations.recommendations['2'].slice(0, 2),
      ...recommendations.recommendations['3'].slice(0, 2),
      ...recommendations.recommendations['4'].slice(0, 2),
    ];
  }, [recommendations, sizeFilter]);

  useEffect(() => {
    if (visiblePalettes.length > 0) {
      setSelectedPalette((prev) => {
        if (prev && visiblePalettes.some((p) => p.id === prev.id)) return prev;
        return visiblePalettes[0];
      });
    }
  }, [visiblePalettes]);

  const filteredArchiveSwatches = useMemo(() => {
    const q = swatchSearch.trim().toLowerCase();
    if (!q) return allSwatches.slice(0, 24);
    return allSwatches
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.hex.toLowerCase().includes(q) ||
          s.families.some((f) => f.toLowerCase().includes(q))
      )
      .slice(0, 24);
  }, [allSwatches, swatchSearch]);

  const processFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setExtractError('Please choose a valid image file (JPG, PNG, WebP).');
        return;
      }
      setIsExtracting(true);
      setExtractError(null);
      try {
        const res = await extractGarmentFromFile(file);
        setPreviewUrl((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return res.previewUrl;
        });
        setExtraction(res.extraction);
        onAccentChange(res.extraction.dominant.hex);
      } catch (err) {
        setExtractError(err instanceof Error ? err.message : 'Could not analyze garment.');
      } finally {
        setIsExtracting(false);
      }
    },
    [onAccentChange]
  );

  const handleSampleGarment = useCallback(async (src: string, filename: string) => {
    setMode('upload');
    setIsExtracting(true);
    setExtractError(null);
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
      await processFile(file);
    } catch {
      setExtractError('Could not load sample garment image.');
      setIsExtracting(false);
    }
  }, [processFile]);

  useEffect(() => {
    if (externalPlate) {
      handleSampleGarment(externalPlate.plate.src, `${externalPlate.plate.id}.jpg`);
    }
  }, [externalPlate, handleSampleGarment]);

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex.toUpperCase()).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((cur) => (cur === hex ? null : cur));
    }, 1400);
  };

  const handleHexSubmit = (value: string) => {
    setHexInput(value);
    const cleaned = value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
      onAccentChange(cleaned);
    }
  };

  return (
    <section id="studio" className="mx-auto max-w-6xl px-6 py-20 md:px-10 md:py-28">
      {/* Section Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.7 }}
        className="flex flex-col justify-between gap-6 border-b editorial-rule pb-8 md:flex-row md:items-end"
      >
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#1C1B1A]/50">
            Section 01 · Interactive Studio
          </span>
          <h2 className="mt-2 font-serif text-4xl font-light tracking-[-0.015em] text-[#1C1B1A] md:text-5xl">
            The Color Studio
          </h2>
        </div>

        {/* Mode Toggle Pill */}
        <div className="inline-flex rounded-full border border-[#1C1B1A]/15 bg-[#EAE0D0]/75 p-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMode('swatch')}
            className={`relative inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium tracking-wide transition-colors ${
              mode === 'swatch' ? 'text-[#F6F1E7]' : 'text-[#1C1B1A]/70 hover:text-[#1C1B1A]'
            }`}
          >
            {mode === 'swatch' && (
              <motion.span
                layoutId="studio-mode-pill"
                transition={BOUNCY_SPRING}
                className="absolute inset-0 rounded-full bg-[#1C1B1A] shadow-xs"
              />
            )}
            <Palette className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">Pick a Swatch</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMode('upload')}
            className={`relative inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium tracking-wide transition-colors ${
              mode === 'upload' ? 'text-[#F6F1E7]' : 'text-[#1C1B1A]/70 hover:text-[#1C1B1A]'
            }`}
          >
            {mode === 'upload' && (
              <motion.span
                layoutId="studio-mode-pill"
                transition={BOUNCY_SPRING}
                className="absolute inset-0 rounded-full bg-[#1C1B1A] shadow-xs"
              />
            )}
            <ImagePlus className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">Upload Garment Photo</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Studio Top Grid: Input Control + Live Perceptual Readout */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Control Column */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {mode === 'upload' ? (
              <motion.div
                key="upload-panel"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="rounded-2xl border border-[#1C1B1A]/12 bg-[#EAE0D0]/55 p-6"
              >
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) processFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-all duration-300 ${
                    isDragging
                      ? 'border-[#1C1B1A] bg-[#F6F1E7]'
                      : 'border-[#1C1B1A]/25 bg-[#F6F1E7]/70 hover:border-[#1C1B1A]/50 hover:bg-[#F6F1E7]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) processFile(file);
                    }}
                  />

                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-[#F6F1E7] shadow-xs transition-transform duration-300 group-hover:scale-105 accent-transition"
                    style={{ backgroundColor: activeHex }}
                  >
                    <Upload className="h-5 w-5" />
                  </div>

                  <p className="mt-4 font-serif text-2xl font-light text-[#1C1B1A]">
                    {isExtracting ? 'Extracting fabric tones…' : 'Drop a dress, coat, or shirt photo'}
                  </p>
                  <p className="mt-1.5 max-w-sm text-xs text-[#1C1B1A]/60">
                    Click to browse or drag an image here.
                  </p>

                  {extractError && (
                    <p className="mt-3 font-mono text-xs text-[#6B2737]">{extractError}</p>
                  )}
                </div>

                {/* Quick Sample Garments */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                    Or try an archival garment plate:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_GARMENTS.map((sample) => (
                      <motion.button
                        key={sample.filename}
                        type="button"
                        whileHover={{ scale: 1.06, y: -2 }}
                        whileTap={{ scale: 0.92 }}
                        transition={BOUNCY_SPRING}
                        onClick={() => handleSampleGarment(sample.src, sample.filename)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#1C1B1A]/15 bg-[#F6F1E7] px-3.5 py-1.5 text-xs text-[#1C1B1A]/80 transition-colors hover:border-[#1C1B1A]/40"
                      >
                        <Sparkles className="h-3 w-3 opacity-60" />
                        <span>{sample.label}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Extracted Preview & Cluster Swatches */}
                {previewUrl && extraction && (
                  <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[#1C1B1A]/10 pt-6 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <div className="overflow-hidden rounded-xl border border-[#1C1B1A]/12 bg-[#F6F1E7]">
                        <img
                          src={previewUrl}
                          alt="Uploaded garment"
                          className="h-44 w-full object-cover"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col justify-between sm:col-span-8">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                          GMM Fabric Clusters · Click any tone to harmonize
                        </span>
                        <div className="mt-3 grid grid-cols-2 gap-2.5">
                          {extraction.tones.map((tone, idx) => {
                            const isSelected =
                              tone.hex.toLowerCase() === activeHex.toLowerCase();
                            return (
                              <motion.button
                                key={`${tone.hex}-${idx}`}
                                type="button"
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => onAccentChange(tone.hex)}
                                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                                  isSelected
                                    ? 'border-[#1C1B1A] bg-[#F6F1E7] shadow-xs'
                                    : 'border-[#1C1B1A]/12 bg-[#F6F1E7]/75 hover:border-[#1C1B1A]/35'
                                }`}
                              >
                                <span
                                  className="h-9 w-9 shrink-0 rounded-lg border border-[#1C1B1A]/10"
                                  style={{ backgroundColor: tone.hex }}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-[11px] font-medium uppercase text-[#1C1B1A]">
                                      {tone.hex}
                                    </span>
                                  </div>
                                  <span className="block truncate font-mono text-[9px] uppercase tracking-wider text-[#1C1B1A]/50">
                                    {tone.role.replace('_', ' ')} ·{' '}
                                    {Math.round(tone.proportion * 100)}%
                                  </span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="swatch-panel"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="rounded-2xl border border-[#1C1B1A]/12 bg-[#EAE0D0]/55 p-6"
              >
                {/* Curated Editorial Swatches + Native Picker */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/55">
                    Editorial Base Swatches
                  </span>

                  <div className="flex items-center gap-2.5">
                    <label className="relative flex cursor-pointer items-center gap-2 rounded-full border border-[#1C1B1A]/18 bg-[#F6F1E7] px-3 py-1.5">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(activeHex) ? activeHex : '#1B2A4A'}
                        onChange={(e) => onAccentChange(e.target.value)}
                        className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                        aria-label="Custom color picker"
                      />
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/75">
                        Custom
                      </span>
                    </label>

                    <input
                      type="text"
                      value={hexInput}
                      onChange={(e) => handleHexSubmit(e.target.value)}
                      maxLength={7}
                      aria-label="Hex color code"
                      className="w-24 rounded-full border border-[#1C1B1A]/18 bg-[#F6F1E7] px-3 py-1.5 text-center font-mono text-xs uppercase text-[#1C1B1A] focus:border-[#1C1B1A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {EDITORIAL_SWATCHES.map((swatch) => {
                    const active = swatch.hex.toLowerCase() === activeHex.toLowerCase();
                    return (
                      <motion.button
                        key={swatch.hex}
                        type="button"
                        whileHover={{ y: -4, scale: 1.04 }}
                        whileTap={{ scale: 0.94 }}
                        transition={BOUNCY_SPRING}
                        onClick={() => onAccentChange(swatch.hex)}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-[#1C1B1A] bg-[#F6F1E7] shadow-xs'
                            : 'border-[#1C1B1A]/10 bg-[#F6F1E7]/70 hover:border-[#1C1B1A]/35'
                        }`}
                      >
                        <span
                          className="h-8 w-8 shrink-0 rounded-lg border border-[#1C1B1A]/12"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-serif text-sm font-medium text-[#1C1B1A]">
                            {swatch.name}
                          </p>
                          <p className="font-mono text-[10px] uppercase text-[#1C1B1A]/50">
                            {swatch.hex}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Searchable Wada Pigment Drawer */}
                <div className="mt-6 border-t border-[#1C1B1A]/10 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                      Wada Pigment Archive (159 Pigments)
                    </span>
                    <input
                      type="search"
                      value={swatchSearch}
                      onChange={(e) => setSwatchSearch(e.target.value)}
                      placeholder="Filter by name, hex, or family…"
                      className="w-full rounded-full border border-[#1C1B1A]/15 bg-[#F6F1E7] px-3.5 py-1.5 text-xs text-[#1C1B1A] placeholder:text-[#1C1B1A]/40 focus:border-[#1C1B1A] focus:outline-none sm:w-56"
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {filteredArchiveSwatches.map((sw) => {
                      const active = sw.hex.toLowerCase() === activeHex.toLowerCase();
                      return (
                        <motion.button
                          key={sw.id}
                          type="button"
                          whileHover={{ scale: 1.12, y: -2 }}
                          whileTap={{ scale: 0.9 }}
                          transition={BOUNCY_SPRING}
                          onClick={() => onAccentChange(sw.hex)}
                          title={`${sw.name} (${sw.hex})`}
                          className={`group inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-all ${
                            active
                              ? 'border-[#1C1B1A] bg-[#F6F1E7] shadow-xs'
                              : 'border-[#1C1B1A]/12 bg-[#F6F1E7]/75 hover:border-[#1C1B1A]/40'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-[#1C1B1A]/15"
                            style={{ backgroundColor: sw.hex }}
                          />
                          <span className="max-w-[110px] truncate text-[11px] text-[#1C1B1A]/85">
                            {sw.name}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Live Perceptual Readout Card */}
        <div className="lg:col-span-5">
          <div className="flex h-full flex-col justify-between rounded-2xl border border-[#1C1B1A]/12 bg-[#F6F1E7] p-6 shadow-[0_14px_40px_-28px_rgba(28,27,26,0.3)]">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/50">
                  Perceptual Anchor Readout
                </span>
                <span className="rounded-full border border-[#1C1B1A]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/70">
                  CIELAB D65
                </span>
              </div>

              {/* Morphing Garment Swatch Banner */}
              <motion.div
                animate={{ backgroundColor: activeHex }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 flex h-32 flex-col justify-between rounded-xl border border-[#1C1B1A]/10 p-4"
                style={{ color: getReadableInkColor(activeHex) }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-80">
                    Active Garment Tone
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyHex(activeHex)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider backdrop-blur-xs transition-opacity hover:opacity-90"
                  >
                    {copiedHex === activeHex ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>{activeHex.toUpperCase()}</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <p className="font-serif text-2xl font-light">
                    Nearest Archive: {recommendations.nearest_anchor.name}
                  </p>
                </div>
              </motion.div>

              {/* LAB & Delta E Telemetry */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#1C1B1A]/10 bg-[#EAE0D0]/45 p-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#1C1B1A]/50">
                    CIELAB (L* a* b*)
                  </span>
                  <p className="mt-1 font-mono text-xs font-medium text-[#1C1B1A]">
                    {recommendations.query.lab.map((v) => v.toFixed(1)).join(' · ')}
                  </p>
                </div>

                <div className="rounded-xl border border-[#1C1B1A]/10 bg-[#EAE0D0]/45 p-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#1C1B1A]/50">
                    ΔE₂₀₀₀ to Wada
                  </span>
                  <p className="mt-1 font-mono text-xs font-medium text-[#1C1B1A]">
                    {recommendations.nearest_anchor.delta_e.toFixed(2)} units
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#1C1B1A]/10 pt-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-4 w-4 rounded-full border border-[#1C1B1A]/15"
                  style={{ backgroundColor: recommendations.nearest_anchor.hex }}
                />
                <span className="font-serif text-sm italic text-[#1C1B1A]/75">
                  {recommendations.nearest_anchor.name} ({recommendations.nearest_anchor.hex})
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/45">
                k-NN Match
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations Header & Size Filter */}
      <div className="mt-16 flex flex-wrap items-end justify-between gap-4 border-b editorial-rule pb-5">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1B1A]/50">
            Curated Combinations · Random Forest Scored
          </span>
          <h3 className="mt-1 font-serif text-3xl font-light text-[#1C1B1A]">
            Timeless Outfit Pairings
          </h3>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[#1C1B1A]/15 bg-[#EAE0D0]/65 p-1">
          {(
            [
              { id: 'all', label: 'All (2-4)' },
              { id: 2, label: '2-Color' },
              { id: 3, label: '3-Color' },
              { id: 4, label: '4-Color' },
            ] as const
          ).map((tab) => (
            <motion.button
              key={String(tab.id)}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setSizeFilter(tab.id)}
              className={`relative cursor-pointer rounded-full px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                sizeFilter === tab.id
                  ? 'text-[#F6F1E7]'
                  : 'text-[#1C1B1A]/65 hover:text-[#1C1B1A]'
              }`}
            >
              {sizeFilter === tab.id && (
                <motion.span
                  layoutId="studio-size-pill"
                  transition={BOUNCY_SPRING}
                  className="absolute inset-0 rounded-full bg-[#1C1B1A]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Palette Cards Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {visiblePalettes.map((palette) => {
          const isExpanded = expandedPaletteId === palette.id;
          const isActivePreview = selectedPalette?.id === palette.id;

          return (
            <motion.article
              key={palette.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              whileHover={{ y: -5, scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              transition={PLAYFUL_SPRING}
              onClick={() => {
                setSelectedPalette(palette);
                setExpandedPaletteId(isExpanded ? null : palette.id);
              }}
              className={`group cursor-pointer rounded-2xl border p-5 transition-all duration-300 ${
                isActivePreview
                  ? 'border-[#1C1B1A]/45 bg-[#F6F1E7] shadow-[0_20px_50px_-30px_rgba(28,27,26,0.4)]'
                  : 'border-[#1C1B1A]/12 bg-[#EAE0D0]/45 hover:border-[#1C1B1A]/30 hover:bg-[#F6F1E7]/85'
              }`}
            >
              {/* Card Top Meta */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1C1B1A]/55">
                    No. {String(palette.id).padStart(3, '0')} · {palette.size}-Color
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#4A5D3F]/30 bg-[#4A5D3F]/10 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#4A5D3F]">
                    <Check className="h-2.5 w-2.5" />
                    Sanzo Approved
                  </span>
                </div>

                <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/65">
                  <span>Harmony {palette.harmony_score.toFixed(1)}%</span>
                  <span className="text-[#1C1B1A]/30">·</span>
                  <span>ΔL* {palette.lightness_span}</span>
                </div>
              </div>

              {/* Tactile Swatch Strip */}
              <div className="mt-4 flex h-24 overflow-hidden rounded-xl border border-[#1C1B1A]/10 shadow-xs">
                {palette.colors.map((c) => (
                  <motion.div
                    key={c.id}
                    whileHover={{ flexGrow: 1.65 }}
                    transition={BOUNCY_SPRING}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyHex(c.hex);
                    }}
                    className="relative flex flex-1 flex-col justify-between p-3 transition-all"
                    style={{
                      backgroundColor: c.hex,
                      color: getReadableInkColor(c.hex),
                    }}
                    title={`Click to copy ${c.hex.toUpperCase()}`}
                  >
                    <span className="font-mono text-[9px] uppercase opacity-0 transition-opacity duration-200 group-hover:opacity-85">
                      {copiedHex === c.hex ? 'Copied!' : c.hex}
                    </span>
                    <span className="truncate font-serif text-xs italic opacity-90">
                      {c.name}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Footer Hint */}
              <div className="mt-3.5 flex items-center justify-between text-xs text-[#1C1B1A]/60">
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 opacity-60" />
                  <span>Anchored by {palette.matched_swatch}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider">
                  <SlidersHorizontal className="h-3 w-3" />
                  {isExpanded ? 'Collapse details' : 'Expand swatches'}
                </span>
              </div>

              {/* Tactile Expanded Swatch Breakdown */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#1C1B1A]/10 pt-4 sm:grid-cols-2">
                      {palette.colors.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyHex(c.hex);
                          }}
                          className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1C1B1A]/10 bg-[#EAE0D0]/50 px-3 py-2 text-left transition-colors hover:border-[#1C1B1A]/35"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-5 w-5 shrink-0 rounded-full border border-[#1C1B1A]/12"
                              style={{ backgroundColor: c.hex }}
                            />
                            <div className="min-w-0">
                              <p className="truncate font-serif text-sm text-[#1C1B1A]">
                                {c.name}
                              </p>
                              <p className="font-mono text-[9px] text-[#1C1B1A]/50">
                                L* {c.lab[0]} · a* {c.lab[1]} · b* {c.lab[2]}
                              </p>
                            </div>
                          </div>
                          <span className="ml-2 font-mono text-[10px] uppercase text-[#1C1B1A]/75">
                            {copiedHex === c.hex ? 'Copied' : c.hex}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[#1C1B1A]/55">
                      <span>Max WCAG Contrast: {palette.max_wcag_contrast}:1</span>
                      <span>Anchor ΔE₂₀₀₀: {palette.anchor_delta_e}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.article>
          );
        })}
      </div>

      {/* Interactive Outfit Preview Block */}
      {selectedPalette && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6 }}
          className="mt-12"
        >
          <OutfitPreviewBlock palette={selectedPalette} anchorHex={activeHex} />
        </motion.div>
      )}
    </section>
  );
}
