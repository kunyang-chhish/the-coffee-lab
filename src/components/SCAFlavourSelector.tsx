import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ChevronRight, Plus, X } from 'lucide-react';

export interface SCAFlavourSubItem {
  label: string;
  children?: string[];
}

export interface SCAFlavourCategory {
  id: string;
  label: string;
  bgColor: string;
  textColor: string;
  subItems: SCAFlavourSubItem[];
}

export const SCA_FLAVOUR_WHEEL: SCAFlavourCategory[] = [
  {
    id: 'floral',
    label: 'Floral',
    bgColor: '#DB2777',
    textColor: '#FFFFFF',
    subItems: [
      { label: 'Black Tea' },
      { label: 'Chamomile' },
      { label: 'Rose' },
      { label: 'Jasmine' },
    ],
  },
  {
    id: 'fruity',
    label: 'Fruity',
    bgColor: '#DC2626',
    textColor: '#FFFFFF',
    subItems: [
      {
        label: 'Berry',
        children: ['Blackberry', 'Raspberry', 'Blueberry', 'Strawberry'],
      },
      {
        label: 'Dried Fruit',
        children: ['Raisin', 'Prune'],
      },
      {
        label: 'Other Fruit',
        children: [
          'Coconut',
          'Cherry',
          'Pomegranate',
          'Pineapple',
          'Grape',
          'Apple',
          'Peach',
          'Pear',
        ],
      },
      {
        label: 'Citrus Fruit',
        children: ['Grapefruit', 'Orange', 'Lemon', 'Lime'],
      },
    ],
  },
  {
    id: 'sour-fermented',
    label: 'Sour / Fermented',
    bgColor: '#EAB308',
    textColor: '#09090B',
    subItems: [
      {
        label: 'Sour',
        children: ['Citric Acid', 'Malic Acid', 'Acetic Acid', 'Sour Aromatics'],
      },
      {
        label: 'Alcohol / Fermented',
        children: ['Winey', 'Whiskey', 'Fermented', 'Overripe'],
      },
    ],
  },
  {
    id: 'green-vegetative',
    label: 'Green / Vegetative',
    bgColor: '#16A34A',
    textColor: '#FFFFFF',
    subItems: [
      { label: 'Fresh' },
      { label: 'Herb-like' },
      { label: 'Vegetative' },
      { label: 'Peapod' },
      { label: 'Hay-like' },
      { label: 'Dark Green' },
      { label: 'Under-ripe' },
      { label: 'Olive Oil' },
      { label: 'Beany' },
    ],
  },
  {
    id: 'other',
    label: 'Other',
    bgColor: '#0284C7',
    textColor: '#FFFFFF',
    subItems: [
      {
        label: 'Papery / Musty',
        children: ['Woody', 'Papery', 'Cardboard', 'Earthy', 'Stale'],
      },
      {
        label: 'Chemical',
        children: ['Bitter', 'Salty', 'Medicinal', 'Rubber'],
      },
    ],
  },
  {
    id: 'roasted',
    label: 'Roasted',
    bgColor: '#92400E',
    textColor: '#FFFFFF',
    subItems: [
      {
        label: 'Cereal',
        children: ['Malt', 'Grain'],
      },
      {
        label: 'Burnt',
        children: ['Smoky', 'Ashy', 'Acrid', 'Brown Roast'],
      },
      { label: 'Tobacco' },
      { label: 'Pipe Tobacco' },
    ],
  },
  {
    id: 'spices',
    label: 'Spices',
    bgColor: '#991B1B',
    textColor: '#FFFFFF',
    subItems: [
      { label: 'Pungent' },
      { label: 'Pepper' },
      { label: 'Anise' },
      { label: 'Nutmeg' },
      { label: 'Cinnamon' },
      { label: 'Clove' },
    ],
  },
  {
    id: 'nutty-cocoa',
    label: 'Nutty / Cocoa',
    bgColor: '#78350F',
    textColor: '#FFFFFF',
    subItems: [
      { label: 'Peanuts' },
      { label: 'Hazelnut' },
      { label: 'Almond' },
      { label: 'Chocolate' },
      { label: 'Dark Chocolate' },
    ],
  },
  {
    id: 'sweet',
    label: 'Sweet',
    bgColor: '#EA580C',
    textColor: '#FFFFFF',
    subItems: [
      { label: 'Brown Sugar' },
      { label: 'Molasses' },
      { label: 'Maple Syrup' },
      { label: 'Caramelized' },
      { label: 'Honey' },
      { label: 'Vanilla' },
    ],
  },
];

export function getSCAFlavourStyle(note: string): { bgColor: string; textColor: string } {
  const target = note.trim().toLowerCase();
  for (const cat of SCA_FLAVOUR_WHEEL) {
    if (cat.label.toLowerCase() === target) {
      return { bgColor: cat.bgColor, textColor: cat.textColor };
    }
    for (const sub of cat.subItems) {
      if (sub.label.toLowerCase() === target) {
        return { bgColor: cat.bgColor, textColor: cat.textColor };
      }
      if (sub.children?.some((child) => child.toLowerCase() === target)) {
        return { bgColor: cat.bgColor, textColor: cat.textColor };
      }
    }
  }
  return { bgColor: '#C86D44', textColor: '#FFFFFF' };
}

interface SCAFlavourSelectorProps {
  selectedNotes: string[];
  onChangeNotes: (notes: string[]) => void;
  notesText: string;
  onChangeNotesText: (value: string) => void;
}

export const SCAFlavourSelector: React.FC<SCAFlavourSelectorProps> = ({
  selectedNotes,
  onChangeNotes,
  notesText,
  onChangeNotesText,
}) => {
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);
  const [expandedSubLabel, setExpandedSubLabel] = useState<string | null>(null);

  const toggleNote = (label: string) => {
    if (selectedNotes.includes(label)) {
      onChangeNotes(selectedNotes.filter((item) => item !== label));
    } else {
      onChangeNotes([...selectedNotes, label]);
    }
  };

  const removeNote = (label: string) => {
    onChangeNotes(selectedNotes.filter((item) => item !== label));
  };

  // Browse-first: clicking a primary category ONLY toggles its sub-tray (never auto-adds)
  const handleCategoryBrowse = (cat: SCAFlavourCategory) => {
    if (expandedCategoryId === cat.id) {
      setExpandedCategoryId(null);
      setExpandedSubLabel(null);
    } else {
      setExpandedCategoryId(cat.id);
      setExpandedSubLabel(null);
    }
  };

  // Browse-first for nested sub-categories: tapping e.g. Berry ONLY opens its Tier 3 notes
  const handleSubItemClick = (sub: SCAFlavourSubItem) => {
    if (sub.children && sub.children.length > 0) {
      setExpandedSubLabel((prev) => (prev === sub.label ? null : sub.label));
    } else {
      toggleNote(sub.label);
    }
  };

  const expandedCategory =
    SCA_FLAVOUR_WHEEL.find((c) => c.id === expandedCategoryId) ?? null;
  const expandedSubItem =
    expandedCategory?.subItems.find((s) => s.label === expandedSubLabel) ?? null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          SCA Flavour Wheel
        </span>
        <span className="text-[10px] text-zinc-500">Tap a category to browse notes</span>
      </div>

      {/* Tier 1: Always Visible — 9 Solid Color-Filled SCA Category Tiles (Symmetrical 3 × 3 Grid) */}
      <div className="grid grid-cols-3 gap-2">
        {SCA_FLAVOUR_WHEEL.map((cat) => {
          const isExpanded = expandedCategoryId === cat.id;

          return (
            <motion.button
              key={cat.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              aria-expanded={isExpanded}
              onClick={() => handleCategoryBrowse(cat)}
              style={{
                backgroundColor: cat.bgColor,
                color: cat.textColor,
              }}
              className={`w-full h-10 flex items-center justify-between gap-1.5 px-3 rounded-lg text-xs font-semibold leading-tight text-left transition-opacity ${
                isExpanded
                  ? 'opacity-100 ring-2 ring-white/80 shadow-md'
                  : 'opacity-80 hover:opacity-95'
              }`}
            >
              <span className="min-w-0">{cat.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </motion.button>
          );
        })}
      </div>

      {/* Tier 2 & 3: On-Demand Compact Sub-Selection Tray (Browse-First) */}
      <AnimatePresence initial={false}>
        {expandedCategory && (
          <motion.div
            key={`sca-tray-${expandedCategory.id}`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl bg-[#09090B]/95 border border-zinc-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-zinc-300">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: expandedCategory.bgColor }}
                  />
                  <span>{expandedCategory.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExpandedCategoryId(null);
                    setExpandedSubLabel(null);
                  }}
                  aria-label="Close flavour tray"
                  className="text-zinc-500 hover:text-zinc-200 p-0.5 rounded-md transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Tier 2 Pills: Explicit + Add General "<Category>" first, then sub-items */}
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const isGeneralSelected = selectedNotes.includes(expandedCategory.label);
                  return (
                    <button
                      type="button"
                      aria-pressed={isGeneralSelected}
                      onClick={() => toggleNote(expandedCategory.label)}
                      style={
                        isGeneralSelected
                          ? {
                              backgroundColor: expandedCategory.bgColor,
                              color: expandedCategory.textColor,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-all active:scale-[0.97] whitespace-nowrap border ${
                        isGeneralSelected
                          ? 'border-white/40 ring-1 ring-white/50'
                          : 'bg-zinc-900 border-zinc-700 hover:border-zinc-500 text-zinc-200'
                      }`}
                    >
                      {isGeneralSelected ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Plus className="w-3 h-3" />
                      )}
                      <span>Add General &ldquo;{expandedCategory.label}&rdquo;</span>
                    </button>
                  );
                })()}

                {expandedCategory.subItems.map((sub) => {
                  const hasChildren = Boolean(sub.children && sub.children.length > 0);
                  const isSubSelected = selectedNotes.includes(sub.label);
                  const isSubExpanded = expandedSubLabel === sub.label;

                  return (
                    <button
                      key={sub.label}
                      type="button"
                      aria-pressed={hasChildren ? undefined : isSubSelected}
                      aria-expanded={hasChildren ? isSubExpanded : undefined}
                      onClick={() => handleSubItemClick(sub)}
                      style={
                        !hasChildren && isSubSelected
                          ? {
                              backgroundColor: expandedCategory.bgColor,
                              color: expandedCategory.textColor,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-all active:scale-[0.97] whitespace-nowrap border ${
                        !hasChildren && isSubSelected
                          ? 'border-white/40 font-semibold'
                          : isSubExpanded
                          ? 'bg-zinc-800 border-white/60 text-zinc-50 font-semibold'
                          : 'bg-[#111216]/90 border-white/[0.08] hover:border-white/[0.2] text-zinc-300 hover:text-zinc-100'
                      }`}
                    >
                      <span>{sub.label}</span>
                      {hasChildren && (
                        <ChevronRight
                          className={`w-3 h-3 transition-transform duration-150 ${
                            isSubExpanded ? 'rotate-90 text-zinc-100' : 'text-zinc-500'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tier 3 Specific Leaf Notes with Explicit + Add General "<SubCategory>" */}
              <AnimatePresence initial={false}>
                {expandedSubItem?.children && expandedSubItem.children.length > 0 && (
                  <motion.div
                    key={`sca-subtray-${expandedSubItem.label}`}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2.5 border-t border-zinc-800/90 space-y-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                        {expandedSubItem.label}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(() => {
                          const isSubGeneralSelected = selectedNotes.includes(
                            expandedSubItem.label,
                          );
                          return (
                            <button
                              type="button"
                              aria-pressed={isSubGeneralSelected}
                              onClick={() => toggleNote(expandedSubItem.label)}
                              style={
                                isSubGeneralSelected
                                  ? {
                                      backgroundColor: expandedCategory.bgColor,
                                      color: expandedCategory.textColor,
                                    }
                                  : undefined
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all active:scale-[0.97] whitespace-nowrap border ${
                                isSubGeneralSelected
                                  ? 'border-white/40 ring-1 ring-white/50'
                                  : 'bg-zinc-900 border-zinc-700 hover:border-zinc-500 text-zinc-200'
                              }`}
                            >
                              {isSubGeneralSelected ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                              <span>Add General &ldquo;{expandedSubItem.label}&rdquo;</span>
                            </button>
                          );
                        })()}

                        {expandedSubItem.children.map((leaf) => {
                          const isSelected = selectedNotes.includes(leaf);
                          return (
                            <button
                              key={leaf}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => toggleNote(leaf)}
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: expandedCategory.bgColor,
                                      color: expandedCategory.textColor,
                                    }
                                  : undefined
                              }
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all active:scale-[0.97] whitespace-nowrap border ${
                                isSelected
                                  ? 'border-white/40 font-semibold'
                                  : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600 text-zinc-300 hover:text-zinc-100'
                              }`}
                            >
                              {leaf}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected Flavour Notes Strip (Solid Parent SCA Category Colors) */}
      {selectedNotes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {selectedNotes.map((note) => {
            const { bgColor, textColor } = getSCAFlavourStyle(note);
            return (
              <span
                key={note}
                style={{ backgroundColor: bgColor, color: textColor }}
                className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full text-[11px] font-semibold shadow-sm"
              >
                <span>{note}</span>
                <button
                  type="button"
                  onClick={() => removeNote(note)}
                  aria-label={`Remove ${note}`}
                  className="p-0.5 rounded-full hover:bg-black/15 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Compact Single-Line Custom Tasting Note Input */}
      <input
        type="text"
        value={notesText}
        onChange={(e) => onChangeNotesText(e.target.value)}
        placeholder="Add a quick tasting note (e.g., silky jasmine finish, clean cooling)..."
        aria-label="Post-brew tasting note"
        className="w-full bg-[#09090B] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#C86D44]"
      />
    </div>
  );
};
