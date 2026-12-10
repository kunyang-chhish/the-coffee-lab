import type {
  AtlasCountry,
  BrewMath,
  BrewMethod,
  CalcMode,
  ChartSolveContext,
  CoffeeVariety,
  CompositeBean,
  CompositionType,
  ExtractionModel,
  LabNote,
  PaperType,
  PourStep,
  ProcessingMethod,
  RoastLevel,
  SensoryTarget,
  TimedPourStep,
} from '../types/coffee';
import { CUSTOM_VARIETY_ID, MIXED_VARIETALS_ID, VARIETIES } from '../data/coffeeAtlas';

export const RETENTION_FACTOR = 2.0;

const RATIO_EY_COEFF = 0.78;
const CLICK_EY_COEFF = 0.52;
const TEMP_EY_COEFF = 0.28;
const AGIT_EY_COEFF = 0.032;
const DRAWDOWN_EY_COEFF = 0.015;

export function parseTimestampToSec(ts: string): number {
  if (!ts || typeof ts !== 'string') return 0;
  const parts = ts.trim().split(':');
  if (parts.length !== 2) return 0;
  const mins = parseInt(parts[0], 10) || 0;
  const secs = parseInt(parts[1], 10) || 0;
  return mins * 60 + secs;
}

export function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export interface ResolvedVarietalProfile {
  densityMod: number;
  sweetnessMod: number;
  acidityMod: number;
  clarityMod: number;
  clickOffset: number;
  tempOffset: number;
  displayLabel: string;
}

const NEUTRAL_VARIETAL_PROFILE: ResolvedVarietalProfile = {
  densityMod: 0,
  sweetnessMod: 0,
  acidityMod: 0,
  clarityMod: 0,
  clickOffset: 0,
  tempOffset: 0,
  displayLabel: '',
};

/**
 * Resolves 1, 2, or 3 selected varietals (or special options) into a unified extraction profile:
 * - 1 varietal: exact density, acidity, clarity, sweetness, C40 click, and temp offsets.
 * - 2-3 varietals: arithmetic mean of all offsets across chosen cultivars.
 * - Mixed Varietals / Field Blend: 0 extreme varietal offset (inherits Single Origin country baseline).
 * - Custom / Other Cultivar: neutral baseline with custom cultivar display name.
 */
export function resolveVarietiesProfile(
  varietyIds: string[],
  customVarietyName = '',
): ResolvedVarietalProfile {
  const uniqueIds = Array.from(new Set(varietyIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return NEUTRAL_VARIETAL_PROFILE;
  }

  if (uniqueIds.includes(MIXED_VARIETALS_ID)) {
    const mixed = VARIETIES.find((v) => v.id === MIXED_VARIETALS_ID);
    return {
      densityMod: 0,
      sweetnessMod: 0,
      acidityMod: 0,
      clarityMod: 0,
      clickOffset: 0,
      tempOffset: 0,
      displayLabel: mixed?.name ?? 'Mixed Varietals / Field Blend',
    };
  }

  if (uniqueIds.includes(CUSTOM_VARIETY_ID)) {
    const custom = VARIETIES.find((v) => v.id === CUSTOM_VARIETY_ID);
    return {
      densityMod: 0,
      sweetnessMod: 0,
      acidityMod: 0,
      clarityMod: 0,
      clickOffset: 0,
      tempOffset: 0,
      displayLabel: customVarietyName.trim() || custom?.name || 'Custom / Other Cultivar',
    };
  }

  const matched = uniqueIds
    .map((id) => VARIETIES.find((v) => v.id === id))
    .filter((v): v is CoffeeVariety => Boolean(v));

  if (matched.length === 0) {
    return NEUTRAL_VARIETAL_PROFILE;
  }

  const count = matched.length;
  const totals = matched.reduce(
    (acc, v) => ({
      densityMod: acc.densityMod + v.densityMod,
      sweetnessMod: acc.sweetnessMod + v.sweetnessMod,
      acidityMod: acc.acidityMod + v.acidityMod,
      clarityMod: acc.clarityMod + v.clarityMod,
      clickOffset: acc.clickOffset + v.clickOffset,
      tempOffset: acc.tempOffset + v.tempOffset,
    }),
    {
      densityMod: 0,
      sweetnessMod: 0,
      acidityMod: 0,
      clarityMod: 0,
      clickOffset: 0,
      tempOffset: 0,
    },
  );

  return {
    densityMod: totals.densityMod / count,
    sweetnessMod: totals.sweetnessMod / count,
    acidityMod: totals.acidityMod / count,
    clarityMod: totals.clarityMod / count,
    clickOffset: totals.clickOffset / count,
    tempOffset: totals.tempOffset / count,
    displayLabel: matched.map((v) => v.name).join(' · '),
  };
}

export function computeCompositeBean(params: {
  composition: CompositionType;
  blendSplitA: number;
  countryA: AtlasCountry;
  countryB: AtlasCountry;
  varietyAIds: string[];
  varietyBId: string;
  customVarietyA: string;
  customVarietyB: string;
  processA: ProcessingMethod;
  processB: ProcessingMethod;
}): CompositeBean {
  const {
    composition,
    blendSplitA,
    countryA,
    countryB,
    varietyAIds,
    varietyBId,
    customVarietyA,
    customVarietyB,
    processA,
    processB,
  } = params;

  const wA = composition === 'single' ? 1 : blendSplitA / 100;
  const wB = 1 - wA;

  const effectiveAIds =
    composition === 'single'
      ? varietyAIds
      : varietyAIds.length > 0
      ? [varietyAIds[0]]
      : [];
  const profileA = resolveVarietiesProfile(effectiveAIds, customVarietyA);
  const profileB = resolveVarietiesProfile(varietyBId ? [varietyBId] : [], customVarietyB);

  const density =
    (countryA.density + profileA.densityMod) * wA +
    (countryB.density + profileB.densityMod) * wB;
  const clickOffset =
    (processA.clickOffset + profileA.clickOffset) * wA +
    (processB.clickOffset + profileB.clickOffset) * wB;
  const tempOffset =
    (processA.tempOffset + profileA.tempOffset) * wA +
    (processB.tempOffset + profileB.tempOffset) * wB;

  const baseSweetness =
    (countryA.bias.sweetness + profileA.sweetnessMod + processA.shift.sweetness) * wA +
    (countryB.bias.sweetness + profileB.sweetnessMod + processB.shift.sweetness) * wB;
  const baseAcidity =
    (countryA.bias.acidity + profileA.acidityMod + processA.shift.acidity) * wA +
    (countryB.bias.acidity + profileB.acidityMod + processB.shift.acidity) * wB;
  const baseClarity =
    (countryA.bias.clarity + profileA.clarityMod + processA.shift.clarity) * wA +
    (countryB.bias.clarity + profileB.clarityMod + processB.shift.clarity) * wB;
  const baseBody =
    (countryA.bias.body + processA.shift.body) * wA +
    (countryB.bias.body + processB.shift.body) * wB;

  const resolvedVarietyA = profileA.displayLabel || VARIETIES[0].name;
  const resolvedVarietyB = profileB.displayLabel || VARIETIES[0].name;

  const labelA = `${countryA.name} · ${resolvedVarietyA} · ${processA.name}`;
  const title =
    composition === 'single'
      ? labelA
      : `${blendSplitA}% ${countryA.name} (${resolvedVarietyA}) / ${100 - blendSplitA}% ${countryB.name} (${resolvedVarietyB})`;

  return {
    title,
    density: Math.max(0.4, Math.min(1.0, density)),
    clickOffset,
    tempOffset,
    bias: {
      sweetness: baseSweetness,
      acidity: baseAcidity,
      clarity: baseClarity,
      body: baseBody,
    },
  };
}

export function computeBrewMath(params: {
  calcMode: CalcMode;
  doseInput: string;
  waterInput: string;
  yieldInput: string;
  ratio: number;
}): BrewMath {
  const { calcMode, doseInput, waterInput, yieldInput, ratio } = params;
  const safeRatio = Math.max(12.0, Math.min(20.0, Number(ratio) || 16.0));
  let dose = 18;
  let totalWater = 288;
  let beverageYield = 252;

  if (calcMode === 'dose') {
    const parsed = parseFloat(doseInput);
    dose = Number.isFinite(parsed) && parsed > 0 ? Math.max(5, Math.min(60, parsed)) : 18;
    totalWater = dose * safeRatio;
    beverageYield = Math.max(0, totalWater - dose * RETENTION_FACTOR);
  } else if (calcMode === 'yield') {
    const parsed = parseFloat(yieldInput);
    beverageYield =
      Number.isFinite(parsed) && parsed > 0 ? Math.max(30, Math.min(1000, parsed)) : 250;
    const effectiveMultiplier = Math.max(9.5, safeRatio - RETENTION_FACTOR);
    dose = beverageYield / effectiveMultiplier;
    totalWater = dose * safeRatio;
  } else if (calcMode === 'water') {
    const parsed = parseFloat(waterInput);
    totalWater =
      Number.isFinite(parsed) && parsed > 0 ? Math.max(50, Math.min(1200, parsed)) : 288;
    dose = totalWater / safeRatio;
    beverageYield = Math.max(0, totalWater - dose * RETENTION_FACTOR);
  }

  return {
    dose: Number(dose.toFixed(1)),
    totalWater: Math.round(totalWater),
    beverageYield: Math.round(beverageYield),
    retainedWater: Math.round(dose * RETENTION_FACTOR),
    gramsPerLitre: Number((1000 / safeRatio).toFixed(1)),
    ratio: safeRatio,
  };
}

export function computeExtractionModel(params: {
  compositeBean: CompositeBean;
  activeRoast: RoastLevel;
  activeTarget: SensoryTarget;
  activeMethod: BrewMethod;
  brewMath: BrewMath;
  clickOverride: number | null;
  tempOverride: number | null;
  agitationOverride: number | null;
  drawdownOverride: number | null;
  flavorSteering: number;
  customNotes: LabNote[];
  paperType: PaperType;
}): ExtractionModel {
  const {
    compositeBean,
    activeRoast,
    activeTarget,
    activeMethod,
    brewMath,
    clickOverride,
    tempOverride,
    agitationOverride,
    drawdownOverride,
    flavorSteering,
    customNotes,
    paperType,
  } = params;

  const pdfClickBias = customNotes.reduce((acc, n) => acc + (Number(n.clickBias) || 0), 0);
  const pdfTempBias = customNotes.reduce((acc, n) => acc + (Number(n.tempBias) || 0), 0);
  const paperClickBias = paperType === 'tabbed' ? 1 : 0;

  const densityAdj = compositeBean.density >= 0.88 ? -1 : compositeBean.density <= 0.64 ? 1 : 0;
  const bedDepthAdj =
    brewMath.dose < 16 ? -1 : brewMath.dose >= 30 ? 2 : brewMath.dose >= 25 ? 1 : 0;
  const flavorClickAdj = flavorSteering <= -60 ? 1 : flavorSteering >= 60 ? -1 : 0;
  const ratioClickAdj = brewMath.ratio <= 14.0 ? -1 : brewMath.ratio >= 18.5 ? 1 : 0;

  // Core Comandante C40 MK4 baseline anchor: 21 clicks (630 µm) for 18 g Light-Medium Washed Untabbed V60
  const baseRawRecClicks = activeMethod.isCustom
    ? activeMethod.fixedClicks ?? 21
    : 21 +
      densityAdj +
      compositeBean.clickOffset +
      activeRoast.clickOffset +
      activeTarget.clickOffset +
      activeMethod.clickOffset +
      bedDepthAdj +
      flavorClickAdj +
      paperClickBias +
      pdfClickBias;
  const rawRecClicks = activeMethod.isCustom ? baseRawRecClicks : baseRawRecClicks + ratioClickAdj;

  // Hard guardrail: non-4:6 built-in V60 auto-recommendations stay within 17-26 clicks (510-780 µm)
  const isCoarse46OrCustom = Boolean(activeMethod.isCustom || activeMethod.id === 'kasuya_46');
  const recommendedClicks = isCoarse46OrCustom
    ? Math.max(15, Math.min(35, Math.round(rawRecClicks)))
    : Math.max(17, Math.min(26, Math.round(rawRecClicks)));
  const activeClicks =
    clickOverride !== null
      ? Math.max(15, Math.min(35, Math.round(clickOverride * 2) / 2))
      : recommendedClicks;
  const approxMicrons = Math.round(activeClicks * 30);

  const flavorTempAdj = flavorSteering <= -50 ? 1 : flavorSteering >= 50 ? -1 : 0;
  const recommendedTemp = activeMethod.isCustom
    ? activeMethod.fixedTemp ?? 94
    : Math.max(
        82,
        Math.min(
          100,
          Math.round(
            activeRoast.baseTemp +
              compositeBean.tempOffset +
              activeTarget.tempOffset +
              activeMethod.tempOffset +
              flavorTempAdj +
              pdfTempBias,
          ),
        ),
      );
  const activeTemp = tempOverride !== null ? tempOverride : recommendedTemp;

  const recommendedAgitation = activeMethod.defaultAgitation;
  const activeAgitation = agitationOverride !== null ? agitationOverride : recommendedAgitation;

  const methodBaselineClicks = activeMethod.isCustom
    ? activeMethod.fixedClicks ?? 21
    : 21 + activeMethod.clickOffset;
  const clickTimeDelta = (methodBaselineClicks - activeClicks) * 6.5;
  const doseTimeDelta = (brewMath.dose - 18) * 3.0;
  const agitationTimeDelta = (activeAgitation - 55) * 0.25;
  const paperTimeDelta = paperType === 'tabbed' ? 15 : 0;
  const recommendedDrawdownSec = Math.max(
    105,
    Math.min(
      310,
      Math.round(
        activeMethod.baseDrawdownSec +
          clickTimeDelta +
          doseTimeDelta +
          agitationTimeDelta +
          paperTimeDelta,
      ),
    ),
  );
  const activeDrawdownSec =
    drawdownOverride !== null ? drawdownOverride : recommendedDrawdownSec;

  const defaultTargetRatio = Number(
    (activeTarget.targetEY / activeTarget.targetTDS + RETENTION_FACTOR).toFixed(1),
  );
  const ratioEyDelta = (brewMath.ratio - defaultTargetRatio) * RATIO_EY_COEFF;
  const clickEyDelta = (recommendedClicks - activeClicks) * CLICK_EY_COEFF;
  const tempEyDelta = (activeTemp - recommendedTemp) * TEMP_EY_COEFF;
  const agitationEyDelta = (activeAgitation - recommendedAgitation) * AGIT_EY_COEFF;
  const drawdownEyDelta = (activeDrawdownSec - recommendedDrawdownSec) * DRAWDOWN_EY_COEFF;

  const estimatedEY = Math.max(
    14.0,
    Math.min(
      26.0,
      Number(
        (
          activeTarget.targetEY +
          ratioEyDelta +
          clickEyDelta +
          tempEyDelta +
          agitationEyDelta +
          drawdownEyDelta
        ).toFixed(1),
      ),
    ),
  );

  // Exact mass-balance TDS aligned with SCA Control Chart iso-lines: TDS = EY / (Ratio - RETENTION_FACTOR)
  const effectiveRatio = Math.max(1.0, brewMath.ratio - RETENTION_FACTOR);
  const rawTds = estimatedEY / effectiveRatio;
  const estimatedTDS = Math.max(1.0, Math.min(1.8, Number(rawTds.toFixed(2))));

  let strengthLabel = 'Balanced';
  if (estimatedTDS < 1.15) strengthLabel = 'Tea-Like';
  else if (estimatedTDS > 1.45) strengthLabel = 'Syrupy';

  const cupFillPercent = Math.max(
    24,
    Math.min(88, Math.round(88 - ((brewMath.ratio - 12.0) / 8.0) * 60)),
  );

  const clamp = (v: number) => Math.max(15, Math.min(99, Math.round(v)));
  const ratioSweetShift = (16.2 - brewMath.ratio) * 4.5;
  const ratioAcidShift = (brewMath.ratio - 16.0) * 4.0;
  const steeringSweetShift = (flavorSteering / 100) * 14;
  const steeringAcidShift = (-flavorSteering / 100) * 14;
  const overExtractPenalty = Math.max(0, (estimatedEY - 21.6) * 11);

  const sensory = {
    sweetness: clamp(
      compositeBean.bias.sweetness +
        activeRoast.shift.sweetness +
        activeTarget.shift.sweetness +
        ratioSweetShift +
        steeringSweetShift -
        overExtractPenalty * 0.4,
    ),
    acidity: clamp(
      compositeBean.bias.acidity +
        activeRoast.shift.acidity +
        activeTarget.shift.acidity +
        ratioAcidShift +
        steeringAcidShift,
    ),
    clarity: clamp(
      compositeBean.bias.clarity +
        activeRoast.shift.clarity +
        activeTarget.shift.clarity +
        ratioAcidShift * 0.7 -
        (activeAgitation - 50) * 0.18 -
        overExtractPenalty * 0.6,
    ),
    body: clamp(
      compositeBean.bias.body +
        activeRoast.shift.body +
        activeTarget.shift.body +
        ratioSweetShift * 1.15 +
        steeringSweetShift * 0.7,
    ),
    bitternessRisk: clamp(
      14 +
        overExtractPenalty +
        Math.max(0, (activeAgitation - 75) * 0.4) +
        (activeRoast.id === 'dark' && activeTemp > 88 ? (activeTemp - 88) * 4 : 0),
    ),
  };

  const { zoneLabel, zoneColor } = classifySCAZone(estimatedEY, estimatedTDS);

  const pours = activeMethod.buildPours(
    brewMath.totalWater,
    brewMath.dose,
    flavorSteering,
    brewMath.ratio,
  );

  return {
    recommendedClicks,
    activeClicks,
    approxMicrons,
    recommendedTemp,
    activeTemp,
    recommendedAgitation,
    activeAgitation,
    recommendedDrawdownSec,
    activeDrawdownSec,
    formattedDrawdown: formatSeconds(activeDrawdownSec),
    estimatedEY,
    estimatedTDS,
    strengthLabel,
    cupFillPercent,
    sensory,
    zoneLabel,
    zoneColor,
    pours,
    hasOverrides:
      clickOverride !== null ||
      tempOverride !== null ||
      agitationOverride !== null ||
      drawdownOverride !== null,
    solveContext: {
      targetBaseEY: activeTarget.targetEY,
      defaultTargetRatio,
      baseRawRecClicks,
      isCoarse46OrCustom,
      recommendedTemp,
      recommendedAgitation,
    },
  };
}

export function getC40ParticleZone(clicks: number): {
  label: string;
  toneClass: string;
} {
  if (clicks <= 17) {
    return {
      label: 'Fine · Fast V60',
      toneClass: 'text-sky-300 bg-sky-500/12 border-sky-500/35',
    };
  }
  if (clicks <= 20) {
    return {
      label: 'Med-Fine · V60',
      toneClass: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/35',
    };
  }
  if (clicks <= 24) {
    return {
      label: 'Medium · V60',
      toneClass: 'text-[#FF9466] bg-[#E86F3A]/15 border-[#E86F3A]/45',
    };
  }
  if (clicks <= 26) {
    return {
      label: 'Med-Coarse · V60',
      toneClass: 'text-amber-300 bg-amber-500/12 border-amber-500/35',
    };
  }
  if (clicks <= 30) {
    return {
      label: 'Coarse · 4:6 / Chemex',
      toneClass: 'text-orange-300 bg-orange-500/12 border-orange-500/35',
    };
  }
  return {
    label: 'Extra Coarse · Cupping',
    toneClass: 'text-rose-300 bg-rose-500/12 border-rose-500/35',
  };
}

export function classifySCAZone(
  ey: number,
  tds: number,
): { zoneLabel: string; zoneColor: string } {
  if (ey < 18.0 && tds < 1.15) {
    return { zoneLabel: 'Weak & Under-Extracted', zoneColor: '#38BDF8' };
  }
  if (ey < 18.0 && tds > 1.45) {
    return { zoneLabel: 'Strong & Under-Extracted', zoneColor: '#60A5FA' };
  }
  if (ey < 18.0) {
    return { zoneLabel: 'Under-Extracted · Sour', zoneColor: '#38BDF8' };
  }
  if (ey > 22.0 && tds > 1.45) {
    return { zoneLabel: 'Strong & Over-Extracted', zoneColor: '#F43F5E' };
  }
  if (ey > 22.0 && tds < 1.15) {
    return { zoneLabel: 'Weak & Over-Extracted', zoneColor: '#FB7185' };
  }
  if (ey > 22.0) {
    return { zoneLabel: 'Over-Extracted · Dry', zoneColor: '#F43F5E' };
  }
  if (tds > 1.45) {
    return { zoneLabel: 'Ideal · Strong / Syrupy', zoneColor: '#FF9466' };
  }
  if (tds < 1.15) {
    return { zoneLabel: 'Ideal · Tea-Like / Clean', zoneColor: '#A78BFA' };
  }
  return { zoneLabel: 'SCA Ideal Sweet Spot', zoneColor: '#10B981' };
}

export function solveParametersFromChart(
  targetEY: number,
  targetTDS: number,
  ctx?: ChartSolveContext,
): {
  ratio: number;
  temp: number;
  clicks: number;
  agitation: number;
} {
  const clampedEY = Math.max(14.0, Math.min(26.0, targetEY));
  const clampedTDS = Math.max(1.0, Math.min(1.8, targetTDS));

  // 1. Exact mass-balance brew ratio: Ratio = EY / TDS + RETENTION_FACTOR (2.0)
  const solvedRatioRaw = clampedEY / Math.max(1.0, clampedTDS) + RETENTION_FACTOR;
  const ratio = Math.max(12.0, Math.min(20.0, Number(solvedRatioRaw.toFixed(1))));

  // Baseline forward-model context (falls back to standard 21c / 94°C / 60% if omitted)
  const targetBaseEY = ctx?.targetBaseEY ?? 20.0;
  const defaultTargetRatio = ctx?.defaultTargetRatio ?? 16.5;
  const baseRawRecClicks = ctx?.baseRawRecClicks ?? 21;
  const isCoarse46OrCustom = ctx?.isCoarse46OrCustom ?? false;
  const recTemp = ctx?.recommendedTemp ?? 94;
  const recAgitation = ctx?.recommendedAgitation ?? 60;

  // Match the exact recommendedClicks that computeExtractionModel will evaluate at this solved ratio
  const ratioClickAdj = ratio <= 14.0 ? -1 : ratio >= 18.5 ? 1 : 0;
  const rawRec = isCoarse46OrCustom ? baseRawRecClicks : baseRawRecClicks + ratioClickAdj;
  const recClicks = isCoarse46OrCustom
    ? Math.max(15, Math.min(35, Math.round(rawRec)))
    : Math.max(17, Math.min(26, Math.round(rawRec)));

  // 2. Compute exact extraction energy needed beyond ratio shift to reproduce clampedEY with zero snap-back
  const ratioEyDelta = (ratio - defaultTargetRatio) * RATIO_EY_COEFF;
  const neededEnergy = clampedEY - targetBaseEY - ratioEyDelta;

  // Distribute energy smoothly across C40 clicks (56%), kettle temp (28%), and agitation (absorbs exact residual).
  // Higher TDS lowers ratio -> negative ratioEyDelta -> increases neededEnergy -> naturally finer C40 clicks.
  const tdsFineBias = (clampedTDS - 1.3) * 0.45;
  let clicks = Math.max(
    15,
    Math.min(35, Math.round(recClicks - (neededEnergy * 0.56 + tdsFineBias) / CLICK_EY_COEFF)),
  );
  let temp = Math.max(
    82,
    Math.min(100, Math.round(recTemp + (neededEnergy * 0.28) / TEMP_EY_COEFF)),
  );

  // Solve agitation to close the exact residual so forward estimatedEY reproduces clampedEY
  const calcResidual = (c: number, t: number, a: number) =>
    neededEnergy -
    (recClicks - c) * CLICK_EY_COEFF -
    (t - recTemp) * TEMP_EY_COEFF -
    (a - recAgitation) * AGIT_EY_COEFF;

  let agitation = Math.max(
    10,
    Math.min(100, Math.round(recAgitation + calcResidual(clicks, temp, recAgitation) / AGIT_EY_COEFF)),
  );

  // If agitation reached its 10..100 clamp, spill remaining residual into temp & clicks, then re-polish agitation
  let residual = calcResidual(clicks, temp, agitation);
  if (Math.abs(residual) >= 0.14) {
    temp = Math.max(82, Math.min(100, Math.round(temp + residual / TEMP_EY_COEFF)));
    residual = calcResidual(clicks, temp, agitation);
  }
  if (Math.abs(residual) >= 0.26) {
    clicks = Math.max(15, Math.min(35, Math.round(clicks - residual / CLICK_EY_COEFF)));
    residual = calcResidual(clicks, temp, agitation);
  }
  if (Math.abs(residual) >= 0.02) {
    agitation = Math.max(10, Math.min(100, Math.round(agitation + residual / AGIT_EY_COEFF)));
  }

  return { ratio, temp, clicks, agitation };
}

export function buildTimerSchedule(pours: PourStep[], activeDrawdownSec: number): TimedPourStep[] {
  return pours.map((p, idx) => {
    const startSec = parseTimestampToSec(p.time);
    const nextStep = pours[idx + 1];
    const endSec = nextStep
      ? parseTimestampToSec(nextStep.time)
      : Math.max(startSec + 20, activeDrawdownSec);
    return {
      ...p,
      idx,
      startSec,
      endSec: Math.max(startSec + 1, endSec),
    };
  });
}
