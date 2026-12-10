import type {
  AtlasCountry,
  CoffeeVariety,
  LabNote,
  ProcessingMethod,
  RegionName,
  RoastLevel,
  SensoryTarget,
} from '../types/coffee';

// ============================================================================
// WORLD ATLAS ORIGINS (37 COFFEE PRODUCING COUNTRIES)
// ============================================================================
export const ATLAS_COUNTRIES: AtlasCountry[] = [
  { id: 'ethiopia', name: 'Ethiopia', region: 'Africa', density: 0.92, defaultProcess: 'washed', bias: { sweetness: 64, acidity: 86, clarity: 88, body: 54 }, notes: 'High-elevation heirloom lots; floral bergamot, jasmine, and stone-fruit aromatics.' },
  { id: 'kenya', name: 'Kenya', region: 'Africa', density: 0.94, defaultProcess: 'washed', bias: { sweetness: 62, acidity: 94, clarity: 90, body: 64 }, notes: 'Double-washed SL28/SL34; intense phosphoric blackcurrant, grapefruit, and savory sweetness.' },
  { id: 'rwanda', name: 'Rwanda', region: 'Africa', density: 0.86, defaultProcess: 'washed', bias: { sweetness: 72, acidity: 80, clarity: 82, body: 62 }, notes: 'Red Bourbon profiles with silky hibiscus, red apple, and cane-sugar finish.' },
  { id: 'burundi', name: 'Burundi', region: 'Africa', density: 0.87, defaultProcess: 'washed', bias: { sweetness: 74, acidity: 82, clarity: 80, body: 65 }, notes: 'Vibrant blood orange, spiced plum, and structured honeyed body.' },
  { id: 'tanzania', name: 'Tanzania', region: 'Africa', density: 0.85, defaultProcess: 'washed', bias: { sweetness: 68, acidity: 82, clarity: 80, body: 64 }, notes: 'Kilimanjaro & Mbeya lots offering bright citrus, berry, and clean cocoa undertones.' },
  { id: 'uganda', name: 'Uganda', region: 'Africa', density: 0.82, defaultProcess: 'natural', bias: { sweetness: 76, acidity: 72, clarity: 70, body: 74 }, notes: 'Rwenzori & Mt. Elgon Arabica; rich dried fruit, dark berry, and rounded mouthfeel.' },
  { id: 'drc', name: 'DR Congo', region: 'Africa', density: 0.84, defaultProcess: 'washed', bias: { sweetness: 74, acidity: 78, clarity: 78, body: 68 }, notes: 'Lake Kivu volcanic soils; sweet tangerine, brown sugar, and balanced floral lift.' },
  { id: 'malawi', name: 'Malawi', region: 'Africa', density: 0.78, defaultProcess: 'washed', bias: { sweetness: 74, acidity: 72, clarity: 76, body: 64 }, notes: 'Misuku & Nkhotakota estates; crisp orchard fruit, soft florals, and clean tea-like finish.' },
  { id: 'zambia', name: 'Zambia', region: 'Africa', density: 0.77, defaultProcess: 'washed', bias: { sweetness: 72, acidity: 74, clarity: 76, body: 64 }, notes: 'Bright lemon-verbena, caramel, and delicate herbal clarity.' },
  { id: 'cameroon', name: 'Cameroon', region: 'Africa', density: 0.72, defaultProcess: 'washed', bias: { sweetness: 72, acidity: 64, clarity: 68, body: 76 }, notes: 'Oku & Boyo highlands; full-bodied cocoa, warm spice, and mellow stone fruit.' },
  { id: 'cote_divoire', name: "Côte d'Ivoire", region: 'Africa', density: 0.56, defaultProcess: 'natural', bias: { sweetness: 66, acidity: 48, clarity: 54, body: 86 }, notes: 'Low-elevation heavy body with roasted hazelnut and dark bittersweet chocolate.' },
  { id: 'yemen', name: 'Yemen', region: 'Asia & Oceania', density: 0.88, defaultProcess: 'natural', bias: { sweetness: 82, acidity: 78, clarity: 72, body: 82 }, notes: 'Ancient terraced dry-processed lots; wild dried fig, cardamom, cacao nib, and winey depth.' },
  { id: 'indonesia', name: 'Indonesia (Sumatra / Java / Bali)', region: 'Asia & Oceania', density: 0.64, defaultProcess: 'wet_hulled', bias: { sweetness: 70, acidity: 52, clarity: 56, body: 90 }, notes: 'Wet-hulled Giling Basah structure; syrupy texture, cedar, dark chocolate, and herbal spice.' },
  { id: 'india', name: 'India', region: 'Asia & Oceania', density: 0.62, defaultProcess: 'washed', bias: { sweetness: 72, acidity: 54, clarity: 62, body: 84 }, notes: 'Shade-grown Baba Budangiri & Nilgiri lots; toasted spice, malt, and velvety cocoa.' },
  { id: 'papua_new_guinea', name: 'Papua New Guinea', region: 'Asia & Oceania', density: 0.78, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 72, clarity: 74, body: 72 }, notes: 'Highland Typica & Bourbon lineage; tropical papaya, cane sugar, and earthy sweetness.' },
  { id: 'vietnam', name: 'Vietnam (Da Lat Arabica)', region: 'Asia & Oceania', density: 0.68, defaultProcess: 'yellow_honey', bias: { sweetness: 74, acidity: 62, clarity: 66, body: 78 }, notes: 'Lam Dong high-altitude Catimor & Bourbon; roasted almond, caramel, and gentle citrus.' },
  { id: 'china', name: 'China (Yunnan)', region: 'Asia & Oceania', density: 0.74, defaultProcess: 'natural', bias: { sweetness: 78, acidity: 68, clarity: 70, body: 74 }, notes: 'Pu’er & Baoshan lots; brown sugar, plum, black tea, and subtle floral aromatics.' },
  { id: 'thailand', name: 'Thailand', region: 'Asia & Oceania', density: 0.72, defaultProcess: 'washed', bias: { sweetness: 74, acidity: 68, clarity: 72, body: 70 }, notes: 'Chiang Mai & Chiang Rai highlands; sweet caramel, red berry, and balanced nuttiness.' },
  { id: 'myanmar', name: 'Myanmar', region: 'Asia & Oceania', density: 0.75, defaultProcess: 'natural', bias: { sweetness: 78, acidity: 70, clarity: 72, body: 72 }, notes: 'Shan State specialty lots; sweet tropical fruit, floral honey, and clean cacao finish.' },
  { id: 'timor_leste', name: 'Timor-Leste', region: 'Asia & Oceania', density: 0.74, defaultProcess: 'washed', bias: { sweetness: 74, acidity: 66, clarity: 70, body: 76 }, notes: 'Organic Hibrido de Timor heritage; creamy body, dark sugar, and mild citrus lift.' },
  { id: 'philippines', name: 'Philippines', region: 'Asia & Oceania', density: 0.70, defaultProcess: 'natural', bias: { sweetness: 76, acidity: 64, clarity: 66, body: 76 }, notes: 'Benguet & Bukidnon highlands; jackfruit, muscovado sugar, and cacao.' },
  { id: 'hawaii', name: 'Hawaii (Kona / Kaʻū)', region: 'Asia & Oceania', density: 0.74, defaultProcess: 'washed', bias: { sweetness: 80, acidity: 68, clarity: 78, body: 72 }, notes: 'Volcanic coastal slopes; silky milk chocolate, macadamia, and delicate floral sweetness.' },
  { id: 'colombia', name: 'Colombia', region: 'Americas', density: 0.88, defaultProcess: 'washed', bias: { sweetness: 78, acidity: 82, clarity: 80, body: 72 }, notes: 'Huila, Nariño & Tolima; juicy panela sweetness, red fruit, and vibrant citric structure.' },
  { id: 'brazil', name: 'Brazil', region: 'Americas', density: 0.62, defaultProcess: 'pulped_natural', bias: { sweetness: 82, acidity: 54, clarity: 64, body: 84 }, notes: 'Cerrado & Mogiana low-acid profiles; roasted hazelnut, nougat, and creamy chocolate body.' },
  { id: 'guatemala', name: 'Guatemala', region: 'Americas', density: 0.87, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 80, clarity: 82, body: 72 }, notes: 'Antigua & Huehuetenango volcanic terroir; crisp green apple, toffee, and floral cocoa.' },
  { id: 'costa_rica', name: 'Costa Rica', region: 'Americas', density: 0.86, defaultProcess: 'red_honey', bias: { sweetness: 82, acidity: 78, clarity: 78, body: 72 }, notes: 'Tarrazú & West Valley micro-mills; clean honeyed stone fruit, orange blossom, and crisp finish.' },
  { id: 'panama', name: 'Panama', region: 'Americas', density: 0.93, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 90, clarity: 94, body: 60 }, notes: 'Boquete & Volcán high-elevation lots; ultra-transparent jasmine, bergamot, and white peach.' },
  { id: 'honduras', name: 'Honduras', region: 'Americas', density: 0.82, defaultProcess: 'washed', bias: { sweetness: 78, acidity: 74, clarity: 76, body: 70 }, notes: 'Santa Bárbara & Marcala; sweet caramel, mandarin, and balanced tropical fruit.' },
  { id: 'el_salvador', name: 'El Salvador', region: 'Americas', density: 0.83, defaultProcess: 'red_honey', bias: { sweetness: 82, acidity: 74, clarity: 76, body: 74 }, notes: 'Santa Ana & Apaneca Pacamara/Bourbon; creamy marzipan, peach, and soft citric sparkle.' },
  { id: 'nicaragua', name: 'Nicaragua', region: 'Americas', density: 0.76, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 68, clarity: 74, body: 72 }, notes: 'Jinotega & Nueva Segovia; balanced almond, pear, and clean milk-chocolate finish.' },
  { id: 'peru', name: 'Peru', region: 'Americas', density: 0.84, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 76, clarity: 80, body: 68 }, notes: 'Cajamarca & Cusco high-altitude organic lots; crisp red apple, nougat, and floral clarity.' },
  { id: 'mexico', name: 'Mexico', region: 'Americas', density: 0.78, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 72, clarity: 76, body: 68 }, notes: 'Chiapas & Oaxaca; delicate cinnamon-sugar sweetness, toasted pecan, and bright citrus.' },
  { id: 'ecuador', name: 'Ecuador', region: 'Americas', density: 0.90, defaultProcess: 'washed', bias: { sweetness: 78, acidity: 86, clarity: 88, body: 66 }, notes: 'Loja & Pichincha cloud forests; intense floral aromatics, blood orange, and cane sweetness.' },
  { id: 'bolivia', name: 'Bolivia', region: 'Americas', density: 0.89, defaultProcess: 'washed', bias: { sweetness: 80, acidity: 82, clarity: 86, body: 66 }, notes: 'Caranavi high-altitude lots; refined mandarin, honey, and clean floral transparency.' },
  { id: 'dominican_republic', name: 'Dominican Republic', region: 'Americas', density: 0.72, defaultProcess: 'washed', bias: { sweetness: 76, acidity: 64, clarity: 70, body: 76 }, notes: 'Jarabacoa & Barahona; smooth cocoa, caramel, and mellow citrus acidity.' },
  { id: 'jamaica', name: 'Jamaica (Blue Mountain)', region: 'Americas', density: 0.76, defaultProcess: 'washed', bias: { sweetness: 78, acidity: 66, clarity: 82, body: 70 }, notes: 'Classic Blue Mountain Typica; ultra-clean, mild, sweet herbal and creamy nut profile.' },
  { id: 'cuba', name: 'Cuba', region: 'Americas', density: 0.68, defaultProcess: 'washed', bias: { sweetness: 74, acidity: 56, clarity: 66, body: 82 }, notes: 'Sierra Maestra; low-acid, full-bodied dark cocoa and sweet tobacco warmth.' },
];

export const REGIONS: RegionName[] = ['Africa', 'Asia & Oceania', 'Americas'];

export const GROUPED_COUNTRIES: Array<{ region: RegionName; items: AtlasCountry[] }> = REGIONS.map(
  (region) => ({
    region,
    items: ATLAS_COUNTRIES.filter((c) => c.region === region),
  }),
);

// ============================================================================
// COFFEE VARIETIES / CULTIVARS (16 STANDARD + 2 SPECIAL OPTIONS)
// ============================================================================
export const MIXED_VARIETALS_ID = 'mixed_varietals';
export const CUSTOM_VARIETY_ID = 'custom';
export const MAX_SINGLE_ORIGIN_VARIETALS = 3;

export const VARIETIES: CoffeeVariety[] = [
  { id: 'heirloom', name: 'Ethiopian Heirloom / Landrace', densityMod: 0.03, sweetnessMod: 2, acidityMod: 4, clarityMod: 6, clickOffset: 0.5, tempOffset: 0 },
  { id: 'gesha', name: 'Gesha / Geisha', densityMod: 0.04, sweetnessMod: 4, acidityMod: 6, clarityMod: 10, clickOffset: -0.5, tempOffset: 1 },
  { id: 'sl28', name: 'SL28', densityMod: 0.04, sweetnessMod: 4, acidityMod: 7, clarityMod: 7, clickOffset: -0.5, tempOffset: 1 },
  { id: 'sl34', name: 'SL34', densityMod: 0.03, sweetnessMod: 5, acidityMod: 5, clarityMod: 5, clickOffset: 0, tempOffset: 0 },
  { id: 'pink_bourbon', name: 'Pink Bourbon', densityMod: 0.03, sweetnessMod: 6, acidityMod: 6, clarityMod: 7, clickOffset: -0.5, tempOffset: 0.5 },
  { id: 'bourbon', name: 'Red / Yellow Bourbon', densityMod: 0.01, sweetnessMod: 7, acidityMod: 1, clarityMod: 2, clickOffset: 0, tempOffset: 0 },
  { id: 'typica', name: 'Typica', densityMod: 0.01, sweetnessMod: 4, acidityMod: 3, clarityMod: 6, clickOffset: 0, tempOffset: 0.5 },
  { id: 'caturra', name: 'Caturra', densityMod: 0.0, sweetnessMod: 5, acidityMod: 3, clarityMod: 3, clickOffset: 0, tempOffset: 0 },
  { id: 'catuai', name: 'Catuai', densityMod: -0.01, sweetnessMod: 5, acidityMod: 1, clarityMod: 2, clickOffset: 0.5, tempOffset: -0.5 },
  { id: 'pacamara', name: 'Pacamara', densityMod: 0.01, sweetnessMod: 7, acidityMod: 2, clarityMod: 3, clickOffset: 0.5, tempOffset: -0.5 },
  { id: 'maragogipe', name: 'Maragogipe', densityMod: -0.01, sweetnessMod: 6, acidityMod: 1, clarityMod: 3, clickOffset: 1, tempOffset: -1 },
  { id: 'castillo', name: 'Castillo', densityMod: 0.0, sweetnessMod: 4, acidityMod: 2, clarityMod: 2, clickOffset: 0, tempOffset: 0 },
  { id: 'colombia_var', name: 'Variedad Colombia', densityMod: 0.0, sweetnessMod: 4, acidityMod: 2, clarityMod: 2, clickOffset: 0, tempOffset: 0 },
  { id: 'mundo_novo', name: 'Mundo Novo', densityMod: -0.02, sweetnessMod: 6, acidityMod: -2, clarityMod: 0, clickOffset: 0.5, tempOffset: -1 },
  { id: 'catimor', name: 'Catimor / Sarchimor', densityMod: -0.02, sweetnessMod: 3, acidityMod: -2, clarityMod: -1, clickOffset: 1, tempOffset: -1 },
  { id: 'ruiru11', name: 'Ruiru 11 / Batian', densityMod: 0.01, sweetnessMod: 3, acidityMod: 3, clarityMod: 4, clickOffset: 0.5, tempOffset: -0.5 },
  { id: MIXED_VARIETALS_ID, name: 'Mixed Varietals / Field Blend', densityMod: 0.0, sweetnessMod: 0, acidityMod: 0, clarityMod: 0, clickOffset: 0, tempOffset: 0 },
  { id: CUSTOM_VARIETY_ID, name: 'Custom / Other Cultivar', densityMod: 0.0, sweetnessMod: 0, acidityMod: 0, clarityMod: 0, clickOffset: 0, tempOffset: 0 },
];

// ============================================================================
// PROCESSING METHODS (18 SPECIALTY & DECAF PROCESSES)
// ============================================================================
export const PROCESSES: ProcessingMethod[] = [
  { id: 'washed', name: 'Washed', clickOffset: 0, tempOffset: 0, idealRatio: 16.5, shift: { sweetness: 0, acidity: 8, clarity: 12, body: -4 } },
  { id: 'natural', name: 'Natural', clickOffset: 2, tempOffset: -2, idealRatio: 15.6, shift: { sweetness: 14, acidity: -3, clarity: -8, body: 12 } },
  { id: 'pulped_natural', name: 'Pulped Natural', clickOffset: 1, tempOffset: -1, idealRatio: 16.0, shift: { sweetness: 9, acidity: 2, clarity: 3, body: 7 } },
  { id: 'white_honey', name: 'White Honey', clickOffset: 0, tempOffset: 0, idealRatio: 16.3, shift: { sweetness: 5, acidity: 6, clarity: 9, body: 1 } },
  { id: 'yellow_honey', name: 'Yellow Honey', clickOffset: 1, tempOffset: -1, idealRatio: 16.1, shift: { sweetness: 8, acidity: 4, clarity: 5, body: 5 } },
  { id: 'red_honey', name: 'Red Honey', clickOffset: 1, tempOffset: -1, idealRatio: 15.8, shift: { sweetness: 12, acidity: 1, clarity: 0, body: 9 } },
  { id: 'black_honey', name: 'Black Honey', clickOffset: 2, tempOffset: -2, idealRatio: 15.5, shift: { sweetness: 15, acidity: -1, clarity: -4, body: 13 } },
  { id: 'anaerobic_natural', name: 'Anaerobic Natural', clickOffset: 3, tempOffset: -3, idealRatio: 15.3, shift: { sweetness: 15, acidity: 4, clarity: -6, body: 14 } },
  { id: 'anaerobic_washed', name: 'Anaerobic Washed', clickOffset: 2, tempOffset: -2, idealRatio: 15.8, shift: { sweetness: 11, acidity: 7, clarity: 3, body: 6 } },
  { id: 'carbonic_maceration', name: 'Carbonic Maceration', clickOffset: 2, tempOffset: -3, idealRatio: 15.5, shift: { sweetness: 14, acidity: 6, clarity: -2, body: 10 } },
  { id: 'thermal_shock', name: 'Thermal Shock', clickOffset: 3, tempOffset: -4, idealRatio: 15.4, shift: { sweetness: 15, acidity: 5, clarity: -3, body: 11 } },
  { id: 'yeast_coferment', name: 'Yeast / Co-Ferment', clickOffset: 3, tempOffset: -4, idealRatio: 15.4, shift: { sweetness: 16, acidity: 5, clarity: -4, body: 12 } },
  { id: 'wet_hulled', name: 'Wet-Hulled', clickOffset: 2, tempOffset: -3, idealRatio: 15.2, shift: { sweetness: 6, acidity: -10, clarity: -10, body: 18 } },
  { id: 'monsooned', name: 'Monsooned', clickOffset: 3, tempOffset: -4, idealRatio: 14.8, shift: { sweetness: 8, acidity: -16, clarity: -12, body: 20 } },
  { id: 'swiss_water_decaf', name: 'Swiss Water Decaf', clickOffset: 3, tempOffset: -3, idealRatio: 15.0, shift: { sweetness: 8, acidity: -6, clarity: -5, body: 8 } },
  { id: 'mountain_water_decaf', name: 'Mountain Water Decaf', clickOffset: 3, tempOffset: -3, idealRatio: 15.1, shift: { sweetness: 9, acidity: -5, clarity: -4, body: 8 } },
  { id: 'ea_sugarcane_decaf', name: 'Sugarcane (EA) Decaf', clickOffset: 2, tempOffset: -2, idealRatio: 15.4, shift: { sweetness: 13, acidity: -2, clarity: -1, body: 7 } },
  { id: 'co2_decaf', name: 'CO2 Decaf', clickOffset: 2, tempOffset: -2, idealRatio: 15.5, shift: { sweetness: 7, acidity: -3, clarity: 0, body: 6 } },
];

// ============================================================================
// ROAST LEVELS (5)
// ============================================================================
export const ROAST_LEVELS: RoastLevel[] = [
  { id: 'light', name: 'Light', subtitle: 'Nordic / High-Density', clickOffset: -1, baseTemp: 96, idealRatio: 16.8, liquidColor: '#C57E2C', liquidDark: '#8A4F12', shift: { sweetness: -2, acidity: 14, clarity: 14, body: -10 } },
  { id: 'light_medium', name: 'Light-Medium', subtitle: 'Modern Specialty', clickOffset: 0, baseTemp: 94, idealRatio: 16.2, liquidColor: '#A45A1E', liquidDark: '#6B340B', shift: { sweetness: 6, acidity: 6, clarity: 6, body: 2 } },
  { id: 'medium', name: 'Medium', subtitle: 'Balanced Sweetness', clickOffset: 1, baseTemp: 91, idealRatio: 15.6, liquidColor: '#7C3F16', liquidDark: '#4D2309', shift: { sweetness: 12, acidity: -4, clarity: -2, body: 10 } },
  { id: 'medium_dark', name: 'Medium-Dark', subtitle: 'Full-Bodied', clickOffset: 2, baseTemp: 88, idealRatio: 15.0, liquidColor: '#562910', liquidDark: '#331607', shift: { sweetness: 8, acidity: -14, clarity: -10, body: 16 } },
  { id: 'dark', name: 'Dark', subtitle: 'Specialty Dark', clickOffset: 3, baseTemp: 85, idealRatio: 14.5, liquidColor: '#3B1B0C', liquidDark: '#1F0D05', shift: { sweetness: 2, acidity: -22, clarity: -18, body: 20 } },
];

// ============================================================================
// TARGET CUP PROFILES (4)
// ============================================================================
export const SENSORY_TARGETS: SensoryTarget[] = [
  { id: 'sweet_spot', name: 'Sweet Spot', tagline: 'Balanced extraction & integrated sweetness', clickOffset: 0, tempOffset: 0, targetEY: 20.0, targetTDS: 1.30, flavorBiasDefault: 0, shift: { sweetness: 6, acidity: 4, clarity: 6, body: 4 } },
  { id: 'sweetness_body', name: 'Sweetness & Body', tagline: 'Syrupy texture & rounded stone-fruit depth', clickOffset: 0, tempOffset: -1, targetEY: 20.3, targetTDS: 1.52, flavorBiasDefault: 65, shift: { sweetness: 18, acidity: -8, clarity: -4, body: 16 } },
  { id: 'crisp_acidity', name: 'Crisp Acidity', tagline: 'Bright malic/citric snap & vibrant lift', clickOffset: 1, tempOffset: -1, targetEY: 17.6, targetTDS: 1.24, flavorBiasDefault: -65, shift: { sweetness: -2, acidity: 18, clarity: 10, body: -8 } },
  { id: 'clarity_separation', name: 'Clarity & Separation', tagline: 'Tea-like transparency & floral separation', clickOffset: 1, tempOffset: 0, targetEY: 19.8, targetTDS: 1.12, flavorBiasDefault: -25, shift: { sweetness: 4, acidity: 10, clarity: 22, body: -16 } },
];

// ============================================================================
// DEFAULT LAB NOTES
// ============================================================================
export const DEFAULT_LAB_NOTES: LabNote[] = [
  {
    id: 'gagne_1',
    source: 'Jonathan Gagné — Physics of Filter Coffee',
    rule: 'Higher pouring height increases bed turbulence and EY% by ~0.4% without changing grind size.',
    clickBias: 0,
    tempBias: 0,
  },
  {
    id: 'rao_1',
    source: 'Scott Rao — Everything But Espresso',
    rule: 'A gentle horizontal swirl after the final pour levels the coffee bed and prevents channeling.',
    clickBias: 0,
    tempBias: 0,
  },
];
