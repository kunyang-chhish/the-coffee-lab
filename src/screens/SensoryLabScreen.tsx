import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Plus, Volume2, VolumeX } from 'lucide-react';
import { BUILTIN_BREW_METHODS } from '../data/brewMethods';
import type {
  BrewMath,
  BrewMethod,
  CalcMode,
  CompositeBean,
  CustomRecipe,
  ExtractionModel,
  PaperType,
  RoastLevel,
  SensoryTarget,
} from '../types/coffee';
import { AppDropdown, type AppDropdownGroup } from '../components/AppDropdown';
import { SCAControlChart } from '../components/SCAControlChart';
import { SensoryRadarChart } from '../components/SensoryRadarChart';
import { TerracottaStepper } from '../components/TerracottaStepper';
import { getC40ParticleZone } from '../utils/extractionPhysics';

interface SensoryLabScreenProps {
  compositeBean: CompositeBean;
  activeRoast: RoastLevel;
  activeTarget: SensoryTarget;
  activeMethod: BrewMethod;
  allMethods: BrewMethod[];
  brewMethodId: string;
  isRecipeSelected: boolean;
  savedRecipes: CustomRecipe[];
  onSelectMethod: (method: BrewMethod) => void;
  onOpenNewRecipeModal: () => void;
  onOpenEditRecipeModal: (recipe: CustomRecipe) => void;
  onDeleteSavedRecipe: (id: string, name: string) => void;
  onExportRecipesJson: () => void;
  onImportRecipesJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  calcMode: CalcMode;
  onChangeCalcMode: (mode: CalcMode) => void;
  doseInput: string;
  onChangeDoseInput: (val: string) => void;
  waterInput: string;
  onChangeWaterInput: (val: string) => void;
  yieldInput: string;
  onChangeYieldInput: (val: string) => void;
  brewMath: BrewMath;
  onApplyRatioChange: (ratio: number) => void;
  onStepDose: (delta: number) => void;
  onStepWater: (delta: number) => void;
  onStepYield: (delta: number) => void;
  model: ExtractionModel;
  clickOverride: number | null;
  onChangeClickOverride: (val: number | null) => void;
  tempOverride: number | null;
  onChangeTempOverride: (val: number | null) => void;
  agitationOverride: number | null;
  onChangeAgitationOverride: (val: number | null) => void;
  drawdownOverride: number | null;
  onChangeDrawdownOverride: (val: number | null) => void;
  flavorSteering: number;
  onChangeFlavorSteering: (val: number) => void;
  paperType: PaperType;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLaunchBrewTimer: () => void;
}

/** Semicircular SVG Precision Instrument Arc Gauge for the 2x2 Grid */
const InstrumentArcGauge: React.FC<{
  pct: number;
  valueText: string;
  unitText: string;
  subText?: string;
  highlight?: boolean;
}> = ({ pct, valueText, unitText, subText, highlight = false }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 42;
  const cx = 56;
  const cy = 54;
  // 220-degree sweep from 160deg to 380deg (open at bottom)
  const startAngle = 160;
  const sweep = 220;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const arcPoint = (deg: number) => ({
    x: cx + r * Math.cos(rad(deg)),
    y: cy + r * Math.sin(rad(deg)),
  });

  const start = arcPoint(startAngle);
  const end = arcPoint(startAngle + sweep);
  const trackD = `M ${start.x} ${start.y} A ${r} ${r} 0 1 1 ${end.x} ${end.y}`;
  const arcLength = (sweep / 360) * 2 * Math.PI * r;
  const dashOffset = arcLength * (1 - clamped / 100);

  return (
    <div className="relative w-full max-w-[132px] mx-auto aspect-[112/86] flex items-center justify-center">
      <svg viewBox="0 0 112 86" className="w-full h-full block" aria-hidden="true">
        {/* Tick marks around outer arc */}
        {Array.from({ length: 11 }).map((_, idx) => {
          const deg = startAngle + (idx / 10) * sweep;
          const inner = { x: cx + 47 * Math.cos(rad(deg)), y: cy + 47 * Math.sin(rad(deg)) };
          const outer = { x: cx + 50.5 * Math.cos(rad(deg)), y: cy + 50.5 * Math.sin(rad(deg)) };
          const lit = (idx / 10) * 100 <= clamped + 1;
          return (
            <line
              key={idx}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={lit ? '#FF9466' : 'rgba(255,255,255,0.14)'}
              strokeWidth={idx % 5 === 0 ? 1.6 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Recessed Track */}
        <path
          d={trackD}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        {/* Active Luminous Terracotta Arc */}
        <path
          d={trackD}
          fill="none"
          stroke={highlight ? '#FF9466' : '#E86F3A'}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.16s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>

      {/* Centered Numeric Readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-2 text-center pointer-events-none">
        <div className="flex items-baseline justify-center gap-0.5 leading-none">
          <span
            className={`text-xl sm:text-2xl font-mono font-bold tracking-tight ${
              highlight
                ? 'text-[#FF9466] drop-shadow-[0_0_12px_rgba(255,148,102,0.38)]'
                : 'text-zinc-100'
            }`}
          >
            {valueText}
          </span>
          {unitText && <span className="text-[10px] font-mono text-zinc-400">{unitText}</span>}
        </div>
        {subText && (
          <span className="text-[10px] font-mono text-zinc-500 mt-0.5 leading-none">
            {subText}
          </span>
        )}
      </div>
    </div>
  );
};

export const SensoryLabScreen: React.FC<SensoryLabScreenProps> = ({
  compositeBean,
  activeRoast,
  activeTarget,
  activeMethod,
  allMethods,
  brewMethodId,
  isRecipeSelected,
  savedRecipes,
  onSelectMethod,
  onOpenNewRecipeModal,
  onOpenEditRecipeModal,
  onDeleteSavedRecipe,
  onExportRecipesJson,
  onImportRecipesJson,
  calcMode,
  onChangeCalcMode,
  doseInput,
  onChangeDoseInput,
  waterInput,
  onChangeWaterInput,
  yieldInput,
  onChangeYieldInput,
  brewMath,
  onApplyRatioChange,
  onStepDose,
  onStepWater,
  onStepYield,
  model,
  clickOverride,
  onChangeClickOverride,
  tempOverride,
  onChangeTempOverride,
  agitationOverride,
  onChangeAgitationOverride,
  drawdownOverride,
  onChangeDrawdownOverride,
  flavorSteering,
  onChangeFlavorSteering,
  paperType,
  soundEnabled,
  onToggleSound,
  onLaunchBrewTimer,
}) => {
  const [heroView, setHeroView] = useState<'chart' | 'radar'>('chart');
  const [pourDrawerOpen, setPourDrawerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSolveChartParameters = useCallback(
    (solved: { ratio: number; temp: number; clicks: number }) => {
      onApplyRatioChange(solved.ratio);
      onChangeTempOverride(solved.temp);
      onChangeClickOverride(solved.clicks);
    },
    [onApplyRatioChange, onChangeTempOverride, onChangeClickOverride],
  );

  const recipeGroups = useMemo<AppDropdownGroup[]>(() => {
    const sortedStandard = [...BUILTIN_BREW_METHODS].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    );
    const groups: AppDropdownGroup[] = [
      {
        label: `Standard Recipes (${sortedStandard.length})`,
        options: sortedStandard.map((m) => ({
          value: m.id,
          label: m.name,
        })),
      },
    ];
    if (savedRecipes.length > 0) {
      const sortedSaved = [...savedRecipes].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
      groups.push({
        label: `Saved Recipes (${sortedSaved.length})`,
        options: sortedSaved.map((rec) => ({
          value: rec.id,
          label: rec.name,
        })),
      });
    }
    return groups;
  }, [savedRecipes]);

  const activeCustomRecipe = useMemo(
    () => savedRecipes.find((r) => r.id === brewMethodId) ?? null,
    [savedRecipes, brewMethodId],
  );

  const ratioPct = ((brewMath.ratio - 12.0) / 8.0) * 100;
  const clicksPct = ((model.activeClicks - 15) / 17) * 100;
  const particleZone = getC40ParticleZone(model.activeClicks);
  const tempPct = ((model.activeTemp - 82) / 18) * 100;
  const agitationPct = ((model.activeAgitation - 10) / 90) * 100;
  const drawdownPct = ((model.activeDrawdownSec - 105) / 205) * 100;
  const flavorPct = ((flavorSteering + 100) / 200) * 100;

  return (
    <div className="space-y-5 pb-24">
      {/* Compact Active Lot Strip + Chime Button */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-zinc-100 truncate">{compositeBean.title}</p>
          <p className="text-[11px] text-zinc-500 truncate">
            {activeRoast.name} · {activeTarget.name} · {paperType === 'tabbed' ? 'Tabbed' : 'Untabbed'} V60
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute brew chimes' : 'Enable brew chimes'}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium shrink-0 active:scale-[0.97] transition-all ${
            soundEnabled
              ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
              : 'bg-[#111216]/80 border-white/[0.06] hover:border-white/[0.14] text-zinc-500'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundEnabled ? 'Chime' : 'Muted'}</span>
        </button>
      </div>

      {/* 1. COMPACT ACAIA-STYLE HORIZONTAL DIGITAL SCALE BAR + RATIO */}
      <section className="lab-card rounded-2xl overflow-hidden">
        <div className="scale-bezel p-2 sm:p-2.5 grid grid-cols-3 gap-2">
          {/* DOSE (g) */}
          <div
            onClick={() => {
              if (calcMode !== 'dose') {
                onChangeDoseInput(String(brewMath.dose));
                onChangeCalcMode('dose');
              }
            }}
            className={`rounded-xl p-2.5 sm:p-3.5 cursor-pointer transition-all ${
              calcMode === 'dose'
                ? 'bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466]'
                : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
            }`}
          >
            <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-zinc-400 mb-1 flex items-center justify-between">
              <span className={calcMode === 'dose' ? 'text-[#FF9466] font-semibold' : ''}>
                DOSE (g)
              </span>
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="min-w-0 flex-1">
                {calcMode === 'dose' ? (
                  <input
                    type="number"
                    step="0.1"
                    min="5"
                    max="60"
                    aria-label="Coffee Dose in grams"
                    value={doseInput}
                    onChange={(e) => onChangeDoseInput(e.target.value)}
                    className="w-full bg-transparent text-lg sm:text-2xl font-mono font-bold text-[#FF9466] focus:outline-none"
                  />
                ) : (
                  <div className="text-lg sm:text-2xl font-mono font-bold text-zinc-100">
                    {brewMath.dose}
                  </div>
                )}
              </div>
              <TerracottaStepper
                label="Dose"
                onIncrement={() => onStepDose(0.1)}
                onDecrement={() => onStepDose(-0.1)}
              />
            </div>
          </div>

          {/* WATER (g) */}
          <div
            onClick={() => {
              if (calcMode !== 'water') {
                onChangeWaterInput(String(brewMath.totalWater));
                onChangeCalcMode('water');
              }
            }}
            className={`rounded-xl p-2.5 sm:p-3.5 cursor-pointer transition-all ${
              calcMode === 'water'
                ? 'bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466]'
                : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
            }`}
          >
            <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-zinc-400 mb-1 flex items-center justify-between">
              <span className={calcMode === 'water' ? 'text-[#FF9466] font-semibold' : ''}>
                WATER (g)
              </span>
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="min-w-0 flex-1">
                {calcMode === 'water' ? (
                  <input
                    type="number"
                    step="1"
                    min="50"
                    max="1200"
                    aria-label="Total Water in grams"
                    value={waterInput}
                    onChange={(e) => onChangeWaterInput(e.target.value)}
                    className="w-full bg-transparent text-lg sm:text-2xl font-mono font-bold text-[#FF9466] focus:outline-none"
                  />
                ) : (
                  <div className="text-lg sm:text-2xl font-mono font-bold text-zinc-100">
                    {brewMath.totalWater}
                  </div>
                )}
              </div>
              <TerracottaStepper
                label="Water"
                onIncrement={() => onStepWater(1)}
                onDecrement={() => onStepWater(-1)}
                onHoldIncrement={() => onStepWater(10)}
                onHoldDecrement={() => onStepWater(-10)}
              />
            </div>
          </div>

          {/* YIELD (ml) */}
          <div
            onClick={() => {
              if (calcMode !== 'yield') {
                onChangeYieldInput(String(brewMath.beverageYield));
                onChangeCalcMode('yield');
              }
            }}
            className={`rounded-xl p-2.5 sm:p-3.5 cursor-pointer transition-all ${
              calcMode === 'yield'
                ? 'bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466]'
                : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
            }`}
          >
            <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-zinc-400 mb-1 flex items-center justify-between">
              <span className={calcMode === 'yield' ? 'text-[#FF9466] font-semibold' : ''}>
                YIELD (ml)
              </span>
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="min-w-0 flex-1">
                {calcMode === 'yield' ? (
                  <input
                    type="number"
                    step="1"
                    min="30"
                    max="1000"
                    aria-label="Cup Yield in milliliters"
                    value={yieldInput}
                    onChange={(e) => onChangeYieldInput(e.target.value)}
                    className="w-full bg-transparent text-lg sm:text-2xl font-mono font-bold text-[#FF9466] focus:outline-none"
                  />
                ) : (
                  <div className="text-lg sm:text-2xl font-mono font-bold text-zinc-100">
                    {brewMath.beverageYield}
                  </div>
                )}
              </div>
              <TerracottaStepper
                label="Cup Yield"
                onIncrement={() => onStepYield(1)}
                onDecrement={() => onStepYield(-1)}
                onHoldIncrement={() => onStepYield(10)}
                onHoldDecrement={() => onStepYield(-10)}
              />
            </div>
          </div>
        </div>

        {/* Integrated Compact Brew Ratio Strip */}
        <div className="px-4 py-3 border-t border-white/[0.08] space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-mono text-zinc-400">
              RATIO <strong className="text-[#FF9466] ml-1">1:{brewMath.ratio.toFixed(1)}</strong>
              <span className="text-zinc-500 ml-2">({brewMath.gramsPerLitre} g/L)</span>
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
              {[15.0, 16.0, 16.7, 18.0].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onApplyRatioChange(r)}
                  className={`px-2 py-0.5 rounded-lg transition-all ${
                    Math.abs(brewMath.ratio - r) < 0.05
                      ? 'bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                      : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14] text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  :{r}
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min="12.0"
            max="20.0"
            step="0.1"
            aria-label="Brew Ratio"
            value={brewMath.ratio}
            style={{ '--range-pct': `${ratioPct}%` } as React.CSSProperties}
            onChange={(e) => onApplyRatioChange(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </section>

      {/* 2. SCA MAP & SENSORY RADAR STAGE */}
      <section className="lab-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Toggle — SCA Map First & Default */}
          <div className="inline-flex bg-[#070709] p-1 rounded-xl border border-white/[0.08] shadow-[inset_0_1px_3px_rgba(0,0,0,0.55)]">
            <button
              type="button"
              onClick={() => setHeroView('chart')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all active:scale-[0.98] border ${
                heroView === 'chart'
                  ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              SCA Map
            </button>
            <button
              type="button"
              onClick={() => setHeroView('radar')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all active:scale-[0.98] border ${
                heroView === 'radar'
                  ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Sensory Radar
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-[#FF9466] font-semibold">
              {model.estimatedTDS.toFixed(2)}% TDS
            </span>
            <span className="text-zinc-600">·</span>
            <span style={{ color: model.zoneColor }}>{model.estimatedEY.toFixed(1)}% EY</span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {heroView === 'chart' ? (
            <motion.div
              key="hero-sca"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3"
            >
              {/* Precision Optical Telemetry 9-Zone SCA Brewing Control Map */}
              <SCAControlChart
                estimatedEY={model.estimatedEY}
                estimatedTDS={model.estimatedTDS}
                zoneLabel={model.zoneLabel}
                zoneColor={model.zoneColor}
                brewRatio={brewMath.ratio}
                onSolveParameters={handleSolveChartParameters}
              />

              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="scale-bezel border border-white/[0.08] rounded-xl py-2 px-2">
                  <span className="text-[9px] text-zinc-500 block">YIELD</span>
                  <span className="text-xs sm:text-sm font-semibold text-zinc-100">
                    {model.estimatedEY.toFixed(1)}% EY
                  </span>
                </div>
                <div className="scale-bezel border border-white/[0.08] rounded-xl py-2 px-2">
                  <span className="text-[9px] text-zinc-500 block">STRENGTH</span>
                  <span className="text-xs sm:text-sm font-semibold text-[#FF9466]">
                    {model.estimatedTDS.toFixed(2)}% TDS
                  </span>
                </div>
                <div className="scale-bezel border border-white/[0.08] rounded-xl py-2 px-2">
                  <span className="text-[9px] text-zinc-500 block">STYLE</span>
                  <span className="text-xs sm:text-sm font-semibold text-zinc-100">
                    {model.strengthLabel}
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="hero-radar"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              {/* Interactive 4-Axis Sensory Radar Diamond Chart */}
              <SensoryRadarChart
                sensory={model.sensory}
                flavorSteering={flavorSteering}
                onChangeFlavorSteering={onChangeFlavorSteering}
              />

              {/* Synchronized Flavor Steering Slider Directly Below Radar */}
              <div className="bg-[#0A0B0E] border border-white/[0.06] rounded-2xl px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">Flavor Steering</span>
                  <span className="font-mono text-[#FF9466] font-semibold">
                    {flavorSteering === 0
                      ? 'Balanced'
                      : flavorSteering < 0
                      ? `${Math.abs(flavorSteering)}% Acidic`
                      : `${flavorSteering}% Sweet/Body`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  step="5"
                  aria-label="Flavor Steering: Acidic to Balanced to Sweet/Body"
                  value={flavorSteering}
                  style={{ '--range-pct': `${flavorPct}%` } as React.CSSProperties}
                  onChange={(e) => onChangeFlavorSteering(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500">
                  <span>Acidic</span>
                  <span>Balanced</span>
                  <span>Sweet/Body</span>
                </div>
              </div>

              {/* Live 5-Metric Sensory Readout Bars */}
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'Sweet', val: model.sensory.sweetness, color: 'bg-[#E86F3A]' },
                  { label: 'Acid', val: model.sensory.acidity, color: 'bg-emerald-400' },
                  { label: 'Clarity', val: model.sensory.clarity, color: 'bg-sky-400' },
                  { label: 'Body', val: model.sensory.body, color: 'bg-[#FF9466]' },
                  { label: 'Dryness', val: model.sensory.bitternessRisk, color: 'bg-rose-500' },
                ].map((s) => (
                  <div key={s.label} className="space-y-1">
                    <div className="flex items-baseline justify-between text-[10px]">
                      <span className="text-zinc-400 truncate">{s.label}</span>
                      <span className="font-mono text-zinc-200">{s.val}</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#070709] rounded-full overflow-hidden border border-white/[0.06]">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${s.color}`}
                        style={{ width: `${s.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 3. TIGHT 2x2 SQUARE INSTRUMENT GAUGE GRID */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* Gauge 1: Comandante C40 (Clicks) */}
        <div className="lab-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-zinc-300 truncate">C40 Clicks</span>
            {clickOverride !== null && (
              <button
                type="button"
                onClick={() => onChangeClickOverride(null)}
                className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-[#E86F3A]/15 border border-[#E86F3A]/45 text-[#FF9466]"
              >
                Auto
              </button>
            )}
          </div>

          <InstrumentArcGauge
            pct={clicksPct}
            valueText={String(model.activeClicks)}
            unitText="c"
            subText={`${model.approxMicrons} µm`}
            highlight
          />

          <div className="flex justify-center">
            <span
              className={`px-2 py-0.5 rounded-md border text-[9px] font-mono font-medium whitespace-nowrap ${particleZone.toneClass}`}
            >
              {particleZone.label}
            </span>
          </div>

          <input
            type="range"
            min="15"
            max="32"
            step="1"
            aria-label="Comandante C40 Clicks"
            value={model.activeClicks}
            style={{ '--range-pct': `${clicksPct}%` } as React.CSSProperties}
            onChange={(e) => onChangeClickOverride(Number(e.target.value))}
            className="w-full"
          />

          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => onChangeClickOverride(Math.max(15, model.activeClicks - 1))}
              className="py-1 rounded-lg bg-[#090A0D] border border-white/[0.08] text-zinc-300 hover:border-[#E86F3A]/45 active:scale-[0.96] transition-all"
            >
              Finer
            </button>
            <button
              type="button"
              onClick={() => onChangeClickOverride(Math.min(32, model.activeClicks + 1))}
              className="py-1 rounded-lg bg-[#090A0D] border border-white/[0.08] text-zinc-300 hover:border-[#E86F3A]/45 active:scale-[0.96] transition-all"
            >
              Coarser
            </button>
          </div>
        </div>

        {/* Gauge 2: Kettle Temp (°C) */}
        <div className="lab-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-zinc-300 truncate">Kettle Temp</span>
            {tempOverride !== null && (
              <button
                type="button"
                onClick={() => onChangeTempOverride(null)}
                className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-[#E86F3A]/15 border border-[#E86F3A]/45 text-[#FF9466]"
              >
                Auto
              </button>
            )}
          </div>

          <InstrumentArcGauge
            pct={tempPct}
            valueText={String(model.activeTemp)}
            unitText="°C"
            subText="82–100°C"
          />

          <input
            type="range"
            min="82"
            max="100"
            step="1"
            aria-label="Kettle Temperature"
            value={model.activeTemp}
            style={{ '--range-pct': `${tempPct}%` } as React.CSSProperties}
            onChange={(e) => onChangeTempOverride(Number(e.target.value))}
            className="w-full"
          />

          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => onChangeTempOverride(Math.max(82, model.activeTemp - 1))}
              className="py-1 rounded-lg bg-[#090A0D] border border-white/[0.08] text-zinc-300 hover:border-[#E86F3A]/45 active:scale-[0.96] transition-all"
            >
              -1°C
            </button>
            <button
              type="button"
              onClick={() => onChangeTempOverride(Math.min(100, model.activeTemp + 1))}
              className="py-1 rounded-lg bg-[#090A0D] border border-white/[0.08] text-zinc-300 hover:border-[#E86F3A]/45 active:scale-[0.96] transition-all"
            >
              +1°C
            </button>
          </div>
        </div>

        {/* Gauge 3: Agitation (%) */}
        <div className="lab-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-zinc-300 truncate">Agitation</span>
            {agitationOverride !== null && (
              <button
                type="button"
                onClick={() => onChangeAgitationOverride(null)}
                className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-[#E86F3A]/15 border border-[#E86F3A]/45 text-[#FF9466]"
              >
                Auto
              </button>
            )}
          </div>

          <InstrumentArcGauge
            pct={agitationPct}
            valueText={String(model.activeAgitation)}
            unitText="%"
            subText={
              model.activeAgitation < 35
                ? 'Gentle'
                : model.activeAgitation <= 70
                ? 'Swirl'
                : 'Vortex'
            }
          />

          <input
            type="range"
            min="10"
            max="100"
            step="2"
            aria-label="Agitation Percentage"
            value={model.activeAgitation}
            style={{ '--range-pct': `${agitationPct}%` } as React.CSSProperties}
            onChange={(e) => onChangeAgitationOverride(Number(e.target.value))}
            className="w-full"
          />

          <div className="flex justify-between text-[9px] font-mono text-zinc-500 pt-0.5">
            <span>Osmotic</span>
            <span>Swirl</span>
            <span>Vortex</span>
          </div>
        </div>

        {/* Gauge 4: Drawdown */}
        <div className="lab-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-zinc-300 truncate">Drawdown</span>
            {drawdownOverride !== null && (
              <button
                type="button"
                onClick={() => onChangeDrawdownOverride(null)}
                className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-[#E86F3A]/15 border border-[#E86F3A]/45 text-[#FF9466]"
              >
                Auto
              </button>
            )}
          </div>

          <InstrumentArcGauge
            pct={drawdownPct}
            valueText={model.formattedDrawdown}
            unitText=""
            subText={paperType === 'tabbed' ? 'Tabbed' : 'Untabbed'}
          />

          <input
            type="range"
            min="105"
            max="310"
            step="5"
            aria-label="Target Drawdown Time"
            value={model.activeDrawdownSec}
            style={{ '--range-pct': `${drawdownPct}%` } as React.CSSProperties}
            onChange={(e) => onChangeDrawdownOverride(Number(e.target.value))}
            className="w-full"
          />

          <div className="flex justify-between text-[9px] font-mono text-zinc-500 pt-0.5">
            <span>1:45</span>
            <span>2:50</span>
            <span>5:10</span>
          </div>
        </div>
      </section>

      {/* 4. BREW RECIPES CUSTOM DROPDOWN + COLLAPSIBLE POUR DRAWER */}
      <section className="lab-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-zinc-300 uppercase font-mono">
            Brew Recipes
          </h3>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExportRecipesJson}
              disabled={savedRecipes.length === 0}
              className="px-2.5 py-1.5 rounded-xl bg-[#090A0D] border border-white/[0.08] text-[11px] font-medium text-zinc-400 hover:text-zinc-100 disabled:opacity-35 active:scale-[0.97] transition-all"
            >
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-xl bg-[#090A0D] border border-white/[0.08] text-[11px] font-medium text-zinc-400 hover:text-zinc-100 active:scale-[0.97] transition-all"
            >
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={onImportRecipesJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={onOpenNewRecipeModal}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#E86F3A]/15 border border-[#E86F3A]/40 text-[#FF9466] hover:bg-[#E86F3A]/25 active:scale-[0.97] transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* Unified Grouped Recipes Dropdown (Standard + Saved) */}
        <div className="space-y-2.5">
          <AppDropdown
            id="brew-recipe-select"
            ariaLabel="Brew Recipe"
            value={brewMethodId}
            placeholder="Select recipe..."
            groups={recipeGroups}
            onChange={(nextId) => {
              const found = allMethods.find((m) => m.id === nextId);
              if (found) onSelectMethod(found);
            }}
          />

          {isRecipeSelected && (
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs text-zinc-400 leading-relaxed flex-1">
                {activeMethod.summary}
              </p>
              {activeCustomRecipe && (
                <div className="flex items-center gap-1.5 shrink-0 text-xs">
                  <button
                    type="button"
                    onClick={() => onOpenEditRecipeModal(activeCustomRecipe)}
                    className="px-2.5 py-1 rounded-lg bg-[#090A0D] border border-white/[0.08] text-zinc-300 hover:text-zinc-100 hover:border-white/[0.16] transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${activeCustomRecipe.name}`}
                    onClick={() =>
                      onDeleteSavedRecipe(activeCustomRecipe.id, activeCustomRecipe.name)
                    }
                    className="px-2 py-1 rounded-lg bg-[#090A0D] border border-white/[0.08] text-zinc-500 hover:text-rose-400 hover:border-rose-500/35 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Pour-by-Pour Preview Drawer (hidden until a recipe is selected) */}
        <div className="pt-3 border-t border-white/[0.08]">
          {!isRecipeSelected ? (
            <p className="text-xs text-zinc-500 text-center py-3">
              Select a brew recipe above to generate your pour schedule
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setPourDrawerOpen((prev) => !prev)}
                className="w-full flex items-center justify-between gap-3 py-1 text-left group"
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-zinc-100 block truncate">
                    Pour Schedule ({model.pours.length} steps)
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {brewMath.dose}g → {brewMath.totalWater}g · {model.activeClicks}c ·{' '}
                    {model.activeTemp}°C · ~{model.formattedDrawdown}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-zinc-400 group-hover:text-[#FF9466] transition-transform duration-200 shrink-0 ${
                    pourDrawerOpen ? 'rotate-180 text-[#FF9466]' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {pourDrawerOpen && (
                  <motion.div
                    key="pour-schedule-body"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/[0.08] text-[10px] font-mono text-zinc-500">
                            <th className="py-2 pr-3 font-medium">Time</th>
                            <th className="py-2 pr-3 font-medium">Phase</th>
                            <th className="py-2 pr-3 font-medium">Add</th>
                            <th className="py-2 pr-3 font-medium">Total</th>
                            <th className="py-2 font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05] text-xs">
                          {model.pours.map((p, idx) => (
                            <tr key={idx}>
                              <td className="py-2 pr-3 font-mono text-[#FF9466] whitespace-nowrap">
                                {p.time}
                              </td>
                              <td className="py-2 pr-3 font-medium text-zinc-200 whitespace-nowrap">
                                {p.label}
                              </td>
                              <td className="py-2 pr-3 font-mono text-zinc-400 whitespace-nowrap">
                                {p.add > 0 ? `+${p.add}g` : '—'}
                              </td>
                              <td className="py-2 pr-3 font-mono font-semibold text-zinc-100 whitespace-nowrap">
                                {p.cum}g
                              </td>
                              <td className="py-2 text-zinc-400">{p.action}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>

        {/* Full-Width Vibrant Terracotta Launch CTA (dimmed & disabled until recipe selected) */}
        <button
          type="button"
          disabled={!isRecipeSelected}
          onClick={onLaunchBrewTimer}
          className={`w-full py-4 px-5 rounded-2xl bg-[#E86F3A] text-[#070709] font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
            isRecipeSelected
              ? 'hover:bg-[#F47E4A] active:bg-[#C25222] active:scale-[0.98] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_28px_rgba(232,111,58,0.34)]'
              : 'opacity-40 cursor-not-allowed'
          }`}
        >
          <span>Let&apos;s brew!</span>
          <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  );
};
