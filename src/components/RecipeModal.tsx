import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AxleMode, CustomRecipe, CustomRecipeStep } from '../types/coffee';
import { MASAI_RED_TEXT_STYLE, fromDisplayClicks, toDisplayClicks } from '../utils/axleMode';
import { triggerHaptic } from '../utils/audioAndWakeLock';

export interface RecipeFormDefaults {
  id: string | null;
  name: string;
  author: string;
  notes: string;
  clicks: number;
  temp: number;
  ratio: number;
  agitation: number;
  drawdownSec: number;
  steps: CustomRecipeStep[];
}

interface RecipeModalProps {
  isOpen: boolean;
  axleMode: AxleMode;
  defaults: RecipeFormDefaults | null;
  onClose: () => void;
  onSave: (recipe: CustomRecipe) => void;
}

export const RecipeModal: React.FC<RecipeModalProps> = ({
  isOpen,
  axleMode,
  defaults,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('Personal');
  const [notes, setNotes] = useState('');
  const [clicks, setClicks] = useState(25);
  const [temp, setTemp] = useState(94);
  const [ratio, setRatio] = useState(16.2);
  const [agitation, setAgitation] = useState(60);
  const [drawdownSec, setDrawdownSec] = useState(180);
  const [steps, setSteps] = useState<CustomRecipeStep[]>([]);

  useEffect(() => {
    if (isOpen && defaults) {
      setName(defaults.name);
      setAuthor(defaults.author);
      setNotes(defaults.notes);
      setClicks(toDisplayClicks(defaults.clicks, axleMode));
      setTemp(defaults.temp);
      setRatio(defaults.ratio);
      setAgitation(defaults.agitation);
      setDrawdownSec(defaults.drawdownSec);
      setSteps(
        defaults.steps.length > 0
          ? defaults.steps.map((s) => ({ ...s }))
          : [{ time: '0:00', label: 'Bloom', pct: 20, action: 'Bloom and swirl' }],
      );
    }
  }, [isOpen, defaults, axleMode]);

  const totalStepPct = useMemo(
    () => steps.reduce((sum, s) => sum + (Number(s.pct) || 0), 0),
    [steps],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!defaults || !name.trim()) return;
    triggerHaptic('toggle');
    const recipeId = defaults.id || `custom_${Date.now()}`;
    onSave({
      id: recipeId,
      name: name.trim(),
      author: author.trim() || 'Personal',
      notes: notes.trim(),
      clicks: fromDisplayClicks(Number(clicks) || (axleMode === 'redclix' ? 42 : 21), axleMode),
      temp: Math.max(82, Math.min(100, Number(temp) || 94)),
      ratio: Math.max(12, Math.min(20, Number(ratio) || 16.0)),
      agitation: Math.max(10, Math.min(100, Number(agitation) || 60)),
      drawdownSec: Math.max(90, Math.min(360, Number(drawdownSec) || 180)),
      steps,
      createdAt: Date.now(),
    });
  };

  return (
    <AnimatePresence>
      {isOpen && defaults && (
        <motion.div
          key="recipe-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            key="recipe-modal-panel"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className="w-full max-w-xl lab-card rounded-2xl p-5 sm:p-6 space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-zinc-100">
                {defaults.id ? 'Edit Recipe' : 'Save Custom Recipe'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-zinc-400 hover:text-zinc-100 text-xs px-1.5 py-1"
              >
                ✕
              </button>
            </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Recipe Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full scale-bezel border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-[#E86F3A]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Tag / Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full scale-bezel border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-[#E86F3A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional tasting or technique summary"
              className="w-full scale-bezel border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-[#E86F3A]"
            />
          </div>

          <div className="grid grid-cols-5 gap-2">
            <div>
              <label
                className={`block text-[10px] font-mono mb-1 ${
                  axleMode === 'redclix' ? 'font-semibold' : 'text-zinc-400'
                }`}
                style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
              >
                {axleMode === 'redclix' ? 'Red Clix' : 'Clicks'}
              </label>
              <input
                type="number"
                min={axleMode === 'redclix' ? 30 : 15}
                max={axleMode === 'redclix' ? 70 : 35}
                value={clicks}
                onChange={(e) => setClicks(Number(e.target.value))}
                style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
                className={`w-full scale-bezel border border-white/[0.08] rounded-lg px-2 py-1.5 font-mono text-xs focus:outline-none focus:border-[#E86F3A] ${
                  axleMode === 'redclix' ? 'font-semibold' : 'text-zinc-100'
                }`}
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-zinc-400 mb-1">Temp °C</label>
              <input
                type="number"
                min="82"
                max="100"
                value={temp}
                onChange={(e) => setTemp(Number(e.target.value))}
                className="w-full scale-bezel border border-white/[0.08] rounded-lg px-2 py-1.5 font-mono text-xs text-zinc-100 focus:outline-none focus:border-[#E86F3A]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-zinc-400 mb-1">Ratio</label>
              <input
                type="number"
                step="0.1"
                min="12"
                max="20"
                value={ratio}
                onChange={(e) => setRatio(Number(e.target.value))}
                className="w-full scale-bezel border border-white/[0.08] rounded-lg px-2 py-1.5 font-mono text-xs text-zinc-100 focus:outline-none focus:border-[#E86F3A]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-zinc-400 mb-1">Agit %</label>
              <input
                type="number"
                min="10"
                max="100"
                value={agitation}
                onChange={(e) => setAgitation(Number(e.target.value))}
                className="w-full scale-bezel border border-white/[0.08] rounded-lg px-2 py-1.5 font-mono text-xs text-zinc-100 focus:outline-none focus:border-[#E86F3A]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-zinc-400 mb-1">Sec</label>
              <input
                type="number"
                min="90"
                max="360"
                value={drawdownSec}
                onChange={(e) => setDrawdownSec(Number(e.target.value))}
                className="w-full scale-bezel border border-white/[0.08] rounded-lg px-2 py-1.5 font-mono text-xs text-zinc-100 focus:outline-none focus:border-[#E86F3A]"
              />
            </div>
          </div>

          <div className="scale-bezel border border-white/[0.08] rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Pour Steps (%)</span>
              <span
                className={`font-mono ${
                  totalStepPct === 100 ? 'text-emerald-400' : 'text-[#FF9466]'
                }`}
              >
                {totalStepPct}%
              </span>
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {steps.map((st, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                  <input
                    type="text"
                    value={st.time}
                    aria-label={`Step ${idx + 1} time`}
                    onChange={(e) => {
                      const next = [...steps];
                      next[idx] = { ...next[idx], time: e.target.value };
                      setSteps(next);
                    }}
                    className="col-span-2 bg-[#111216] border border-white/[0.08] rounded px-2 py-1 font-mono text-zinc-200 focus:outline-none focus:border-[#E86F3A]"
                  />
                  <input
                    type="text"
                    value={st.label}
                    aria-label={`Step ${idx + 1} phase`}
                    onChange={(e) => {
                      const next = [...steps];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setSteps(next);
                    }}
                    className="col-span-3 bg-[#111216] border border-white/[0.08] rounded px-2 py-1 text-zinc-200 focus:outline-none focus:border-[#E86F3A]"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={st.pct}
                    aria-label={`Step ${idx + 1} percentage`}
                    onChange={(e) => {
                      const next = [...steps];
                      next[idx] = { ...next[idx], pct: Number(e.target.value) };
                      setSteps(next);
                    }}
                    className="col-span-2 bg-[#111216] border border-white/[0.08] rounded px-2 py-1 font-mono text-zinc-200 focus:outline-none focus:border-[#E86F3A]"
                  />
                  <input
                    type="text"
                    value={st.action}
                    aria-label={`Step ${idx + 1} action`}
                    onChange={(e) => {
                      const next = [...steps];
                      next[idx] = { ...next[idx], action: e.target.value };
                      setSteps(next);
                    }}
                    className="col-span-4 bg-[#111216] border border-white/[0.08] rounded px-2 py-1 text-zinc-300 focus:outline-none focus:border-[#E86F3A]"
                  />
                  <button
                    type="button"
                    aria-label={`Remove step ${idx + 1}`}
                    onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={steps.length <= 1}
                    className="col-span-1 text-zinc-500 hover:text-rose-400 disabled:opacity-30"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setSteps((prev) => [
                  ...prev,
                  { time: '2:00', label: `Pour ${prev.length + 1}`, pct: 0, action: 'Spiral pour' },
                ])
              }
              className="text-xs font-medium text-[#E86F3A] hover:text-[#FF9466] transition-colors"
            >
              + Add Step
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                triggerHaptic('toggle');
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-[#070709] border border-white/[0.08] text-zinc-300 hover:text-zinc-100 text-xs font-medium transition-colors"
            >
              Cancel
            </motion.button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              className="px-4 py-2 rounded-xl bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] text-[#070709] font-semibold text-xs transition-colors shadow-[0_0_20px_rgba(232,111,58,0.28)]"
            >
              Save Recipe
            </motion.button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
