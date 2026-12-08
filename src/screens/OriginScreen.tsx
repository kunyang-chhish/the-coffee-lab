import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  GROUPED_COUNTRIES,
  PROCESSES,
  ROAST_LEVELS,
  SENSORY_TARGETS,
  VARIETIES,
} from '../data/coffeeAtlas';
import type { AtlasCountry, CompositionType } from '../types/coffee';
import { AppDropdown, type AppDropdownGroup, type AppDropdownOption } from '../components/AppDropdown';
import { CoffeeBeanIcon } from '../components/CoffeeBeanIcon';

interface OriginScreenProps {
  composition: CompositionType;
  onChangeComposition: (comp: CompositionType) => void;
  blendSplitA: number;
  onChangeBlendSplitA: (val: number) => void;
  countryAId: string;
  onChangeCountryA: (id: string) => void;
  varietyAId: string;
  onChangeVarietyA: (id: string) => void;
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
}

/** 4-Axis SVG Sensory Radar for the Origin Hero */
const SensoryRadar: React.FC<{
  sweetness: number;
  acidity: number;
  clarity: number;
  body: number;
  hasSelection: boolean;
}> = ({ sweetness, acidity, clarity, body, hasSelection }) => {
  const cx = 74;
  const cy = 68;
  const maxR = 44;

  const norm = (v: number) => Math.max(0.18, Math.min(1, v / 100)) * maxR;
  const topY = cy - norm(acidity);
  const rightX = cx + norm(sweetness);
  const botY = cy + norm(body);
  const leftX = cx - norm(clarity);

  const polygonPoints = `${cx},${topY} ${rightX},${cy} ${cx},${botY} ${leftX},${cy}`;

  return (
    <svg viewBox="0 0 148 136" className="w-36 h-32 sm:w-40 sm:h-36 shrink-0" aria-hidden="true">
      {/* Concentric diamond guide rings */}
      {[1, 0.66, 0.33].map((scale) => {
        const r = maxR * scale;
        return (
          <polygon
            key={scale}
            points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="1"
          />
        );
      })}
      {/* Axis hairlines */}
      <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="rgba(255,255,255,0.08)" />
      <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(255,255,255,0.08)" />

      {/* Live Sensory Polygon */}
      <polygon
        points={polygonPoints}
        fill={hasSelection ? 'rgba(232,111,58,0.28)' : 'rgba(255,255,255,0.05)'}
        stroke={hasSelection ? '#FF9466' : 'rgba(255,255,255,0.22)'}
        strokeWidth="1.8"
        strokeLinejoin="round"
        style={{ transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)' }}
      />

      {/* Vertex dots */}
      {hasSelection && (
        <>
          <circle cx={cx} cy={topY} r="2.8" fill="#FF9466" />
          <circle cx={rightX} cy={cy} r="2.8" fill="#FF9466" />
          <circle cx={cx} cy={botY} r="2.8" fill="#FF9466" />
          <circle cx={leftX} cy={cy} r="2.8" fill="#FF9466" />
        </>
      )}

      {/* Axis labels */}
      <text x={cx} y="14" textAnchor="middle" fill="#A1A1AA" fontSize="8" fontFamily="JetBrains Mono, monospace">
        ACID
      </text>
      <text x="142" y={cy + 3} textAnchor="end" fill="#A1A1AA" fontSize="8" fontFamily="JetBrains Mono, monospace">
        SWT
      </text>
      <text x={cx} y="128" textAnchor="middle" fill="#A1A1AA" fontSize="8" fontFamily="JetBrains Mono, monospace">
        BODY
      </text>
      <text x="6" y={cy + 3} textAnchor="start" fill="#A1A1AA" fontSize="8" fontFamily="JetBrains Mono, monospace">
        CLR
      </text>
    </svg>
  );
};

export const OriginScreen: React.FC<OriginScreenProps> = ({
  composition,
  onChangeComposition,
  blendSplitA,
  onChangeBlendSplitA,
  countryAId,
  onChangeCountryA,
  varietyAId,
  onChangeVarietyA,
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
}) => {
  const blendPct = `${((blendSplitA - 5) / 90) * 100}%`;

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
    const density = Math.round((baseA.density * wA + baseB.density * wB) * 100);
    const sweetness = clamp(
      baseA.bias.sweetness * wA +
        baseB.bias.sweetness * wB +
        (pA?.shift.sweetness ?? 0) * wA +
        (pB?.shift.sweetness ?? 0) * wB +
        (r?.shift.sweetness ?? 0) * 0.5,
    );
    const acidity = clamp(
      baseA.bias.acidity * wA +
        baseB.bias.acidity * wB +
        (pA?.shift.acidity ?? 0) * wA +
        (pB?.shift.acidity ?? 0) * wB +
        (r?.shift.acidity ?? 0) * 0.5,
    );
    const clarity = clamp(
      baseA.bias.clarity * wA +
        baseB.bias.clarity * wB +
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
  }, [selectedCountryA, selectedCountryB, processAId, processBId, roastId, composition, blendSplitA]);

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
    <div className="space-y-6 pb-20">
      {/* FULL-BLEED EDITORIAL ORIGIN HERO CARD */}
      <section className="relative lab-card rounded-3xl p-5 sm:p-7 overflow-hidden">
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
        <div className="relative z-10 flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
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
                  onClick={() => onChangeComposition(opt.id)}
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

        {/* Editorial Split-View: Country Display Title + Live Density/Sensory Radar */}
        <div className="relative z-10 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-3 min-w-0 flex-1">
            <div>
              <p className="text-[11px] font-mono tracking-wider text-[#FF9466] uppercase">
                {heroRegion}
              </p>
              <h2 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-50 leading-tight text-balance">
                {heroTitle}
              </h2>
            </div>

            {/* Live Density + Mini Bar Metrics */}
            <div className="grid grid-cols-3 gap-2.5 max-w-sm pt-1">
              <div className="scale-bezel border border-white/[0.08] rounded-xl px-3 py-2">
                <span className="block text-[9px] font-mono text-zinc-500">DENSITY</span>
                <span className="text-base font-mono font-bold text-[#FF9466]">
                  {heroMetrics.active ? heroMetrics.density : '—'}
                </span>
              </div>
              <div className="scale-bezel border border-white/[0.08] rounded-xl px-3 py-2">
                <span className="block text-[9px] font-mono text-zinc-500">ACIDITY</span>
                <span className="text-base font-mono font-bold text-zinc-100">
                  {heroMetrics.active ? `${heroMetrics.acidity}` : '—'}
                </span>
              </div>
              <div className="scale-bezel border border-white/[0.08] rounded-xl px-3 py-2">
                <span className="block text-[9px] font-mono text-zinc-500">CLARITY</span>
                <span className="text-base font-mono font-bold text-zinc-100">
                  {heroMetrics.active ? `${heroMetrics.clarity}` : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="self-center sm:self-auto">
            <SensoryRadar
              sweetness={heroMetrics.sweetness}
              acidity={heroMetrics.acidity}
              clarity={heroMetrics.clarity}
              body={heroMetrics.body}
              hasSelection={heroMetrics.active}
            />
          </div>
        </div>

        {/* Lowercase <country>: <characteristics> Tasting Note Banner */}
        {(selectedCountryA || (composition === 'blend' && selectedCountryB)) && (
          <div className="relative z-10 mt-5 pt-4 border-t border-white/[0.08] space-y-1.5 text-xs text-zinc-400 leading-relaxed">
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <AppDropdown
              id="country-a"
              ariaLabel="Origin Country"
              value={countryAId}
              placeholder="Select origin..."
              groups={countryGroups}
              onChange={onChangeCountryA}
            />

            <AppDropdown
              id="variety-a"
              ariaLabel="Variety or Cultivar"
              value={varietyAId}
              placeholder="Select variety..."
              options={varietyOptions}
              onChange={onChangeVarietyA}
            />

            <AppDropdown
              id="process-a"
              ariaLabel="Processing Method"
              value={processAId}
              placeholder="Select process..."
              options={processOptions}
              onChange={onChangeProcessA}
            />
          </div>

          {varietyAId === 'custom' && (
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AppDropdown
                id="country-b"
                ariaLabel="Origin Country B"
                value={countryBId}
                placeholder="Select origin..."
                groups={countryGroups}
                onChange={onChangeCountryB}
              />

              <AppDropdown
                id="variety-b"
                ariaLabel="Variety B"
                value={varietyBId}
                placeholder="Select variety..."
                options={varietyOptions}
                onChange={onChangeVarietyB}
              />

              <AppDropdown
                id="process-b"
                ariaLabel="Processing Method B"
                value={processBId}
                placeholder="Select process..."
                options={processOptions}
                onChange={onChangeProcessB}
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

      {/* 2x2 TACTILE GLASS TILES: ROAST & TARGET CUP PROFILE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Roast Development Glass Tiles */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold tracking-wide text-zinc-300 uppercase font-mono">
            Roast Development
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {ROAST_LEVELS.map((r, index) => {
              const selected = r.id === roastId;
              const isLastOdd = index === ROAST_LEVELS.length - 1;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onChangeRoast(r.id)}
                  className={`${
                    isLastOdd ? 'col-span-2' : ''
                  } rounded-2xl p-3.5 text-left flex items-center justify-between gap-3 active:scale-[0.98] transition-all ${
                    selected
                      ? 'bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466]'
                      : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CoffeeBeanIcon roastId={r.id} className="w-7 h-7 sm:w-8 sm:h-8" />
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-semibold truncate ${
                          selected ? 'text-[#FF9466]' : 'text-zinc-100'
                        }`}
                      >
                        {r.name}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          selected ? 'text-[#FF9466]/75' : 'text-zinc-500'
                        }`}
                      >
                        {r.subtitle}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2x2 Target Cup Profile Glass Tiles */}
        <div className="space-y-3">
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
                  onClick={() => onChangeTarget(t.id)}
                  className={`rounded-2xl p-4 text-left flex flex-col justify-between min-h-[104px] active:scale-[0.98] transition-all ${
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
                    className={`text-[11px] leading-relaxed mt-2 ${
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
      <div className="pt-2">
        <motion.button
          type="button"
          disabled={!isOriginComplete}
          whileTap={isOriginComplete ? { scale: 0.97 } : undefined}
          onClick={onContinue}
          className={`w-full py-4 px-5 rounded-2xl bg-[#E86F3A] text-[#070709] font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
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
  );
};
