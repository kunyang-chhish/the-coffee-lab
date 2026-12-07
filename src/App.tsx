import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BUILTIN_BREW_METHODS, mapCustomRecipeToMethod } from './data/brewMethods';
import {
  ATLAS_COUNTRIES,
  PROCESSES,
  ROAST_LEVELS,
  SENSORY_TARGETS,
  VARIETIES,
} from './data/coffeeAtlas';
import type {
  AppStep,
  BrewMethod,
  CalcMode,
  CompositionType,
  CustomRecipe,
  PaperType,
  PostBrewLogEntry,
} from './types/coffee';
import {
  playChimePreview,
  playCountdownTick,
  playDrawdownCompleteChime,
  playPourStartChime,
  triggerHaptics,
  useScreenWakeLock,
} from './utils/audioAndWakeLock';
import {
  RETENTION_FACTOR,
  buildTimerSchedule,
  computeBrewMath,
  computeCompositeBean,
  computeExtractionModel,
} from './utils/extractionPhysics';
import { BottomNavDock } from './components/BottomNavDock';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { PostBrewDraftPayload } from './components/PostBrewLogCard';
import { RecipeModal, type RecipeFormDefaults } from './components/RecipeModal';
import { SplashScreen } from './components/SplashScreen';
import { BrewTimerScreen } from './screens/BrewTimerScreen';
import { OriginScreen } from './screens/OriginScreen';
import { PostBrewLogScreen } from './screens/PostBrewLogScreen';
import { SensoryLabScreen } from './screens/SensoryLabScreen';

const STORAGE_KEY_RECIPES = 'the_coffee_lab_saved_recipes_v1';
const STORAGE_KEY_POST_BREW_LOG = 'the_coffee_lab_post_brew_log_v1';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [step, setStep] = useState<AppStep>(1);
  const [paperType, setPaperType] = useState<PaperType>('untabbed');
  const [composition, setComposition] = useState<CompositionType>('single');

  // Screen 1: Origin specification (all required fields must be selected to unlock Lab & Timer)
  const [countryAId, setCountryAId] = useState('');
  const [varietyAId, setVarietyAId] = useState('');
  const [customVarietyA, setCustomVarietyA] = useState('');
  const [processAId, setProcessAId] = useState('');

  const [countryBId, setCountryBId] = useState('');
  const [varietyBId, setVarietyBId] = useState('');
  const [customVarietyB, setCustomVarietyB] = useState('');
  const [processBId, setProcessBId] = useState('');
  const [blendSplitA, setBlendSplitA] = useState(50);

  const [roastId, setRoastId] = useState('');
  const [targetId, setTargetId] = useState('');

  // Screen 2: Sensory Lab state
  const [brewMethodId, setBrewMethodId] = useState('');
  const [calcMode, setCalcMode] = useState<CalcMode>('dose');
  const [ratio, setRatio] = useState(16.5);
  const [doseInput, setDoseInput] = useState('18');
  const [waterInput, setWaterInput] = useState('297');
  const [yieldInput, setYieldInput] = useState('261');

  const [clickOverride, setClickOverride] = useState<number | null>(null);
  const [tempOverride, setTempOverride] = useState<number | null>(null);
  const [agitationOverride, setAgitationOverride] = useState<number | null>(null);
  const [drawdownOverride, setDrawdownOverride] = useState<number | null>(null);
  const [flavorSteering, setFlavorSteering] = useState(0);

  // Persisted Custom Recipes
  const [savedRecipes, setSavedRecipes] = useState<CustomRecipe[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_RECIPES);
      return raw ? (JSON.parse(raw) as CustomRecipe[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RECIPES, JSON.stringify(savedRecipes));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedRecipes]);

  const [recipeModalDefaults, setRecipeModalDefaults] = useState<RecipeFormDefaults | null>(null);
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);

  // Persisted Post-Brew Log Journal
  const [postBrewLogs, setPostBrewLogs] = useState<PostBrewLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_POST_BREW_LOG);
      return raw ? (JSON.parse(raw) as PostBrewLogEntry[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_POST_BREW_LOG, JSON.stringify(postBrewLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [postBrewLogs]);

  // Toast notifications
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusBanner(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusBanner(null);
    }, 2800);
  }, []);

  // Screen 3: Brew Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const lastCueRef = useRef('');

  // Keep screen awake whenever Brew Timer is actively running on Screen 3
  const wakeLockActive = useScreenWakeLock(timerRunning && step === 3);

  // Clean scroll to top when switching screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // Origin validation gate
  const isOriginComplete = useMemo(() => {
    const hasA = Boolean(countryAId && varietyAId && processAId);
    const hasB =
      composition === 'single' ? true : Boolean(countryBId && varietyBId && processBId);
    return Boolean(hasA && hasB && roastId && targetId);
  }, [
    composition,
    countryAId,
    varietyAId,
    processAId,
    countryBId,
    varietyBId,
    processBId,
    roastId,
    targetId,
  ]);

  // Atlas entity lookups
  const selectedCountryA = useMemo(
    () => ATLAS_COUNTRIES.find((c) => c.id === countryAId) || null,
    [countryAId],
  );
  const selectedCountryB = useMemo(
    () => ATLAS_COUNTRIES.find((c) => c.id === countryBId) || null,
    [countryBId],
  );
  const countryA = selectedCountryA || ATLAS_COUNTRIES[0];
  const countryB = selectedCountryB || ATLAS_COUNTRIES[1];
  const varietyA = useMemo(
    () => VARIETIES.find((v) => v.id === varietyAId) || VARIETIES[0],
    [varietyAId],
  );
  const varietyB = useMemo(
    () => VARIETIES.find((v) => v.id === varietyBId) || VARIETIES[0],
    [varietyBId],
  );
  const processA = useMemo(
    () => PROCESSES.find((p) => p.id === processAId) || PROCESSES[0],
    [processAId],
  );
  const processB = useMemo(
    () => PROCESSES.find((p) => p.id === processBId) || PROCESSES[0],
    [processBId],
  );
  const activeRoast = useMemo(
    () => ROAST_LEVELS.find((r) => r.id === roastId) || ROAST_LEVELS[0],
    [roastId],
  );
  const activeTarget = useMemo(
    () => SENSORY_TARGETS.find((t) => t.id === targetId) || SENSORY_TARGETS[0],
    [targetId],
  );

  // Built-in + Custom Brew Methods
  const allMethods = useMemo(
    () => [...BUILTIN_BREW_METHODS, ...savedRecipes.map(mapCustomRecipeToMethod)],
    [savedRecipes],
  );
  const selectedMethod = useMemo(
    () => allMethods.find((m) => m.id === brewMethodId) ?? null,
    [allMethods, brewMethodId],
  );
  const isRecipeSelected = Boolean(selectedMethod);
  const activeMethod = selectedMethod || BUILTIN_BREW_METHODS[0];

  // Composite Bean + Gravimetric Math + Extraction Physics
  const compositeBean = useMemo(
    () =>
      computeCompositeBean({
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
      }),
    [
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
    ],
  );

  const brewMath = useMemo(
    () =>
      computeBrewMath({
        calcMode,
        doseInput,
        waterInput,
        yieldInput,
        ratio,
      }),
    [calcMode, doseInput, waterInput, yieldInput, ratio],
  );

  const model = useMemo(
    () =>
      computeExtractionModel({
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
        customNotes: [],
        paperType,
      }),
    [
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
      paperType,
    ],
  );

  // Brew Timer Schedule
  const timerSchedule = useMemo(
    () => buildTimerSchedule(model.pours, model.activeDrawdownSec),
    [model.pours, model.activeDrawdownSec],
  );

  const activeTimerStageIdx = useMemo(() => {
    if (timerSchedule.length === 0) return 0;
    let current = 0;
    for (let i = 0; i < timerSchedule.length; i++) {
      if (elapsedSec >= timerSchedule[i].startSec) {
        current = i;
      }
    }
    return current;
  }, [timerSchedule, elapsedSec]);

  const activeTimerStage = timerSchedule[activeTimerStageIdx] || null;
  const nextTimerStage = timerSchedule[activeTimerStageIdx + 1] || null;
  const isDrawdownFinished =
    isOriginComplete &&
    isRecipeSelected &&
    model.activeDrawdownSec > 0 &&
    elapsedSec >= model.activeDrawdownSec;

  // Timer interval tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  // Progressive Marimba Audio Chimes & Haptic Vibration Cues (Timer never auto-stops)
  useEffect(() => {
    if (!timerRunning || timerSchedule.length === 0) return;

    for (let i = 1; i < timerSchedule.length; i++) {
      const st = timerSchedule[i];
      const diff = st.startSec - elapsedSec;
      if (
        (diff === 3 || diff === 2 || diff === 1) &&
        lastCueRef.current !== `tick_${i}_${diff}`
      ) {
        lastCueRef.current = `tick_${i}_${diff}`;
        if (soundEnabled) playCountdownTick();
      } else if (elapsedSec === st.startSec && lastCueRef.current !== `start_${i}`) {
        lastCueRef.current = `start_${i}`;
        if (soundEnabled) playPourStartChime();
        triggerHaptics(200);
      }
    }

    if (elapsedSec === model.activeDrawdownSec && lastCueRef.current !== 'finish') {
      lastCueRef.current = 'finish';
      if (soundEnabled) playDrawdownCompleteChime();
      triggerHaptics([220, 120, 220, 120, 320]);
    }
  }, [elapsedSec, timerRunning, timerSchedule, model.activeDrawdownSec, soundEnabled]);

  // Handlers
  const applyRatioChange = useCallback((newRatioRaw: number) => {
    const clamped = Math.max(12.0, Math.min(20.0, Number(newRatioRaw.toFixed(1))));
    setRatio(clamped);
  }, []);

  const stepDose = useCallback(
    (delta: number) => {
      setCalcMode('dose');
      const next = Math.max(5, Math.min(60, Number((brewMath.dose + delta).toFixed(1))));
      setDoseInput(String(next));
    },
    [brewMath.dose],
  );

  const stepWater = useCallback(
    (delta: number) => {
      setCalcMode('water');
      const next = Math.max(50, Math.min(1200, Math.round(brewMath.totalWater + delta)));
      setWaterInput(String(next));
    },
    [brewMath.totalWater],
  );

  const stepYield = useCallback(
    (delta: number) => {
      setCalcMode('yield');
      const next = Math.max(30, Math.min(1000, Math.round(brewMath.beverageYield + delta)));
      setYieldInput(String(next));
    },
    [brewMath.beverageYield],
  );

  const handleSelectMethod = useCallback((methodObj: BrewMethod) => {
    setBrewMethodId(methodObj.id);
    if (methodObj.isCustom) {
      setRatio(methodObj.fixedRatio ?? 16.0);
      setClickOverride(Math.max(15, Math.min(32, methodObj.fixedClicks ?? 21)));
      setTempOverride(methodObj.fixedTemp ?? 94);
      setAgitationOverride(methodObj.defaultAgitation);
      setDrawdownOverride(methodObj.baseDrawdownSec);
    } else {
      setClickOverride(null);
      setTempOverride(null);
      setAgitationOverride(null);
      setDrawdownOverride(null);
    }
  }, []);

  const handleProceedToStudio = useCallback(() => {
    if (!isOriginComplete) {
      showToast('Please select all Origin fields first');
      return;
    }
    const solvedDefaultRatio =
      activeTarget.targetEY / activeTarget.targetTDS + RETENTION_FACTOR;
    const recRatio = Math.min(19.5, Math.max(12.5, Number(solvedDefaultRatio.toFixed(1))));
    setRatio(recRatio);
    setFlavorSteering(activeTarget.flavorBiasDefault);
    setClickOverride(null);
    setTempOverride(null);
    setAgitationOverride(null);
    setDrawdownOverride(null);

    const currentDose = Math.max(5, Math.min(60, parseFloat(doseInput) || 18));
    const w = Math.round(currentDose * recRatio);
    const y = Math.max(10, Math.round(w - currentDose * RETENTION_FACTOR));
    setDoseInput(String(currentDose));
    setWaterInput(String(w));
    setYieldInput(String(y));

    setTimerRunning(false);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isOriginComplete, activeTarget, doseInput, showToast]);

  const handleResetBrewTimer = useCallback(() => {
    setTimerRunning(false);
    setElapsedSec(0);
    lastCueRef.current = '';
  }, []);

  const handleResetToHome = useCallback(() => {
    setTimerRunning(false);
    setElapsedSec(0);
    lastCueRef.current = '';
    setSoundEnabled(true);

    setPaperType('untabbed');
    setComposition('single');
    setCountryAId('');
    setVarietyAId('');
    setCustomVarietyA('');
    setProcessAId('');
    setCountryBId('');
    setVarietyBId('');
    setCustomVarietyB('');
    setProcessBId('');
    setBlendSplitA(50);
    setRoastId('');
    setTargetId('');

    setBrewMethodId('');
    setCalcMode('dose');
    setRatio(16.5);
    setDoseInput('18');
    setWaterInput('297');
    setYieldInput('261');
    setClickOverride(null);
    setTempOverride(null);
    setAgitationOverride(null);
    setDrawdownOverride(null);
    setFlavorSteering(0);

    setRecipeModalOpen(false);
    setRecipeModalDefaults(null);

    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Session reset');
  }, [showToast]);

  // Post-Brew Log Handlers
  const handleApplyDialIn = useCallback(
    (nextClicks: number, nextTemp: number, _summary: string) => {
      const clampedClicks = Math.max(15, Math.min(32, Math.round(nextClicks)));
      const clampedTemp = Math.max(82, Math.min(100, Math.round(nextTemp)));
      setClickOverride(clampedClicks);
      setTempOverride(clampedTemp);
      showToast(`Applied to Lab: ${clampedClicks} clicks · ${clampedTemp}°C`);
    },
    [showToast],
  );

  const handleSavePostBrewLog = useCallback(
    (draft: PostBrewDraftPayload) => {
      const originLabel =
        composition === 'blend'
          ? `${countryA.name} (${blendSplitA}%) × ${countryB.name} (${100 - blendSplitA}%)`
          : countryA.name;
      const processLabel =
        composition === 'blend' ? `${processA.name} / ${processB.name}` : processA.name;

      const entry: PostBrewLogEntry = {
        id: `brew_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
        beanTitle: compositeBean.title,
        origin: originLabel,
        process: processLabel,
        roast: activeRoast.name,
        methodId: activeMethod.id,
        methodName: activeMethod.name,
        dose: brewMath.dose,
        totalWater: brewMath.totalWater,
        beverageYield: brewMath.beverageYield,
        clicks: model.activeClicks,
        temp: model.activeTemp,
        ratio: brewMath.ratio,
        predictedEY: Number(model.estimatedEY.toFixed(1)),
        predictedTDS: Number(model.estimatedTDS.toFixed(2)),
        targetDrawdownSec: model.activeDrawdownSec,
        actualDrawdownSec: draft.actualDrawdownSec,
        diagnosis: draft.diagnosis,
        tags: draft.tags,
        notes: draft.notes,
        setupSnapshot: {
          composition,
          countryAId,
          varietyAId,
          processAId,
          roastId,
          targetId,
          paperType,
        },
      };

      setPostBrewLogs((prev) => [entry, ...prev]);
    },
    [
      composition,
      countryA.name,
      countryB.name,
      blendSplitA,
      processA.name,
      processB.name,
      compositeBean.title,
      activeRoast.name,
      activeMethod.id,
      activeMethod.name,
      brewMath.dose,
      brewMath.totalWater,
      brewMath.beverageYield,
      brewMath.ratio,
      model.activeClicks,
      model.activeTemp,
      model.estimatedEY,
      model.estimatedTDS,
      model.activeDrawdownSec,
      countryAId,
      varietyAId,
      processAId,
      roastId,
      targetId,
      paperType,
    ],
  );

  const handleLoadLogSetup = useCallback(
    (entry: PostBrewLogEntry) => {
      setTimerRunning(false);

      // Restore origin snapshot if present so Sensory Lab always unlocks cleanly
      if (entry.setupSnapshot) {
        setComposition(entry.setupSnapshot.composition);
        if (entry.setupSnapshot.countryAId) setCountryAId(entry.setupSnapshot.countryAId);
        if (entry.setupSnapshot.varietyAId) setVarietyAId(entry.setupSnapshot.varietyAId);
        if (entry.setupSnapshot.processAId) setProcessAId(entry.setupSnapshot.processAId);
        if (entry.setupSnapshot.roastId) setRoastId(entry.setupSnapshot.roastId);
        if (entry.setupSnapshot.targetId) setTargetId(entry.setupSnapshot.targetId);
        if (entry.setupSnapshot.paperType) setPaperType(entry.setupSnapshot.paperType);
      }

      const matchedMethod = allMethods.find((m) => m.id === entry.methodId);
      if (matchedMethod) {
        setBrewMethodId(matchedMethod.id);
      }

      const clampedRatio = Math.max(12.0, Math.min(20.0, Number(entry.ratio.toFixed(1))));
      setRatio(clampedRatio);
      setClickOverride(Math.max(15, Math.min(32, Math.round(entry.clicks))));
      setTempOverride(Math.max(82, Math.min(100, Math.round(entry.temp))));

      if (entry.dose > 0) {
        const w = Math.round(entry.dose * clampedRatio);
        const y = Math.max(10, Math.round(w - entry.dose * RETENTION_FACTOR));
        setCalcMode('dose');
        setDoseInput(String(entry.dose));
        setWaterInput(String(w));
        setYieldInput(String(y));
      }

      setStep(2);
      showToast(`Loaded setup: ${entry.clicks}c · ${entry.temp}°C · 1:${clampedRatio.toFixed(1)}`);
    },
    [allMethods, showToast],
  );

  const handleDeleteLogEntry = useCallback((id: string) => {
    setPostBrewLogs((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleExportPostBrewLogJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(postBrewLogs, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-coffee-lab-post-brew-log.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [postBrewLogs]);

  const handleLaunchBrewTimer = useCallback(() => {
    if (!isOriginComplete) {
      showToast('Complete all Origin fields first');
      return;
    }
    if (!isRecipeSelected) {
      showToast('Select a brew recipe first');
      return;
    }
    handleResetBrewTimer();
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isOriginComplete, isRecipeSelected, handleResetBrewTimer, showToast]);

  const handleSelectHeaderStep = useCallback(
    (targetStep: AppStep) => {
      if (targetStep === 1) {
        setTimerRunning(false);
        setStep(1);
        return;
      }
      if (!isOriginComplete) {
        showToast('Complete all Origin fields first');
        return;
      }
      if (targetStep === 2) {
        setTimerRunning(false);
        if (step === 1) {
          handleProceedToStudio();
        } else {
          setStep(2);
        }
        return;
      }
      if (targetStep === 3) {
        if (!isRecipeSelected) {
          showToast('Select a brew recipe first');
          return;
        }
        setStep(3);
        return;
      }
      if (targetStep === 4) {
        setTimerRunning(false);
        setStep(4);
      }
    },
    [
      isOriginComplete,
      isRecipeSelected,
      step,
      handleProceedToStudio,
      showToast,
    ],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playChimePreview();
      return next;
    });
  }, []);

  const handleStartBrewTimer = useCallback(() => {
    setTimerRunning(true);
    if (elapsedSec === 0) {
      if (soundEnabled) playPourStartChime();
      triggerHaptics(200);
    }
  }, [elapsedSec, soundEnabled]);

  // Custom Recipe CRUD & JSON Import/Export
  const openSaveCurrentRecipeModal = useCallback(() => {
    const totalW = Math.max(1, brewMath.totalWater);
    setRecipeModalDefaults({
      id: null,
      name: `${countryA.name} ${activeTarget.name}`,
      author: 'Personal',
      notes: `${compositeBean.title} · ${activeRoast.name}`,
      clicks: model.activeClicks,
      temp: model.activeTemp,
      ratio: brewMath.ratio,
      agitation: model.activeAgitation,
      drawdownSec: model.activeDrawdownSec,
      steps: model.pours.map((p) => ({
        time: p.time,
        label: p.label,
        pct: Math.round((p.add / totalW) * 100),
        action: p.action,
      })),
    });
    setRecipeModalOpen(true);
  }, [brewMath, countryA.name, activeTarget.name, compositeBean.title, activeRoast.name, model]);

  const openEditRecipeModal = useCallback((recipe: CustomRecipe) => {
    setRecipeModalDefaults({
      id: recipe.id,
      name: recipe.name,
      author: recipe.author || 'Personal',
      notes: recipe.notes || '',
      clicks: Math.max(15, Math.min(32, Number(recipe.clicks) || 21)),
      temp: recipe.temp || 94,
      ratio: recipe.ratio || 16.0,
      agitation: recipe.agitation || 60,
      drawdownSec: recipe.drawdownSec || 180,
      steps: recipe.steps?.length
        ? recipe.steps
        : [{ time: '0:00', label: 'Bloom', pct: 20, action: 'Bloom and swirl' }],
    });
    setRecipeModalOpen(true);
  }, []);

  const handleSaveRecipe = useCallback(
    (payload: CustomRecipe) => {
      setSavedRecipes((prev) => [payload, ...prev.filter((item) => item.id !== payload.id)]);
      showToast(`Saved "${payload.name}"`);
      setRecipeModalOpen(false);
      setBrewMethodId(payload.id);
      setClickOverride(payload.clicks);
      setTempOverride(payload.temp);
      setRatio(payload.ratio);
      setAgitationOverride(payload.agitation);
      setDrawdownOverride(payload.drawdownSec);
    },
    [showToast],
  );

  const handleDeleteSavedRecipe = useCallback(
    (recipeId: string, recipeName: string) => {
      setSavedRecipes((prev) => prev.filter((r) => r.id !== recipeId));
      showToast(`Deleted "${recipeName}"`);
      if (brewMethodId === recipeId) {
        setBrewMethodId('');
      }
    },
    [brewMethodId, showToast],
  );

  const handleExportRecipesJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(savedRecipes, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-coffee-lab-recipes.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported JSON backup');
  }, [savedRecipes, showToast]);

  const handleImportRecipesJson = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.target?.result || '[]'));
          if (Array.isArray(parsed)) {
            const stamped: CustomRecipe[] = parsed.map((item, i) => ({
              id: item.id || `imported_${Date.now()}_${i}`,
              name: String(item.name || `Imported Recipe ${i + 1}`),
              author: String(item.author || 'Imported'),
              notes: String(item.notes || ''),
              clicks: Math.max(15, Math.min(32, Number(item.clicks) || 21)),
              temp: Math.max(82, Math.min(100, Number(item.temp) || 94)),
              ratio: Math.max(12, Math.min(20, Number(item.ratio) || 16.0)),
              agitation: Math.max(10, Math.min(100, Number(item.agitation) || 60)),
              drawdownSec: Math.max(90, Math.min(360, Number(item.drawdownSec) || 180)),
              steps: Array.isArray(item.steps) ? item.steps : [],
              createdAt: Date.now(),
            }));
            setSavedRecipes((prev) => [...stamped, ...prev]);
            showToast(`Imported ${stamped.length} recipe(s)`);
          } else {
            showToast('Invalid JSON format');
          }
        } catch {
          showToast('Invalid JSON file');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [showToast],
  );

  if (showSplash) {
    return <SplashScreen onDismiss={() => setShowSplash(false)} />;
  }

  const isFocusBrewMode = step === 3 && timerRunning && !isDrawdownFinished;

  return (
    <div
      className={`relative min-h-screen bg-[#070709] text-zinc-100 selection:bg-[#E86F3A]/30 selection:text-[#FF9466] overflow-x-clip ${
        isFocusBrewMode ? 'pb-8' : 'pb-28'
      }`}
    >
      {/* Subtle Ambient Radial Terracotta Glow behind top hero workspace */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] z-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% -10%, rgba(232,111,58,0.13) 0%, rgba(232,111,58,0.03) 48%, rgba(7,7,9,0) 78%)',
        }}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {statusBanner && (
          <motion.div
            key="toast"
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed ${
              isFocusBrewMode ? 'bottom-5' : 'bottom-24'
            } right-4 z-50 lab-card border-[#E86F3A]/60 text-zinc-100 px-4 py-2.5 rounded-xl shadow-[0_0_25px_rgba(232,111,58,0.22)] flex items-center gap-2 text-xs font-medium`}
          >
            <span className="text-[#E86F3A] font-mono">●</span>
            <span>{statusBanner}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Compact Top Header (always accessible so clicking logo resets from any screen) */}
      <Header
        paperType={paperType}
        onChangePaperType={setPaperType}
        onGoHome={handleResetToHome}
      />

      {/* Main 3-Step Workspace with Fluid Motion Transitions */}
      <main
        className={`relative z-10 max-w-5xl mx-auto px-4 sm:px-6 ${
          isFocusBrewMode ? 'pt-4 sm:pt-6' : 'pt-5 sm:pt-6'
        }`}
      >
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step-origin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <OriginScreen
                composition={composition}
                onChangeComposition={setComposition}
                blendSplitA={blendSplitA}
                onChangeBlendSplitA={setBlendSplitA}
                countryAId={countryAId}
                onChangeCountryA={setCountryAId}
                varietyAId={varietyAId}
                onChangeVarietyA={setVarietyAId}
                customVarietyA={customVarietyA}
                onChangeCustomVarietyA={setCustomVarietyA}
                processAId={processAId}
                onChangeProcessA={setProcessAId}
                countryBId={countryBId}
                onChangeCountryB={setCountryBId}
                varietyBId={varietyBId}
                onChangeVarietyB={setVarietyBId}
                customVarietyB={customVarietyB}
                onChangeCustomVarietyB={setCustomVarietyB}
                processBId={processBId}
                onChangeProcessB={setProcessBId}
                roastId={roastId}
                onChangeRoast={setRoastId}
                targetId={targetId}
                onChangeTarget={setTargetId}
                selectedCountryA={selectedCountryA}
                selectedCountryB={selectedCountryB}
                isOriginComplete={isOriginComplete}
                onContinue={handleProceedToStudio}
              />
            </motion.div>
          ) : step === 2 ? (
            <motion.div
              key="step-lab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <SensoryLabScreen
                compositeBean={compositeBean}
                activeRoast={activeRoast}
                activeTarget={activeTarget}
                activeMethod={activeMethod}
                allMethods={allMethods}
                brewMethodId={brewMethodId}
                isRecipeSelected={isRecipeSelected}
                savedRecipes={savedRecipes}
                onSelectMethod={handleSelectMethod}
                onOpenNewRecipeModal={openSaveCurrentRecipeModal}
                onOpenEditRecipeModal={openEditRecipeModal}
                onDeleteSavedRecipe={handleDeleteSavedRecipe}
                onExportRecipesJson={handleExportRecipesJson}
                onImportRecipesJson={handleImportRecipesJson}
                calcMode={calcMode}
                onChangeCalcMode={setCalcMode}
                doseInput={doseInput}
                onChangeDoseInput={setDoseInput}
                waterInput={waterInput}
                onChangeWaterInput={setWaterInput}
                yieldInput={yieldInput}
                onChangeYieldInput={setYieldInput}
                brewMath={brewMath}
                onApplyRatioChange={applyRatioChange}
                onStepDose={stepDose}
                onStepWater={stepWater}
                onStepYield={stepYield}
                model={model}
                clickOverride={clickOverride}
                onChangeClickOverride={setClickOverride}
                tempOverride={tempOverride}
                onChangeTempOverride={setTempOverride}
                agitationOverride={agitationOverride}
                onChangeAgitationOverride={setAgitationOverride}
                drawdownOverride={drawdownOverride}
                onChangeDrawdownOverride={setDrawdownOverride}
                flavorSteering={flavorSteering}
                onChangeFlavorSteering={setFlavorSteering}
                paperType={paperType}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                onLaunchBrewTimer={handleLaunchBrewTimer}
              />
            </motion.div>
          ) : step === 3 ? (
            <motion.div
              key="step-timer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <BrewTimerScreen
                activeMethod={activeMethod}
                compositeBean={compositeBean}
                brewMath={brewMath}
                model={model}
                timerSchedule={timerSchedule}
                activeTimerStageIdx={activeTimerStageIdx}
                activeTimerStage={activeTimerStage}
                nextTimerStage={nextTimerStage}
                elapsedSec={elapsedSec}
                timerRunning={timerRunning}
                soundEnabled={soundEnabled}
                wakeLockActive={wakeLockActive}
                onToggleSound={handleToggleSound}
                onStartOrResume={handleStartBrewTimer}
                onPause={() => setTimerRunning(false)}
                onReset={handleResetBrewTimer}
                onJumpToStep={(idx, startSec) => {
                  setElapsedSec(startSec);
                  lastCueRef.current = `start_${idx}`;
                }}
                onBackToLab={() => {
                  setTimerRunning(false);
                  setStep(2);
                }}
                onOpenPostBrewLog={() => handleSelectHeaderStep(4)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="step-post-brew-log"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <PostBrewLogScreen
                elapsedSec={elapsedSec}
                activeMethod={activeMethod}
                compositeBean={compositeBean}
                brewMath={brewMath}
                model={model}
                entries={postBrewLogs}
                onApplyDialIn={handleApplyDialIn}
                onSaveLogEntry={handleSavePostBrewLog}
                onLoadSetup={handleLoadLogSetup}
                onDeleteEntry={handleDeleteLogEntry}
                onExportJson={handleExportPostBrewLogJson}
                onBackToTimer={() => setStep(3)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Frosted-Glass Bottom Navigation Dock */}
      <BottomNavDock
        step={step}
        isOriginComplete={isOriginComplete}
        isRecipeSelected={isRecipeSelected}
        hidden={isFocusBrewMode}
        onSelectStep={handleSelectHeaderStep}
      />

      {/* Custom Recipe Creator / Editor Modal */}
      <RecipeModal
        isOpen={recipeModalOpen}
        defaults={recipeModalDefaults}
        onClose={() => setRecipeModalOpen(false)}
        onSave={handleSaveRecipe}
      />
    </div>
  );
}
