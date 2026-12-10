export type RegionName = 'Africa' | 'Asia & Oceania' | 'Americas';

export interface SensoryProfile {
  sweetness: number;
  acidity: number;
  clarity: number;
  body: number;
}

export interface AtlasCountry {
  id: string;
  name: string;
  region: RegionName;
  density: number;
  defaultProcess: string;
  bias: SensoryProfile;
  notes: string;
}

export interface CoffeeVariety {
  id: string;
  name: string;
  densityMod: number;
  sweetnessMod: number;
  acidityMod: number;
  clarityMod: number;
  clickOffset: number;
  tempOffset: number;
}

export interface ProcessingMethod {
  id: string;
  name: string;
  clickOffset: number;
  tempOffset: number;
  idealRatio: number;
  shift: SensoryProfile;
}

export interface RoastLevel {
  id: string;
  name: string;
  subtitle: string;
  clickOffset: number;
  baseTemp: number;
  idealRatio: number;
  liquidColor: string;
  liquidDark: string;
  shift: SensoryProfile;
}

export interface SensoryTarget {
  id: string;
  name: string;
  tagline: string;
  clickOffset: number;
  tempOffset: number;
  targetEY: number;
  targetTDS: number;
  flavorBiasDefault: number;
  shift: SensoryProfile;
}

export interface PourStep {
  time: string;
  label: string;
  add: number;
  cum: number;
  action: string;
}

export interface CustomRecipeStep {
  time: string;
  label: string;
  pct: number;
  action: string;
}

export interface CustomRecipe {
  id: string;
  name: string;
  author: string;
  notes: string;
  clicks: number;
  temp: number;
  ratio: number;
  agitation: number;
  drawdownSec: number;
  steps: CustomRecipeStep[];
  createdAt: number;
}

export interface BrewMethod {
  id: string;
  name: string;
  author: string;
  clickOffset: number;
  tempOffset: number;
  defaultAgitation: number;
  baseDrawdownSec: number;
  summary: string;
  isCustom?: boolean;
  fixedClicks?: number;
  fixedTemp?: number;
  fixedRatio?: number;
  rawSteps?: CustomRecipeStep[];
  buildPours: (totalWater: number, dose: number, flavorBias: number, ratio: number) => PourStep[];
}

export interface LabNote {
  id: string;
  source: string;
  rule: string;
  clickBias: number;
  tempBias: number;
}

export type PaperType = 'untabbed' | 'tabbed';
export type AxleMode = 'standard' | 'redclix';
export type CompositionType = 'single' | 'blend';
export type CalcMode = 'dose' | 'water' | 'yield';
export type AppStep = 1 | 2 | 3 | 4;

export interface CompositeBean {
  title: string;
  density: number;
  clickOffset: number;
  tempOffset: number;
  bias: SensoryProfile;
}

export interface BrewMath {
  dose: number;
  totalWater: number;
  beverageYield: number;
  retainedWater: number;
  gramsPerLitre: number;
  ratio: number;
}

export interface ExtractionSensory extends SensoryProfile {
  bitternessRisk: number;
}

export interface ChartSolveContext {
  targetBaseEY: number;
  defaultTargetRatio: number;
  baseRawRecClicks: number;
  isCoarse46OrCustom: boolean;
  recommendedTemp: number;
  recommendedAgitation: number;
}

export interface ExtractionModel {
  recommendedClicks: number;
  activeClicks: number;
  approxMicrons: number;
  recommendedTemp: number;
  activeTemp: number;
  recommendedAgitation: number;
  activeAgitation: number;
  recommendedDrawdownSec: number;
  activeDrawdownSec: number;
  formattedDrawdown: string;
  estimatedEY: number;
  estimatedTDS: number;
  strengthLabel: string;
  cupFillPercent: number;
  sensory: ExtractionSensory;
  zoneLabel: string;
  zoneColor: string;
  pours: PourStep[];
  hasOverrides: boolean;
  solveContext: ChartSolveContext;
}

export interface TimedPourStep extends PourStep {
  idx: number;
  startSec: number;
  endSec: number;
}

export type TasteDiagnosis = 'under' | 'balanced' | 'over';

export interface PostBrewLogEntry {
  id: string;
  createdAt: number;
  beanTitle: string;
  origin: string;
  process: string;
  roast: string;
  methodId: string;
  methodName: string;
  dose: number;
  totalWater: number;
  beverageYield: number;
  clicks: number;
  temp: number;
  ratio: number;
  predictedEY: number;
  predictedTDS: number;
  targetDrawdownSec: number;
  actualDrawdownSec: number;
  diagnosis: TasteDiagnosis;
  tags: string[];
  notes: string;
  /** Optional origin identifiers to allow one-tap Load Setup even after a session reset */
  setupSnapshot?: {
    composition: CompositionType;
    countryAId: string;
    varietyAId: string;
    varietyAIds?: string[];
    processAId: string;
    roastId: string;
    targetId: string;
    paperType: PaperType;
  };
}

