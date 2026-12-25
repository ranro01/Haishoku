import Lenis from 'lenis';
import { useEffect, useState } from 'react';
import { AboutFooter } from './components/AboutFooter';
import { ColorQuotesBand } from './components/ColorQuotesBand';
import { ColorStudio } from './components/ColorStudio';
import { EditorialMarquee, type GalleryPlate } from './components/EditorialMarquee';
import { HeroSection } from './components/HeroSection';
import { LookbookSection } from './components/LookbookSection';
import { hexToRgb } from './ml/colorScience';

export function App() {
  const [activeHex, setActiveHex] = useState('#1B2A4A');
  const [selectedPlate, setSelectedPlate] = useState<{ plate: GalleryPlate; seq: number } | null>(
    null
  );

  // Smooth scrolling via Lenis
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // Subtle dynamic accent shift across page rules, borders, and highlights
  useEffect(() => {
    try {
      const [r, g, b] = hexToRgb(activeHex);
      const root = document.documentElement;
      root.style.setProperty('--accent-color', activeHex);
      root.style.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.12)`);
      root.style.setProperty('--accent-border', `rgba(${r}, ${g}, ${b}, 0.28)`);
    } catch {
      // Ignore transient partial hex inputs
    }
  }, [activeHex]);

  const jumpToStudio = () => {
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectFromLookbook = (hex: string) => {
    setActiveHex(hex);
    jumpToStudio();
  };

  const handlePickPlateForStudio = (plate: GalleryPlate) => {
    setSelectedPlate((prev) => ({ plate, seq: (prev?.seq ?? 0) + 1 }));
    jumpToStudio();
  };

  return (
    <div id="top" className="paper-grain min-h-screen bg-[#F6F1E7] text-[#1C1B1A]">
      {/* Subtle top accent wash */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[3px] accent-transition"
        style={{ backgroundColor: activeHex }}
      />

      <main>
        <HeroSection
          accentHex={activeHex}
          onJumpToStudio={jumpToStudio}
          onSelectSwatch={handleSelectFromLookbook}
        />
        <EditorialMarquee onPickPlateForStudio={handlePickPlateForStudio} />
        <ColorStudio
          activeHex={activeHex}
          onAccentChange={setActiveHex}
          externalPlate={selectedPlate}
        />
        <ColorQuotesBand onSelectColor={handleSelectFromLookbook} />
        <LookbookSection onSelectPaletteColor={handleSelectFromLookbook} />
      </main>

      <AboutFooter accentHex={activeHex} />
    </div>
  );
}

export default App;
