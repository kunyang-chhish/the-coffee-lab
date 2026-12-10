import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BUILTIN_BREW_METHODS, mapCustomRecipeToMethod } from './data/brewMethods';
import {
  ATLAS_COUNTRIES,
  PROCESSES,
  ROAST_LEVELS,
  SENSORY_TARGETS,
} from './data/coffeeAtlas';
import type {
  AppStep,
  AxleMode,
  BrewMethod,
  CalcMode,
  CompositionType,
  CustomRecipe,
  PaperType,
  PostBrewLogEntry,
} from './types/coffee';
import {
  formatClicksCompact,
  normalizeStandardClicks,
} from './utils/axleMode';
import {
  playChimePreview,
  playCountdownTick,
  playDrawdownCompleteChime,
  playPourStartChime,
  setHapticSoundEnabled,
  triggerHaptic,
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
import { PullToResetBar } from './components/PullToResetBar';
import { RecipeModal, type RecipeFormDefaults } from './components/RecipeModal';
import { SplashScreen } from './components/SplashScreen';
import { BrewTimerScreen } from './screens/BrewTimerScreen';
import { OriginScreen } from './screens/OriginScreen';
import { PostBrewLogScreen } from './screens/PostBrewLogScreen';
import { SensoryLabScreen } from './screens/SensoryLabScreen';

const STORAGE_KEY_RECIPES = 'the_coffee_lab_saved_recipes_v1';
const STORAGE_KEY_POST_BREW_LOG = 'the_coffee_lab_post_brew_log_v1';

type NavTarget = 'home' | AppStep;

const NAV_TARGET_LABEL: Record<NavTarget, string> = {
  home: 'Home',
  1: 'Origin',
  2: 'Calibrate',
  3: 'Brew',
  4: 'Log',
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [step, setStep] = useState<AppStep>(1);
  const [navHistory, setNavHistory] = useState<NavTarget[]>(['home']);
  const [resetNonce, setResetNonce] = useState(0);
  const [paperType, setPaperType] = useState<PaperType>('tabbed');
  const [axleMode, setAxleMode] = useState<AxleMode>('standard');
  const [composition, setComposition] = useState<CompositionType>('single');

  // Screen 1: Origin specification (all required fields must be selected to unlock Lab & Timer)
  const [countryAId, setCountryAId] = useState('');
  const [varietyAIds, setVarietyAIds] = useState<string[]>([]);
  const [customVarietyA, setCustomVarietyA] = useState('');
  const [processAId, setProcessAId] = useState('');
  const [varietalSheetOpen, setVarietalSheetOpen] = useState(false);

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

  const handleChangeAxleMode = useCallback((nextMode: AxleMode) => {
    setAxleMode(nextMode);
    if (nextMode === 'standard') {
      setClickOverride((prev) => (prev !== null ? Math.round(prev) : null));
    }
  }, []);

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

  useEffect(() => {
    setHapticSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // Keep screen awake whenever Brew Timer is actively running on Screen 3
  const wakeLockActive = useScreenWakeLock(timerRunning && step === 3);

  // Clean scroll to top when switching screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // Origin validation gate
  const isOriginComplete = useMemo(() => {
    const hasA = Boolean(countryAId && varietyAIds.length > 0 && processAId);
    const hasB =
      composition === 'single' ? true : Boolean(countryBId && varietyBId && processBId);
    return Boolean(hasA && hasB && roastId && targetId);
  }, [
    composition,
    countryAId,
    varietyAIds,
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
        varietyAIds,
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
      varietyAIds,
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

  // Timer interval tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  // Progressive Marimba Audio Chimes & Smooth Haptic Cues (Timer never auto-stops)
  useEffect(() => {
    if (!timerRunning || timerSchedule.length === 0) return;

    for (let i = 1; i < timerSchedule.length; i++) {
      const st = timerSchedule[i];
      const diff = st.startSec - elapsedSec;
      if (diff === 5 && lastCueRef.current !== `pre_${i}`) {
        lastCueRef.current = `pre_${i}`;
        triggerHaptic('stageCue');
      } else if (
        (diff === 3 || diff === 2 || diff === 1) &&
        lastCueRef.current !== `tick_${i}_${diff}`
      ) {
        lastCueRef.current = `tick_${i}_${diff}`;
        triggerHaptic('tick');
        if (soundEnabled) playCountdownTick();
      } else if (elapsedSec === st.startSec && lastCueRef.current !== `start_${i}`) {
        lastCueRef.current = `start_${i}`;
        triggerHaptic('stageCue');
        if (soundEnabled) playPourStartChime();
      }
    }

    if (elapsedSec === model.activeDrawdownSec && lastCueRef.current !== 'finish') {
      lastCueRef.current = 'finish';
      triggerHaptic('stageCue');
      if (soundEnabled) playDrawdownCompleteChime();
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
      setClickOverride(Math.max(15, Math.min(35, methodObj.fixedClicks ?? 21)));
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

  const navigateToStep = useCallback(
    (nextStep: AppStep) => {
      if (nextStep === step) return;
      setNavHistory((prev) => [...prev.slice(-19), step]);
      setStep(nextStep);
    },
    [step],
  );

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
    navigateToStep(2);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isOriginComplete, activeTarget, doseInput, showToast, navigateToStep]);

  const handleResetBrewTimer = useCallback(() => {
    setTimerRunning(false);
    setElapsedSec(0);
    lastCueRef.current = '';
  }, []);

  const handleEnterApp = useCallback(() => {
    setNavHistory(['home']);
    setStep(1);
    setShowSplash(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleReturnToHome = useCallback(() => {
    setTimerRunning(false);
    setElapsedSec(0);
    lastCueRef.current = '';
    setRecipeModalOpen(false);
    setNavHistory([]);
    setShowSplash(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const fallbackPrevTarget: NavTarget = step === 1 ? 'home' : ((step - 1) as AppStep);
  const previousNavTarget: NavTarget =
    navHistory.length > 0 ? navHistory[navHistory.length - 1] : fallbackPrevTarget;
  const backLabel = NAV_TARGET_LABEL[previousNavTarget];

  const handleGoBack = useCallback(() => {
    const target: NavTarget =
      navHistory.length > 0
        ? navHistory[navHistory.length - 1]
        : step === 1
          ? 'home'
          : ((step - 1) as AppStep);

    setNavHistory((prev) => prev.slice(0, -1));

    if (target === 'home') {
      handleReturnToHome();
      return;
    }

    if (step === 3 && target !== 3) {
      setTimerRunning(false);
    }
    setStep(target);
  }, [navHistory, step, handleReturnToHome]);

  const handlePullDownReset = useCallback(() => {
    // Stop and reset any active or paused timer to 0:00
    setTimerRunning(false);
    setElapsedSec(0);
    lastCueRef.current = '';

    // Reset all active Origin & Sensory Lab form fields back to clean blank/default values
    // (Preserves savedRecipes and postBrewLogs in localStorage)
    setPaperType('tabbed');
    setAxleMode('standard');
    setComposition('single');
    setCountryAId('');
    setVarietyAIds([]);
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
    setRatio(16.0);
    setDoseInput('18.0');
    setWaterInput('288');
    setYieldInput('252');
    setClickOverride(null);
    setTempOverride(null);
    setAgitationOverride(null);
    setDrawdownOverride(null);
    setFlavorSteering(0);
    setResetNonce((prev) => prev + 1);

    showToast('All fields reset to default');
  }, [showToast]);

  // Post-Brew Log Handlers
  const handleApplyDialIn = useCallback(
    (nextClicks: number, nextTemp: number, _summary: string) => {
      const clampedClicks = normalizeStandardClicks(nextClicks);
      const clampedTemp = Math.max(82, Math.min(100, Math.round(nextTemp)));
      setClickOverride(clampedClicks);
      setTempOverride(clampedTemp);
      showToast(
        `Applied to Lab: ${formatClicksCompact(clampedClicks, axleMode)} · ${clampedTemp}°C`,
      );
    },
    [axleMode, showToast],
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
          varietyAId: varietyAIds[0] ?? '',
          varietyAIds,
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
      varietyAIds,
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
        if (entry.setupSnapshot.varietyAIds && entry.setupSnapshot.varietyAIds.length > 0) {
          setVarietyAIds(entry.setupSnapshot.varietyAIds);
        } else if (entry.setupSnapshot.varietyAId) {
          setVarietyAIds([entry.setupSnapshot.varietyAId]);
        }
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
      const normalizedClicks = normalizeStandardClicks(entry.clicks);
      setRatio(clampedRatio);
      setClickOverride(axleMode === 'standard' ? Math.round(normalizedClicks) : normalizedClicks);
      setTempOverride(Math.max(82, Math.min(100, Math.round(entry.temp))));

      if (entry.dose > 0) {
        const w = Math.round(entry.dose * clampedRatio);
        const y = Math.max(10, Math.round(w - entry.dose * RETENTION_FACTOR));
        setCalcMode('dose');
        setDoseInput(String(entry.dose));
        setWaterInput(String(w));
        setYieldInput(String(y));
      }

      navigateToStep(2);
      showToast(
        `Loaded setup: ${formatClicksCompact(normalizedClicks, axleMode)} · ${entry.temp}°C · 1:${clampedRatio.toFixed(1)}`,
      );
    },
    [allMethods, axleMode, showToast, navigateToStep],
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
    navigateToStep(3);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isOriginComplete, isRecipeSelected, handleResetBrewTimer, showToast, navigateToStep]);

  const handleSelectHeaderStep = useCallback(
    (targetStep: AppStep) => {
      if (targetStep === step) return;
      if (targetStep === 1) {
        setTimerRunning(false);
        navigateToStep(1);
        return;
      }
      if (targetStep === 2) {
        setTimerRunning(false);
        if (step === 1 && isOriginComplete) {
          handleProceedToStudio();
        } else {
          navigateToStep(2);
        }
        return;
      }
      if (targetStep === 3) {
        navigateToStep(3);
        return;
      }
      if (targetStep === 4) {
        setTimerRunning(false);
        navigateToStep(4);
      }
    },
    [isOriginComplete, step, handleProceedToStudio, navigateToStep],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playChimePreview();
      return next;
    });
  }, []);

  const handleStartBrewTimer = useCallback(() => {
    triggerHaptic('timerStart');
    setTimerRunning(true);
    if (elapsedSec === 0) {
      if (soundEnabled) playPourStartChime();
    }
  }, [elapsedSec, soundEnabled]);

  const handlePauseBrewTimer = useCallback(() => {
    triggerHaptic('timerStart');
    setTimerRunning(false);
  }, []);

  const handleUserResetBrewTimer = useCallback(() => {
    triggerHaptic('timerStart');
    handleResetBrewTimer();
  }, [handleResetBrewTimer]);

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
      clicks: Math.max(15, Math.min(35, Number(recipe.clicks) || 21)),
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
              clicks: Math.max(15, Math.min(35, Number(item.clicks) || 21)),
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

  return (
    <>
    <AnimatePresence mode="wait" initial={false}>
      {showSplash ? (
        <SplashScreen key="welcome-home" onDismiss={handleEnterApp} />
      ) : (
        <motion.div
          key="app-workspace"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative min-h-[100dvh] bg-[#11100F] text-[#F5F2EE] selection:bg-[#C86D44]/30 selection:text-[#F5F2EE] overflow-x-clip pb-[calc(6.5rem+env(safe-area-inset-bottom))] phone-land:pb-[calc(5.25rem+env(safe-area-inset-bottom))]"
        >
      {/* Subtle Ambient Warm Terracotta Glow behind top hero workspace */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px] z-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% -10%, rgba(200,109,68,0.10) 0%, rgba(200,109,68,0.025) 48%, rgba(17,16,15,0) 78%)',
        }}
      />

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Compact Top Header (tapping logo returns to Home screen from any tab) */}
      <Header
        paperType={paperType}
        onChangePaperType={setPaperType}
        axleMode={axleMode}
        onChangeAxleMode={handleChangeAxleMode}
        onGoHome={handleReturnToHome}
      />

      {/* Main 4-Tab Workspace with Fluid Motion Transitions */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 landscape-shell-container pt-4 sm:pt-5 phone-land:pt-3">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step-origin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <OriginScreen
                composition={composition}
                onChangeComposition={setComposition}
                blendSplitA={blendSplitA}
                onChangeBlendSplitA={setBlendSplitA}
                countryAId={countryAId}
                onChangeCountryA={setCountryAId}
                varietyAIds={varietyAIds}
                onChangeVarietyAIds={setVarietyAIds}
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
                onVarietalSheetOpenChange={setVarietalSheetOpen}
              />
            </motion.div>
          ) : step === 2 ? (
            <motion.div
              key="step-lab"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <SensoryLabScreen
                onBack={handleGoBack}
                backLabel={backLabel}
                axleMode={axleMode}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <BrewTimerScreen
                axleMode={axleMode}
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
                onPause={handlePauseBrewTimer}
                onReset={handleUserResetBrewTimer}
                onJumpToStep={(idx, startSec) => {
                  setElapsedSec(startSec);
                  lastCueRef.current = `start_${idx}`;
                }}
                onBackToLab={handleGoBack}
                backLabel={backLabel}
                onOpenPostBrewLog={() => handleSelectHeaderStep(4)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="step-post-brew-log"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <PostBrewLogScreen
                axleMode={axleMode}
                resetNonce={resetNonce}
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
                onBackToTimer={handleGoBack}
                backLabel={backLabel}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

          {/* Custom Recipe Creator / Editor Modal */}
          <RecipeModal
            isOpen={recipeModalOpen}
            axleMode={axleMode}
            defaults={recipeModalDefaults}
            onClose={() => setRecipeModalOpen(false)}
            onSave={handleSaveRecipe}
          />
        </motion.div>
      )}
    </AnimatePresence>

    {/* Global Toast Notification (visible on every screen) */}
    <AnimatePresence>
      {statusBanner && (
        <motion.div
          key="toast"
          role="status"
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-24 right-4 z-50 lab-card border-[#E86F3A]/60 text-zinc-100 px-4 py-2.5 rounded-xl shadow-[0_0_25px_rgba(232,111,58,0.22)] flex items-center gap-2 text-xs font-medium"
        >
          <span className="text-[#E86F3A] font-mono">●</span>
          <span>{statusBanner}</span>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Pull-Down-to-Reset Top Indicator (portaled to document.body, active on every screen) */}
    <PullToResetBar enabled={!recipeModalOpen && !varietalSheetOpen} onReset={handlePullDownReset} />

    {/* Persistent Floating Bottom Navigation Dock (portaled to document.body outside animated containers) */}
    {!showSplash && <BottomNavDock step={step} onSelectStep={handleSelectHeaderStep} />}
    </>
  );
}
