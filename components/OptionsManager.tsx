
import React, { useState } from 'react';
import { Option, Criterion } from '../types';
import { TrashIcon, PlusIcon, AlertTriangleIcon } from './Icons';
import { generateId } from '../constants';
import { ConfirmationModal } from './ConfirmationModal';

interface Props {
  options: Option[];
  onUpdateOptions: (options: Option[], undoAction?: () => void) => void;
  criteria: Criterion[];
}

export const OptionsManager: React.FC<Props> = ({ options, onUpdateOptions, criteria }) => {
  const [newOptionName, setNewOptionName] = useState('');
  const [expandedOption, setExpandedOption] = useState<string | null>(null);
  
  // Deletion State
  const [optionToDelete, setOptionToDelete] = useState<string | null>(null);

  const handleAddOption = () => {
    if (!newOptionName.trim()) return;
    const newOption: Option = {
      id: generateId(),
      name: newOptionName,
      distributions: {}
    };
    onUpdateOptions([...options, newOption]);
    setNewOptionName('');
    setExpandedOption(newOption.id);
  };

  const updateProbability = (optionId: string, critId: string, level: string, value: number) => {
    const option = options.find(o => o.id === optionId);
    if (!option) return;

    const currentDist = { ...(option.distributions[critId] || {}) };
    currentDist[level] = value;

    const updatedOptions = options.map(o => 
      o.id === optionId 
        ? { ...o, distributions: { ...o.distributions, [critId]: currentDist } }
        : o
    );
    onUpdateOptions(updatedOptions);
  };

  const initiateDelete = (id: string) => {
      setOptionToDelete(id);
  };

  const confirmDelete = () => {
      if (!optionToDelete) return;
      
      const optionToRemove = options.find(o => o.id === optionToDelete);
      const backupOptions = [...options];
      
      const newOptions = options.filter(o => o.id !== optionToDelete);
      
      onUpdateOptions(newOptions, () => {
          // Undo action: restore the list
          onUpdateOptions(backupOptions);
      });
      
      setOptionToDelete(null);
  };

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto pb-24">
       <ConfirmationModal 
            isOpen={!!optionToDelete}
            title="Delete Option"
            message="Are you sure you want to delete this option?"
            onConfirm={confirmDelete}
            onCancel={() => setOptionToDelete(null)}
            confirmLabel="Delete"
            isDanger
       />

       <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 transition-colors">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">Manage Options</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">Define your candidates (e.g., "Ghent", "Vancouver") and how likely they are to meet each criterion.</p>

        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={newOptionName}
            onChange={e => setNewOptionName(e.target.value)}
            placeholder="New Option Name"
            className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-white dark:bg-slate-700 dark:text-white"
            onKeyDown={e => e.key === 'Enter' && handleAddOption()}
          />
          <button
            onClick={handleAddOption}
            className="bg-primary hover:bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium transition flex items-center gap-2"
          >
            <PlusIcon className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="space-y-4">
          {options.map(opt => {
              const isExpanded = expandedOption === opt.id;
              // Check for invalid totals to show a warning badge on the collapsed card
              let hasError = false;
              criteria.forEach(c => {
                 const dist = opt.distributions[c.id] || {};
                 const total = (Object.values(dist) as number[]).reduce((sum, val) => sum + val, 0);
                 if (total !== 100) hasError = true;
              });

              return (
                <div key={opt.id} className={`border transition-all duration-200 ${isExpanded ? 'border-primary ring-1 ring-primary/20 dark:ring-primary/40' : 'border-slate-200 dark:border-slate-700'} rounded-lg bg-white dark:bg-slate-800 overflow-hidden`}>
                  <div 
                    className="flex justify-between items-center p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50"
                    onClick={() => setExpandedOption(isExpanded ? null : opt.id)}
                  >
                    <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-slate-700 dark:text-slate-200">{opt.name}</h3>
                        {!isExpanded && hasError && (
                            <span className="text-amber-500" title="Probabilities do not sum to 100%">
                                <AlertTriangleIcon className="w-4 h-4" />
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 dark:text-slate-500 mr-2">{isExpanded ? 'Click to collapse' : 'Click to edit probabilities'}</span>
                        <button 
                            onClick={(e) => { e.stopPropagation(); initiateDelete(opt.id); }} 
                            className="text-slate-400 hover:text-danger dark:text-slate-500 dark:hover:text-red-400 p-1"
                        >
                        <TrashIcon className="w-5 h-5" />
                        </button>
                    </div>
                  </div>
                  
                  {isExpanded && (
                      <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 grid gap-6 md:grid-cols-2">
                          {criteria.map(c => {
                              const dist = opt.distributions[c.id] || {};
                              const currentTotal = (Object.values(dist) as number[]).reduce((sum, val) => sum + val, 0);
                              const remainder = 100 - currentTotal;
                              const isInvalid = currentTotal !== 100;

                              return (
                                  <div key={c.id} className={`bg-white dark:bg-slate-800 p-4 rounded border shadow-sm transition-colors ${isInvalid ? 'border-red-300 dark:border-red-900' : 'border-slate-200 dark:border-slate-700'}`}>
                                      <div className="flex justify-between mb-3">
                                        <span className="font-medium text-slate-700 dark:text-slate-300">{c.name}</span>
                                        <div className="flex items-center gap-1">
                                            {isInvalid && <AlertTriangleIcon className="w-3 h-3 text-amber-500" />}
                                            <span className={`text-xs font-bold ${currentTotal === 100 ? 'text-success' : 'text-amber-500'}`}>
                                                Total: {currentTotal}%
                                            </span>
                                        </div>
                                      </div>
                                      <div className="space-y-2">
                                          {c.levels.map(level => {
                                              const val = dist[level] || 0;
                                              return (
                                                  <div key={level} className="flex items-center gap-2">
                                                      <label className="text-sm text-slate-600 dark:text-slate-400 w-24 truncate" title={level}>{level}</label>
                                                      <div className="relative flex-1">
                                                        <input 
                                                            type="number" 
                                                            min="0" 
                                                            max="100"
                                                            value={val === 0 ? '' : val}
                                                            onChange={(e) => updateProbability(opt.id, c.id, level, parseInt(e.target.value) || 0)}
                                                            className="w-full px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded focus:border-primary outline-none"
                                                            placeholder="0"
                                                        />
                                                        {val === 0 && remainder > 0 && (
                                                            <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-slate-300 dark:text-slate-500 pointer-events-none">
                                                                Suggest: {remainder}
                                                            </span>
                                                        )}
                                                      </div>
                                                      <span className="text-xs text-slate-400 w-4">%</span>
                                                  </div>
                                              )
                                          })}
                                      </div>
                                  </div>
                              )
                          })}
                      </div>
                  )}
                </div>
              );
          })}
        </div>
      </div>
    </div>
  );
};
