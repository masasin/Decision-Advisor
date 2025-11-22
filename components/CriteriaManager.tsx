
import React, { useState } from 'react';
import { DecisionProject } from '../types';
import { TrashIcon, PlusIcon } from './Icons';
import { generateId } from '../constants';
import { cascadeDeleteLevel, cascadeRenameLevel, cascadeDeleteCriterion } from '../services/projectUtils';
import { ConfirmationModal } from './ConfirmationModal';

interface Props {
  project: DecisionProject;
  onUpdate: (p: DecisionProject, undoAction?: () => void) => void;
  onLoadSample?: () => void;
}

export const CriteriaManager: React.FC<Props> = ({ project, onUpdate, onLoadSample }) => {
  const [newCriterionName, setNewCriterionName] = useState('');
  const [addingLevelFor, setAddingLevelFor] = useState<string | null>(null);
  const [newLevelName, setNewLevelName] = useState('');
  
  // Editing Level State
  const [editingLevel, setEditingLevel] = useState<{ cId: string, oldName: string } | null>(null);
  const [editLevelName, setEditLevelName] = useState('');

  // Deletion Modal State
  const [criterionToDelete, setCriterionToDelete] = useState<string | null>(null);

  const handleAddCriterion = () => {
    if (!newCriterionName.trim()) return;
    const newCrit = { id: generateId(), name: newCriterionName, levels: ['High', 'Medium', 'Low'] };
    const updated = { ...project, criteria: [...project.criteria, newCrit] };
    onUpdate(updated);
    setNewCriterionName('');
  };

  const initiateDeleteCriterion = (id: string) => {
      setCriterionToDelete(id);
  };

  const confirmDeleteCriterion = () => {
      if (!criterionToDelete) return;
      
      const backup = { ...project };
      const updated = cascadeDeleteCriterion(project, criterionToDelete);
      onUpdate(updated, () => onUpdate(backup));
      
      setCriterionToDelete(null);
  };

  const startAddLevel = (cId: string) => {
    setAddingLevelFor(cId);
    setNewLevelName('');
    setEditingLevel(null);
  };

  const confirmAddLevel = (cId: string, currentLevels: string[]) => {
    if (newLevelName && !currentLevels.includes(newLevelName)) {
        const updatedCriteria = project.criteria.map(c => c.id === cId ? { ...c, levels: [...c.levels, newLevelName] } : c);
        onUpdate({ ...project, criteria: updatedCriteria });
    }
    setAddingLevelFor(null);
    setNewLevelName('');
  };

  const handleDeleteLevel = (cId: string, level: string) => {
      // Level deletion is less destructive than full criterion deletion, 
      // but ideally could also use a modal. For speed, keeping direct for now 
      // or we could add another modal state.
      // Given user instructions, sticking to Criterion deletion modal.
      const backup = { ...project };
      const updatedProject = cascadeDeleteLevel(project, cId, level);
      onUpdate(updatedProject, () => onUpdate(backup));
  };

  const startEditLevel = (cId: string, level: string) => {
      setEditingLevel({ cId, oldName: level });
      setEditLevelName(level);
      setAddingLevelFor(null);
  };

  const confirmEditLevel = () => {
      if (!editingLevel || !editLevelName.trim() || editLevelName === editingLevel.oldName) {
          setEditingLevel(null);
          return;
      }
      
      const updatedProject = cascadeRenameLevel(project, editingLevel.cId, editingLevel.oldName, editLevelName);
      onUpdate(updatedProject);
      setEditingLevel(null);
  };

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto pb-24">
      <ConfirmationModal 
          isOpen={!!criterionToDelete}
          title="Delete Criterion"
          message="Are you sure you want to delete this criterion? This will remove it from all options and logic trees."
          onConfirm={confirmDeleteCriterion}
          onCancel={() => setCriterionToDelete(null)}
          confirmLabel="Delete"
          isDanger
      />

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 transition-colors">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">Define Criteria</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">These are the factors that influence your decision (e.g., "Cost", "Location").</p>
        
        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={newCriterionName}
            onChange={e => setNewCriterionName(e.target.value)}
            placeholder="E.g. Commute Time"
            className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-white dark:bg-slate-700 dark:text-white"
            onKeyDown={e => e.key === 'Enter' && handleAddCriterion()}
          />
          <button
            onClick={handleAddCriterion}
            className="bg-primary hover:bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium transition flex items-center gap-2"
          >
            <PlusIcon className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="space-y-4">
          {project.criteria.map(c => (
            <div key={c.id} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 hover:shadow-md transition-shadow bg-slate-50/50 dark:bg-slate-800/50">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-slate-700 dark:text-slate-200 text-lg">{c.name}</h3>
                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); initiateDeleteCriterion(c.id); }} className="text-slate-400 hover:text-danger p-1">
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex flex-wrap gap-2 items-center">
                {c.levels.map(level => (
                   editingLevel?.cId === c.id && editingLevel.oldName === level ? (
                        <div key={level} className="flex items-center gap-1 animate-fade-in">
                             <input 
                                autoFocus
                                type="text" 
                                value={editLevelName}
                                onChange={e => setEditLevelName(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && confirmEditLevel()}
                                className="w-24 px-2 py-1 text-sm border border-primary rounded focus:outline-none dark:bg-slate-700 dark:text-white"
                            />
                            <button onClick={confirmEditLevel} className="text-success hover:text-emerald-600 text-xs font-bold">OK</button>
                        </div>
                   ) : (
                      <span key={level} className="inline-flex items-center gap-1 bg-white dark:bg-slate-700 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-300 group">
                        <span onClick={() => startEditLevel(c.id, level)} className="cursor-pointer border-b border-transparent hover:border-slate-400">{level}</span>
                        <button onClick={() => handleDeleteLevel(c.id, level)} className="hover:text-danger ml-1 opacity-50 group-hover:opacity-100 transition-opacity">&times;</button>
                      </span>
                   )
                ))}
                
                {addingLevelFor === c.id ? (
                    <div className="flex items-center gap-2 animate-fade-in">
                        <input 
                            autoFocus
                            type="text" 
                            value={newLevelName}
                            onChange={e => setNewLevelName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && confirmAddLevel(c.id, c.levels)}
                            placeholder="New Level"
                            className="w-24 px-2 py-1 text-sm border border-primary rounded focus:outline-none dark:bg-slate-700 dark:text-white"
                        />
                        <button onClick={() => confirmAddLevel(c.id, c.levels)} className="text-success hover:text-emerald-600 text-xs font-bold">OK</button>
                        <button onClick={() => setAddingLevelFor(null)} className="text-slate-400 hover:text-slate-600 text-xs">Cancel</button>
                    </div>
                ) : (
                    <button 
                    onClick={() => startAddLevel(c.id)}
                    className="text-primary hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 text-sm font-medium px-2 flex items-center gap-1"
                    >
                    <PlusIcon className="w-3 h-3" /> Level
                    </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {project.criteria.length === 0 && onLoadSample && (
          <div className="flex flex-col items-center gap-6 mt-12 animate-fade-in">
              <div className="text-primary font-bold text-lg">or</div>
              <button 
                onClick={onLoadSample}
                className="border-2 border-primary/50 hover:border-primary text-primary hover:text-white hover:bg-primary px-8 py-4 rounded-xl text-lg font-bold transition-all duration-300 w-full max-w-sm shadow-sm hover:shadow-md"
              >
                  try a sample project
              </button>
          </div>
      )}
    </div>
  );
};
