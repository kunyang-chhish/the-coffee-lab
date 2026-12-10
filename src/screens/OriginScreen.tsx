import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import {
  CUSTOM_VARIETY_ID,
  GROUPED_COUNTRIES,
  PROCESSES,
  ROAST_LEVELS,
  SENSORY_TARGETS,
  VARIETIES,
} from '../data/coffeeAtlas';
import type { AtlasCountry, CompositionType } from '../types/coffee';
import { resolveVarietiesProfile } from '../utils/extractionPhysics';
import { AppDropdown, type AppDropdownGroup, type AppDropdownOption } from '../components/AppDropdown';
import { RoastSpectrumSelector } from '../components/RoastSpectrumSelector';
import { VarietalPickerSheet } from '../components/VarietalPickerSheet';
import { triggerHaptic } from '../utils/audioAndWakeLock';

interface OriginScreenProps {
  composition: CompositionType;
  onChangeComposition: (comp: CompositionType) => void;
  blendSplitA: number;
  onChangeBlendSplitA: (val: number) => void;
  countryAId: string;
  onChangeCountryA: (id: string) => void;
  varietyAIds: string[];
  onChangeVarietyAIds: (ids: string[]) => void;
  customVarietyA: string;
  onChangeCustomVarietyA: (val: string) => void;
  processAId: string;
  onChangeProcessA: (id: string) => void;
  countryBId: string;
  onChangeCountryB: (id: string) => void;
  varietyBId: string;
  onChangeVarietyB: (id: string) => void;
  customVarietyB: string;
  onChangeCustomVarietyB: (val: string) => void;
  processBId: string;
  onChangeProcessB: (id: string) => void;
  roastId: string;
  onChangeRoast: (id: string) => void;
  targetId: string;
  onChangeTarget: (id: string) => void;
  selectedCountryA: AtlasCountry | null;
  selectedCountryB: AtlasCountry | null;
  isOriginComplete: boolean;
  onContinue: () => void;
  onVarietalSheetOpenChange?: (open: boolean) => void;
}

export const OriginScreen: React.FC<OriginScreenProps> = ({
  composition,
  onChangeComposition,
  blendSplitA,
  onChangeBlendSplitA,
  countryAId,
  onChangeCountryA,
  varietyAIds,
  onChangeVarietyAIds,
  customVarietyA,
  onChangeCustomVarietyA,
  processAId,
  onChangeProcessA,
  countryBId,
  onChangeCountryB,
  varietyBId,
  onChangeVarietyB,
  customVarietyB,
  onChangeCustomVarietyB,
  processBId,
  onChangeProcessB,
  roastId,
  onChangeRoast,
  targetId,
  onChangeTarget,
  selectedCountryA,
  selectedCountryB,
  isOriginComplete,
  onContinue,
  onVarietalSheetOpenChange,
}) => {
  const [varietalSheetOpen, setVarietalSheetOpen] = useState(false);

  const setSheetOpen = (next: boolean) => {
    setVarietalSheetOpen(next);
    onVarietalSheetOpenChange?.(next);
  };

  const blendPct = `${((blendSplitA - 5) / 90) * 100}%`;

  const resolvedVarietyA = useMemo(
    () =>
      resolveVarietiesProfile(
        composition === 'single' ? varietyAIds : varietyAIds.slice(0, 1),
        customVarietyA,
      ),
    [composition, varietyAIds, customVarietyA],
  );

  const resolvedVarietyB = useMemo(
    () => resolveVarietiesProfile(varietyBId ? [varietyBId] : [], customVarietyB),
    [varietyBId, customVarietyB],
  );

  // Compute live preview sensory stats for the Origin Hero Card
  const heroMetrics = useMemo(() => {
    const cA = selectedCountryA;
    const cB = selectedCountryB;
    const pA = PROCESSES.find((p) => p.id === processAId);
    const pB = PROCESSES.find((p) => p.id === processBId);
    const r = ROAST_LEVELS.find((rl) => rl.id === roastId);

    if (!cA && !cB) {
      return { density: 0, sweetness: 50, acidity: 50, clarity: 50, body: 50, active: false };
    }

    const wA = composition === 'single' ? 1 : blendSplitA / 100;
    const wB = 1 - wA;
    const baseA = cA || cB!;
    const baseB = cB || cA!;

    const clamp = (v: number) => Math.max(15, Math.min(98, Math.round(v)));
    const rawDensity =
      (baseA.density + resolvedVarietyA.densityMod) * wA +
      (baseB.density + resolvedVarietyB.densityMod) * wB;
    const density = Math.max(40, Math.min(100, Math.round(rawDensity * 100)));
    const sweetness = clamp(
      (baseA.bias.sweetness + resolvedVarietyA.sweetnessMod) * wA +
        (baseB.bias.sweetness + resolvedVarietyB.sweetnessMod) * wB +
        (pA?.shift.sweetness ?? 0) * wA +
        (pB?.shift.sweetness ?? 0) * wB +
        (r?.shift.sweetness ?? 0) * 0.5,
    );
    const acidity = clamp(
      (baseA.bias.acidity + resolvedVarietyA.acidityMod) * wA +
        (baseB.bias.acidity + resolvedVarietyB.acidityMod) * wB +
        (pA?.shift.acidity ?? 0) * wA +
        (pB?.shift.acidity ?? 0) * wB +
        (r?.shift.acidity ?? 0) * 0.5,
    );
    const clarity = clamp(
      (baseA.bias.clarity + resolvedVarietyA.clarityMod) * wA +
        (baseB.bias.clarity + resolvedVarietyB.clarityMod) * wB +
        (pA?.shift.clarity ?? 0) * wA +
        (pB?.shift.clarity ?? 0) * wB +
        (r?.shift.clarity ?? 0) * 0.5,
    );
    const body = clamp(
      baseA.bias.body * wA +
        baseB.bias.body * wB +
        (pA?.shift.body ?? 0) * wA +
        (pB?.shift.body ?? 0) * wB +
        (r?.shift.body ?? 0) * 0.5,
    );

    return { density, sweetness, acidity, clarity, body, active: true };
  }, [
    selectedCountryA,
    selectedCountryB,
    resolvedVarietyA,
    resolvedVarietyB,
    processAId,
    processBId,
    roastId,
    composition,
    blendSplitA,
  ]);

  const countryGroups = useMemo<AppDropdownGroup[]>(
    () =>
      GROUPED_COUNTRIES.map((grp) => ({
        label: grp.region,
        options: grp.items.map((c) => ({ value: c.id, label: c.name })),
      })),
    [],
  );

  const varietyOptions = useMemo<AppDropdownOption[]>(
    () => VARIETIES.map((v) => ({ value: v.id, label: v.name })),
    [],
  );

  const processOptions = useMemo<AppDropdownOption[]>(
    () => PROCESSES.map((p) => ({ value: p.id, label: p.name })),
    [],
  );

  const heroTitle =
    composition === 'blend'
      ? selectedCountryA && selectedCountryB
        ? `${selectedCountryA.name} × ${selectedCountryB.name}`
        : selectedCountryA
        ? `${selectedCountryA.name} × Blend B`
        : 'Configure Blend'
      : selectedCountryA
      ? selectedCountryA.name
      : 'Select Origin Lot';

  const heroRegion =
    composition === 'blend'
      ? `${blendSplitA}% / ${100 - blendSplitA}% Custom Blend`
      : selectedCountryA
      ? selectedCountryA.region
      : 'ORIGIN & TERROIR';

  return (
    <div className="space-y-5 pb-20 phone-land:space-y-0 phone-land:grid phone-land:grid-cols-12 phone-land:gap-4 phone-land:items-start phone-land:pb-20">
      {/* LEFT COLUMN (Landscape col-span-6): Origin & Terroir Card + Origin & Cultivar Selectors */}
      <div className="space-y-5 phone-land:col-span-6 phone-land:space-y-4 phone-land:min-w-0">
      {/* COMPACT EDITORIAL ORIGIN & TERROIR HERO CARD */}
      <section className="relative lab-card rounded-3xl p-4 sm:p-5 overflow-hidden">
        {/* Ambient radial glow inside hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(232,111,58,0.22) 0%, rgba(232,111,58,0.04) 50%, rgba(7,7,9,0) 75%)',
          }}
        />

        {/* Composition Mode Switch inside Hero */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div className="inline-flex bg-[#070709]/90 p-0.5 rounded-xl border border-white/[0.08] text-[11px]">
            {(
              [
                { id: 'single', label: 'Single Origin' },
                { id: 'blend', label: 'Blend' },
              ] as const
            ).map((opt) => {
              const isActive = composition === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (composition !== opt.id) {
                      triggerHaptic('toggle');
                      onChangeComposition(opt.id);
                    }
                  }}
                  className={`relative px-3 py-1 rounded-lg font-medium transition-colors ${
                    isActive ? 'text-[#FF9466] font-semibold' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="origin-composition-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] pointer-events-none"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Country Display Title + Compact Metric Boxes */}
        <div className="relative z-10 pt-3.5 space-y-3">
          <div>
            <p className="text-[11px] font-mono tracking-wider text-[#FF9466] uppercase">
              {heroRegion}
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50 leading-tight text-balance">
              {heroTitle}
            </h2>
          </div>

          {/* Live Density + Acidity + Clarity Metric Boxes */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="scale-bezel border border-white/[0.08] rounded-xl px-3 py-2">
              <span className="block text-[9px] font-mono text-zinc-500">DENSITY</span>
              <span className="text-base font-mono font-bold text-[#FF9466]">
                {heroMetrics.active ? heroMetrics.density : '—'}
              </span>
            </div>
            <div className="scale-bezel border border-white/[0.08] rounded-xl px-3 py-2">
              <span className="block text-[9px] font-mono text-zinc-500">ACIDITY</span>
              <span className="text-base font-mono font-bold text-[#FF9466]">
                {heroMetrics.active ? `${heroMetrics.acidity}` : '—'}
              </span>
            </div>
            <div className="scale-bezel border border-white/[0.08] rounded-xl px-3 py-2">
              <span className="block text-[9px] font-mono text-zinc-500">CLARITY</span>
              <span className="text-base font-mono font-bold text-[#FF9466]">
                {heroMetrics.active ? `${heroMetrics.clarity}` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Lowercase <country>: <characteristics> Tasting Note Banner */}
        {(selectedCountryA || (composition === 'blend' && selectedCountryB)) && (
          <div className="relative z-10 mt-3.5 pt-3 border-t border-white/[0.08] space-y-1 text-xs text-zinc-400 leading-relaxed">
            {selectedCountryA && (
              <p>
                <span className="lowercase text-[#FF9466] font-medium">
                  {selectedCountryA.name.toLowerCase()}:
                </span>{' '}
                <span>{selectedCountryA.notes.toLowerCase()}</span>
              </p>
            )}
            {composition === 'blend' && selectedCountryB && (
              <p>
                <span className="lowercase text-[#FF9466] font-medium">
                  {selectedCountryB.name.toLowerCase()}:
                </span>{' '}
                <span>{selectedCountryB.notes.toLowerCase()}</span>
              </p>
            )}
          </div>
        )}
      </section>

      {/* BLEND SPLIT SLIDER (Only when Blend active) */}
      {composition === 'blend' && (
        <div className="lab-card rounded-2xl p-4 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#FF9466] font-semibold">
              {blendSplitA}% {selectedCountryA ? selectedCountryA.name : 'Lot A'}
            </span>
            <span className="text-zinc-400">
              {100 - blendSplitA}% {selectedCountryB ? selectedCountryB.name : 'Lot B'}
            </span>
          </div>
          <input
            type="range"
            min="5"
            max="95"
            step="5"
            aria-label="Blend Ratio Split"
            value={blendSplitA}
            style={{ '--range-pct': blendPct } as React.CSSProperties}
            onChange={(e) => onChangeBlendSplitA(Number(e.target.value))}
            className="w-full"
          />
        </div>
      )}

      {/* ORIGIN, CULTIVAR & PROCESSING CUSTOM DROPDOWNS */}
      <section className="space-y-5">
        {/* Component A */}
        <div className="space-y-3.5">
          <h3 className="text-xs font-semibold tracking-wide text-zinc-300 uppercase font-mono">
            {composition === 'single' ? 'Origin & Cultivar' : `Component A · ${blendSplitA}%`}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 phone-land:grid-cols-2 gap-3 phone-land:gap-2.5">
            <AppDropdown
              id="country-a"
              ariaLabel="Origin Country"
              value={countryAId}
              placeholder="Origin"
              groups={countryGroups}
              onChange={onChangeCountryA}
            />

            {composition === 'single' ? (
              <button
                id="variety-a"
                type="button"
                aria-label="Variety or Cultivar"
                aria-haspopup="dialog"
                aria-expanded={varietalSheetOpen}
                onClick={() => {
                  triggerHaptic('toggle');
                  setSheetOpen(true);
                }}
                className={`w-full phone-land:col-span-2 phone-land:order-3 bg-[#111216] border rounded-xl px-3.5 py-3 text-left flex items-center justify-between gap-2.5 transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:border-[#E86F3A] cursor-pointer ${
                  varietalSheetOpen
                    ? 'border-[#E86F3A]/70 shadow-[0_0_22px_rgba(232,111,58,0.16)]'
                    : varietyAIds.length > 0
                    ? 'border-white/15 hover:border-white/25'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <span
                  className={`text-sm font-medium truncate flex-1 min-w-0 ${
                    varietyAIds.length > 0 ? 'text-zinc-100' : 'text-zinc-500'
                  }`}
                >
                  {varietyAIds.length > 0
                    ? resolvedVarietyA.displayLabel
                    : 'Varietal(s)'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#E86F3A] shrink-0 transition-transform duration-200 ${
                    varietalSheetOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            ) : (
              <AppDropdown
                id="variety-a"
                ariaLabel="Variety or Cultivar"
                value={varietyAIds[0] ?? ''}
                placeholder="Varietal"
                options={varietyOptions}
                onChange={(val) => onChangeVarietyAIds(val ? [val] : [])}
                className="phone-land:col-span-2 phone-land:order-3"
              />
            )}

            <AppDropdown
              id="process-a"
              ariaLabel="Processing Method"
              value={processAId}
              placeholder="Process"
              options={processOptions}
              onChange={onChangeProcessA}
              className="phone-land:order-2"
            />
          </div>

          {varietyAIds.includes(CUSTOM_VARIETY_ID) && (
            <input
              type="text"
              placeholder="Enter custom cultivar name..."
              value={customVarietyA}
              onChange={(e) => onChangeCustomVarietyA(e.target.value)}
              className="w-full scale-bezel border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E86F3A]"
            />
          )}
        </div>

        {/* Component B (Blend Mode) */}
        {composition === 'blend' && (
          <div className="space-y-3.5 pt-4 border-t border-white/[0.08]">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-300 uppercase font-mono">
              Component B · {100 - blendSplitA}%
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 phone-land:grid-cols-2 gap-3 phone-land:gap-2.5">
              <AppDropdown
                id="country-b"
                ariaLabel="Origin Country B"
                value={countryBId}
                placeholder="Origin"
                groups={countryGroups}
                onChange={onChangeCountryB}
              />

              <AppDropdown
                id="variety-b"
                ariaLabel="Variety B"
                value={varietyBId}
                placeholder="Varietal"
                options={varietyOptions}
                onChange={onChangeVarietyB}
                className="phone-land:col-span-2 phone-land:order-3"
              />

              <AppDropdown
                id="process-b"
                ariaLabel="Processing Method B"
                value={processBId}
                placeholder="Process"
                options={processOptions}
                onChange={onChangeProcessB}
                className="phone-land:order-2"
              />
            </div>

            {varietyBId === 'custom' && (
              <input
                type="text"
                placeholder="Enter custom cultivar name for Lot B..."
                value={customVarietyB}
                onChange={(e) => onChangeCustomVarietyB(e.target.value)}
                className="w-full scale-bezel border border-white/[0.12] rounded-xl px-4 py-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E86F3A]"
              />
            )}
          </div>
        )}
      </section>
      </div>

      {/* RIGHT COLUMN (Landscape col-span-6): Roast Development, Target Cup Profile & Continue CTA */}
      <div className="space-y-5 phone-land:col-span-6 phone-land:space-y-4 phone-land:min-w-0">
      {/* ROAST SPECTRUM SELECTOR & TARGET CUP PROFILE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 phone-land:grid-cols-1! gap-6 phone-land:gap-4 items-start">
        {/* Horizontal 5-Step Roast Development Spectrum */}
        <RoastSpectrumSelector roastId={roastId} onChangeRoast={onChangeRoast} />

        {/* 2x2 Target Cup Profile Glass Tiles */}
        <div className="space-y-3 phone-land:space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-zinc-300 uppercase font-mono">
            Target Cup Profile
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {SENSORY_TARGETS.map((t) => {
              const selected = t.id === targetId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('toggle');
                    onChangeTarget(t.id);
                  }}
                  className={`rounded-2xl p-4 phone-land:p-3 text-left flex flex-col justify-between min-h-[104px] phone-land:min-h-[82px] active:scale-[0.98] transition-all ${
                    selected
                      ? 'bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466]'
                      : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold leading-snug ${
                      selected ? 'text-[#FF9466]' : 'text-zinc-100'
                    }`}
                  >
                    {t.name}
                  </span>
                  <p
                    className={`text-[11px] leading-relaxed mt-2 phone-land:mt-1.5 ${
                      selected ? 'text-[#FF9466]/80' : 'text-zinc-400'
                    }`}
                  >
                    {t.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTINUE TO LAB ACTION BAR (inactive/disabled until all Origin fields are selected) */}
      <div className="pt-2 phone-land:pt-0">
        <motion.button
          type="button"
          disabled={!isOriginComplete}
          whileTap={isOriginComplete ? { scale: 0.97 } : undefined}
          onClick={() => {
            triggerHaptic('toggle');
            onContinue();
          }}
          className={`w-full py-4 phone-land:py-3.5 px-5 rounded-2xl bg-[#E86F3A] text-[#070709] font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
            isOriginComplete
              ? 'hover:bg-[#F47E4A] active:bg-[#C25222] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_32px_rgba(232,111,58,0.42)]'
              : 'opacity-40 cursor-not-allowed'
          }`}
        >
          <span>Continue to Lab</span>
          <span aria-hidden="true">→</span>
        </motion.button>
      </div>
      </div>

      {/* Almost Full-Screen Multi-Select Varietal Picker Sheet (Single Origin) */}
      <VarietalPickerSheet
        isOpen={composition === 'single' && varietalSheetOpen}
        selectedIds={varietyAIds}
        customVarietyName={customVarietyA}
        onCancel={() => setSheetOpen(false)}
        onConfirm={(nextIds, nextCustomName) => {
          onChangeVarietyAIds(nextIds);
          onChangeCustomVarietyA(nextCustomName);
          setSheetOpen(false);
        }}
      />
    </div>
  );
};
