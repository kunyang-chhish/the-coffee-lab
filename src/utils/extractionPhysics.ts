import type {
  AtlasCountry,
  BrewMath,
  BrewMethod,
  CalcMode,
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

export const RETENTION_FACTOR = 2.0;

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

export function computeCompositeBean(params: {
  composition: CompositionType;
  blendSplitA: number;
  countryA: AtlasCountry;
  countryB: AtlasCountry;
  varietyA: CoffeeVariety;
  varietyB: CoffeeVariety;
  varietyAId: string;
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
    varietyA,
    varietyB,
    varietyAId,
    varietyBId,
    customVarietyA,
    customVarietyB,
    processA,
    processB,
  } = params;

  const wA = composition === 'single' ? 1 : blendSplitA / 100;
  const wB = 1 - wA;

  const density =
    (countryA.density + varietyA.densityMod) * wA +
    (countryB.density + varietyB.densityMod) * wB;
  const clickOffset = processA.clickOffset * wA + processB.clickOffset * wB;
  const tempOffset = processA.tempOffset * wA + processB.tempOffset * wB;

  const baseSweetness =
    (countryA.bias.sweetness + varietyA.sweetnessMod + processA.shift.sweetness) * wA +
    (countryB.bias.sweetness + varietyB.sweetnessMod + processB.shift.sweetness) * wB;
  const baseAcidity =
    (countryA.bias.acidity + processA.shift.acidity) * wA +
    (countryB.bias.acidity + processB.shift.acidity) * wB;
  const baseClarity =
    (countryA.bias.clarity + varietyA.clarityMod + processA.shift.clarity) * wA +
    (countryB.bias.clarity + varietyB.clarityMod + processB.shift.clarity) * wB;
  const baseBody =
    (countryA.bias.body + processA.shift.body) * wA +
    (countryB.bias.body + processB.shift.body) * wB;

  const resolvedVarietyA =
    varietyAId === 'custom' && customVarietyA.trim() ? customVarietyA.trim() : varietyA.name;
  const resolvedVarietyB =
    varietyBId === 'custom' && customVarietyB.trim() ? customVarietyB.trim() : varietyB.name;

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
  const rawRecClicks = activeMethod.isCustom
    ? activeMethod.fixedClicks ?? 21
    : 21 +
      densityAdj +
      compositeBean.clickOffset +
      activeRoast.clickOffset +
      activeTarget.clickOffset +
      activeMethod.clickOffset +
      bedDepthAdj +
      flavorClickAdj +
      ratioClickAdj +
      paperClickBias +
      pdfClickBias;

  // Hard guardrail: non-4:6 built-in V60 auto-recommendations stay within 17-26 clicks (510-780 µm)
  const isCoarse46OrCustom = activeMethod.isCustom || activeMethod.id === 'kasuya_46';
  const recommendedClicks = isCoarse46OrCustom
    ? Math.max(15, Math.min(32, Math.round(rawRecClicks)))
    : Math.max(17, Math.min(26, Math.round(rawRecClicks)));
  const activeClicks =
    clickOverride !== null ? Math.max(15, Math.min(32, clickOverride)) : recommendedClicks;
  const approxMicrons = activeClicks * 30;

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
  const ratioEyDelta = (brewMath.ratio - defaultTargetRatio) * 0.78;
  const clickEyDelta = (recommendedClicks - activeClicks) * 0.46;
  const tempEyDelta = (activeTemp - recommendedTemp) * 0.26;
  const agitationEyDelta = (activeAgitation - recommendedAgitation) * 0.022;
  const drawdownEyDelta = (activeDrawdownSec - recommendedDrawdownSec) * 0.015;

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

  const rawTds =
    brewMath.beverageYield > 0
      ? (brewMath.dose * (estimatedEY / 100)) / (brewMath.beverageYield / 100)
      : activeTarget.targetTDS;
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

  let zoneLabel = 'SCA Ideal Sweet Spot';
  let zoneColor = '#10B981';
  if (estimatedEY < 18.0 && estimatedTDS < 1.15) {
    zoneLabel = 'Weak & Under-Extracted';
    zoneColor = '#38BDF8';
  } else if (estimatedEY < 18.0 && estimatedTDS > 1.45) {
    zoneLabel = 'Strong & Under-Extracted';
    zoneColor = '#60A5FA';
  } else if (estimatedEY < 18.0) {
    zoneLabel = 'Under-Extracted · Sour';
    zoneColor = '#38BDF8';
  } else if (estimatedEY > 22.0 && estimatedTDS > 1.45) {
    zoneLabel = 'Strong & Over-Extracted';
    zoneColor = '#F43F5E';
  } else if (estimatedEY > 22.0 && estimatedTDS < 1.15) {
    zoneLabel = 'Weak & Over-Extracted';
    zoneColor = '#FB7185';
  } else if (estimatedEY > 22.0) {
    zoneLabel = 'Over-Extracted · Dry';
    zoneColor = '#F43F5E';
  } else if (estimatedTDS > 1.45) {
    zoneLabel = 'Ideal · Strong / Syrupy';
    zoneColor = '#FF9466';
  } else if (estimatedTDS < 1.15) {
    zoneLabel = 'Ideal · Tea-Like / Clean';
    zoneColor = '#A78BFA';
  }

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

export function solveParametersFromChart(targetEY: number, targetTDS: number): {
  ratio: number;
  temp: number;
  clicks: number;
} {
  const solvedRatio = targetEY / Math.max(1.0, targetTDS) + RETENTION_FACTOR;
  const ratio = Math.max(12.0, Math.min(20.0, Number(solvedRatio.toFixed(1))));

  const eyNorm = (targetEY - 14.0) / 12.0;
  const temp = Math.max(84, Math.min(99, Math.round(85 + eyNorm * 14)));

  // Anchored on SCA Ideal Sweet Spot center (20.0% EY, 1.30% TDS -> 21 clicks / 630 µm).
  // Sweet Spot corners (18-22% EY, 1.15-1.45% TDS) solve cleanly to 19-23 clicks,
  // while extreme chart corners reach the full 15-32 click C40 MK4 range.
  const u = (targetEY - 20.0) / 6.0;
  const v = (targetTDS - 1.3) / 0.5;
  const drive = 0.68 * u + 0.32 * v;
  const rawClicks =
    drive >= 0
      ? 21 - (5.5 * drive + 0.8 * drive * drive)
      : 21 + (3.5 * -drive + 10.5 * drive * drive);

  const clicks = Math.max(15, Math.min(32, Math.round(rawClicks)));

  return { ratio, temp, clicks };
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
