import type { BrewMethod, CustomRecipe } from '../types/coffee';

export const BUILTIN_BREW_METHODS: BrewMethod[] = [
  {
    id: 'kasuya_46',
    name: 'Tetsu Kasuya 4:6 Method',
    author: 'Tetsu Kasuya',
    clickOffset: 7,
    tempOffset: -1,
    defaultAgitation: 42,
    baseDrawdownSec: 210,
    summary: 'Coarse grind; first 40% water steers Acidity vs. Sweetness, remaining 60% sets Strength.',
    buildPours: (totalWater, _dose, flavorBias, ratio) => {
      const phase40 = Math.round(totalWater * 0.4);
      const phase60 = totalWater - phase40;
      const p1Share = Math.min(0.68, Math.max(0.32, 0.5 - (flavorBias / 100) * 0.18));
      const p1 = Math.round(phase40 * p1Share);
      const p2 = phase40 - p1;
      if (ratio <= 15.3) {
        const s1 = Math.round(phase60 / 3);
        const s2 = Math.round(phase60 / 3);
        const s3 = phase60 - s1 - s2;
        return [
          { time: '0:00', label: 'Pour 1 (Acidity)', add: p1, cum: p1, action: 'Gentle spiral pour; wait 45s to drain' },
          { time: '0:45', label: 'Pour 2 (Sweetness)', add: p2, cum: phase40, action: 'Complete 40% flavor balance phase' },
          { time: '1:30', label: 'Pour 3 (Strength 1/3)', add: s1, cum: phase40 + s1, action: 'Center-out pour for concentration' },
          { time: '2:15', label: 'Pour 4 (Strength 2/3)', add: s2, cum: phase40 + s1 + s2, action: 'Maintain steady slurry temperature' },
          { time: '2:50', label: 'Pour 5 (Strength 3/3)', add: s3, cum: totalWater, action: 'Final pulse; allow full drawdown' },
        ];
      } else if (ratio >= 17.0) {
        return [
          { time: '0:00', label: 'Pour 1 (Acidity)', add: p1, cum: p1, action: 'Gentle spiral pour; wait 45s' },
          { time: '0:45', label: 'Pour 2 (Sweetness)', add: p2, cum: phase40, action: 'Complete 40% flavor phase' },
          { time: '1:30', label: 'Pour 3 (Single 60%)', add: phase60, cum: totalWater, action: 'Single continuous pour for lighter body' },
        ];
      }
      const s1 = Math.round(phase60 * 0.5);
      const s2 = phase60 - s1;
      return [
        { time: '0:00', label: 'Pour 1 (Acidity)', add: p1, cum: p1, action: 'Gentle spiral pour; wait 45s' },
        { time: '0:45', label: 'Pour 2 (Sweetness)', add: p2, cum: phase40, action: 'Complete 40% flavor balance phase' },
        { time: '1:30', label: 'Pour 3 (Strength 1/2)', add: s1, cum: phase40 + s1, action: 'Controlled spiral pour' },
        { time: '2:15', label: 'Pour 4 (Strength 2/2)', add: s2, cum: totalWater, action: 'Final pulse; drain by ~3:30' },
      ];
    },
  },
  {
    id: 'hoffmann_ultimate',
    name: 'James Hoffmann Ultimate V60',
    author: 'James Hoffmann',
    clickOffset: -1,
    tempOffset: 1,
    defaultAgitation: 68,
    baseDrawdownSec: 185,
    summary: '2x bloom + swirl, 60% brisk first main pour, 40% gentle second pour, spoon stir + Rao spin.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 2));
      const p1Target = Math.max(bloom, Math.round(totalWater * 0.6));
      const p1Add = Math.max(0, p1Target - bloom);
      const p2Add = Math.max(0, totalWater - p1Target);
      return [
        { time: '0:00', label: 'Bloom (2x)', add: bloom, cum: bloom, action: 'Pour 2x coffee weight; swirl V60 until saturated' },
        { time: '0:45', label: 'Main Pour 1 (60%)', add: p1Add, cum: p1Target, action: 'Brisk circular pour over 30s to keep slurry hot' },
        { time: '1:15', label: 'Main Pour 2 (100%)', add: p2Add, cum: totalWater, action: 'Gentler pour over 30s keeping cone filled' },
        { time: '1:45', label: 'Stir & Spin', add: 0, cum: totalWater, action: '1x CW + 1x CCW spoon stir; gentle swirl to flatten bed' },
      ];
    },
  },
  {
    id: 'scott_rao',
    name: 'Scott Rao V60 Method',
    author: 'Scott Rao',
    clickOffset: 0,
    tempOffset: 1,
    defaultAgitation: 76,
    baseDrawdownSec: 175,
    summary: '3x bloom with vigorous swirl, single continuous main pour, and final Rao spin.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 3));
      const main = Math.max(0, totalWater - bloom);
      return [
        { time: '0:00', label: '3x Bloom + Swirl', add: bloom, cum: bloom, action: 'Pour 3x dose rapidly; swirl vigorously to eliminate dry pockets' },
        { time: '0:45', label: 'Single Main Pour', add: main, cum: totalWater, action: 'Steady spiral pour (center-out-center) finishing by ~1:45' },
        { time: '1:45', label: 'Final Rao Spin', add: 0, cum: totalWater, action: 'Gentle horizontal swirl to knock fines off walls & level bed' },
      ];
    },
  },
  {
    id: 'lance_121',
    name: 'Lance Hedrick 1-2-1 Method',
    author: 'Lance Hedrick',
    clickOffset: 1,
    tempOffset: 1,
    defaultAgitation: 62,
    baseDrawdownSec: 215,
    summary: '3x bloom + vigorous swirl + 2-minute rest, followed by 1 single steady spiral pour.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 3));
      const main = Math.max(0, totalWater - bloom);
      return [
        { time: '0:00', label: '3x Bloom + Swirl', add: bloom, cum: bloom, action: 'Saturate with 3x water; swirl aggressively; rest full 2:00' },
        { time: '2:00', label: 'Single Main Pour', add: main, cum: totalWater, action: 'Pour at ~6–8 g/s in tight spirals to total weight' },
        { time: '2:35', label: 'Gentle Bed Swirl', add: 0, cum: totalWater, action: 'One light swirl to flatten bed without migrating fines' },
      ];
    },
  },
  {
    id: 'lance_ultimate',
    name: 'Lance Hedrick Two-Pour',
    author: 'Lance Hedrick',
    clickOffset: 0,
    tempOffset: 0,
    defaultAgitation: 65,
    baseDrawdownSec: 170,
    summary: '3x bloom + swirl, followed by a structured 2-pour agitation ramp.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 3));
      const rem = Math.max(0, totalWater - bloom);
      const p1 = Math.round(rem * 0.5);
      const p2 = rem - p1;
      return [
        { time: '0:00', label: '3x Bloom + Swirl', add: bloom, cum: bloom, action: 'Pour 3x water; swirl well and rest 45s' },
        { time: '0:45', label: 'Agitation Pour 1', add: p1, cum: bloom + p1, action: 'Higher pour height (~8 g/s) to suspend grounds' },
        { time: '1:25', label: 'Low-Agitation Pour 2', add: p2, cum: totalWater, action: 'Lower spout close to slurry; concentric circles + light swirl' },
      ];
    },
  },
  {
    id: 'matt_perger',
    name: 'Matt Perger V60 Method',
    author: 'Matt Perger',
    clickOffset: -2,
    tempOffset: 1,
    defaultAgitation: 82,
    baseDrawdownSec: 155,
    summary: 'Fine grind, 4x bloom with vigorous spoon stir, two pulsed pours, fast drawdown.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 4));
      const rem = Math.max(0, totalWater - bloom);
      const p1 = Math.round(rem * 0.55);
      const p2 = rem - p1;
      return [
        { time: '0:00', label: '4x Bloom + Stir', add: bloom, cum: bloom, action: 'Pour 4x dose; stir vigorously N-S-E-W with spoon' },
        { time: '0:30', label: 'Pulse Pour 1', add: p1, cum: bloom + p1, action: 'Fast circular pour to suspend bed; drain halfway' },
        { time: '1:05', label: 'Pulse Pour 2', add: p2, cum: totalWater, action: 'Pour remaining water, washing high grounds off walls' },
      ];
    },
  },
  {
    id: 'hario_standard',
    name: 'Hario Standard Recipe',
    author: 'Hario Official',
    clickOffset: 0,
    tempOffset: -1,
    defaultAgitation: 48,
    baseDrawdownSec: 175,
    summary: 'Classic 3x bloom for 30s followed by 3 equal concentric spiral pours.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 3));
      const rem = Math.max(0, totalWater - bloom);
      const p = Math.round(rem / 3);
      const pLast = Math.max(0, rem - p * 2);
      return [
        { time: '0:00', label: '3x Bloom', add: bloom, cum: bloom, action: 'Pour from center outward; wait 30s for degassing' },
        { time: '0:30', label: 'Spiral Pour 1', add: p, cum: bloom + p, action: 'Smooth spiral from center without touching walls' },
        { time: '1:05', label: 'Spiral Pour 2', add: p, cum: bloom + p * 2, action: 'Maintain consistent water height in cone' },
        { time: '1:40', label: 'Spiral Pour 3', add: pLast, cum: totalWater, action: 'Finish central spiral; allow clean drawdown' },
      ];
    },
  },
  {
    id: 'osmotic_flow',
    name: 'Osmotic Flow',
    author: 'Kissaten Technique',
    clickOffset: 1,
    tempOffset: -2,
    defaultAgitation: 18,
    baseDrawdownSec: 195,
    summary: '2x center-only dome bloom, ultra-slow central coin-sized pour.',
    buildPours: (totalWater, dose) => {
      const bloom = Math.min(totalWater, Math.round(dose * 2));
      const rem = Math.max(0, totalWater - bloom);
      const p1 = Math.round(rem * 0.5);
      const p2 = rem - p1;
      return [
        { time: '0:00', label: 'Center Dome Bloom', add: bloom, cum: bloom, action: 'Drip slowly into dead center only; expand dome 40s' },
        { time: '0:40', label: 'Coin-Sized Pour 1', add: p1, cum: bloom + p1, action: 'Pour thin stream in 2 cm center circle; preserve crust' },
        { time: '1:40', label: 'Center Finish', add: p2, cum: totalWater, action: 'Keep water cap shallow until target weight; zero swirl' },
      ];
    },
  },
  {
    id: 'april_method',
    name: 'April Coffee Method',
    author: 'Patrik Rolf',
    clickOffset: 3,
    tempOffset: -1,
    defaultAgitation: 54,
    baseDrawdownSec: 165,
    summary: 'Coarse grind, 6 equal circle+center pours every 30s with zero swirling.',
    buildPours: (totalWater) => {
      const step = Math.round(totalWater / 6);
      const last = Math.max(0, totalWater - step * 5);
      return [
        { time: '0:00', label: 'Pour 1 (Circle+Center)', add: step, cum: step, action: '50% circle + 50% center pour in 10s' },
        { time: '0:30', label: 'Pour 2 (Circle+Center)', add: step, cum: step * 2, action: 'Repeat lively 10s pulse; no swirl' },
        { time: '1:00', label: 'Pour 3 (Circle+Center)', add: step, cum: step * 3, action: 'Maintain rhythmic 30s intervals' },
        { time: '1:30', label: 'Pour 4 (Circle+Center)', add: step, cum: step * 4, action: 'Keep slurry shallow for fresh-water exchange' },
        { time: '2:00', label: 'Pour 5 (Circle+Center)', add: step, cum: step * 5, action: 'Consistent flow rate (~10 g/s)' },
        { time: '2:30', label: 'Pour 6 (Final Pulse)', add: last, cum: totalWater, action: 'Final pulse; fast drawdown by ~2:50' },
      ];
    },
  },
  {
    id: 'tales_single_pour',
    name: 'Tales Single Pour',
    author: 'Vincent Wang',
    clickOffset: -2,
    tempOffset: 0,
    defaultAgitation: 92,
    baseDrawdownSec: 135,
    summary: 'Deep dry crater, single continuous pour + vigorous chopstick vortex stir.',
    buildPours: (totalWater) => [
      { time: '0:00', label: 'Dry Crater Prep', add: 0, cum: 0, action: 'Make deep center crater in dry grounds to filter tip' },
      { time: '0:00', label: 'Single Pour', add: totalWater, cum: totalWater, action: 'Continuous center-to-wall pour finishing by 0:50' },
      { time: '0:50', label: 'Vortex Stir', add: 0, cum: totalWater, action: 'Stir slurry 8–10 rotations with chopstick/spoon' },
      { time: '1:10', label: 'Vortex Drawdown', add: 0, cum: totalWater, action: 'Centrifugal force pins fines to walls; drains ~2:15' },
    ],
  },
];

export function mapCustomRecipeToMethod(recipe: CustomRecipe): BrewMethod {
  return {
    id: recipe.id,
    isCustom: true,
    name: recipe.name,
    author: recipe.author || 'Personal',
    clickOffset: 0,
    tempOffset: 0,
    fixedClicks: Math.max(15, Math.min(35, Math.round((Number(recipe.clicks) || 21) * 2) / 2)),
    fixedTemp: Number(recipe.temp) || 94,
    fixedRatio: Number(recipe.ratio) || 16.0,
    defaultAgitation: Number(recipe.agitation) || 60,
    baseDrawdownSec: Number(recipe.drawdownSec) || 180,
    summary: recipe.notes || 'Custom pour-over recipe.',
    rawSteps: recipe.steps || [],
    buildPours: (totalWater) => {
      const steps =
        recipe.steps && recipe.steps.length > 0
          ? recipe.steps
          : [{ time: '0:00', label: 'Single Pour', pct: 100, action: 'Pour total water' }];
      let running = 0;
      return steps.map((st, idx) => {
        const isLast = idx === steps.length - 1;
        const add = isLast
          ? Math.max(0, totalWater - running)
          : Math.round((totalWater * (Number(st.pct) || 0)) / 100);
        running += add;
        return {
          time: st.time || '0:00',
          label: st.label || `Step ${idx + 1}`,
          add,
          cum: running,
          action: st.action || '',
        };
      });
    },
  };
}
