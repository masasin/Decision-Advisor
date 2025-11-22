
import React, { useEffect, useState } from 'react';
import { Node, Criterion, NodeType, SplitNode } from '../types';
import { generateId } from '../constants';
import { TrashIcon, CopyIcon, CheckIcon } from './Icons';

interface Breadcrumb {
    label: string;
    value: string;
}

interface Props {
  node: Node & { _cache?: Record<string, any> };
  criteria: Criterion[];
  updateNode: (node: Node) => void;
  path?: Breadcrumb[]; 
  depth?: number;
  onCopy?: (node: Node) => void;
  // onPaste returns the new node to replace the current one
  onPaste?: (targetNode: Node) => Node | undefined;
  hasClipboard?: boolean;
}

const NumberInput = ({ value, onChange, className }: { value: number, onChange: (v: number) => void, className?: string }) => {
    const [str, setStr] = useState(value.toString());
    
    useEffect(() => {
        setStr(value.toString());
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setStr(val);
        const num = parseFloat(val);
        if (!isNaN(num)) {
            onChange(num);
        }
    };

    return (
        <input 
            type="number" 
            value={str} 
            onChange={handleChange} 
            className={className}
        />
    );
};

export const TreeEditor: React.FC<Props> = ({ node, criteria, updateNode, path = [], depth = 0, onCopy, onPaste, hasClipboard }) => {
  const [copied, setCopied] = useState(false);

  const changeType = (type: NodeType) => {
    if (type === node.type) return;

    // Save current state to cache
    const currentCache = node._cache || {};
    const updatedCache = {
        ...currentCache,
        [node.type]: { ...node }
    };

    const base = { id: node.id, parentId: node.parentId, _cache: updatedCache };
    
    // Restore from cache if available
    if (updatedCache[type]) {
        const cached = updatedCache[type];
        updateNode({ ...cached, id: base.id, parentId: base.parentId, _cache: updatedCache });
        return;
    }

    // Default initialization
    if (type === 'value') {
      updateNode({ ...base, type: 'value', value: 0 });
    } else if (type === 'split') {
      const firstCrit = criteria[0];
      if (!firstCrit) {
          alert("No criteria defined! Please add criteria first.");
          return;
      }
      updateNode({ 
          ...base, 
          type: 'split', 
          criterionId: firstCrit.id, 
          outcomes: {},
          snapshots: {}
      });
    } else if (type === 'linear') {
      updateNode({
          ...base,
          type: 'linear',
          baseValue: 0,
          weights: {},
          curves: {}
      });
    }
  };

  const handleSplitCriterionChange = (splitNode: SplitNode, newCriterionId: string) => {
      const oldCriterionId = splitNode.criterionId;
      const newSnapshots = { ...(splitNode.snapshots || {}) };
      newSnapshots[oldCriterionId] = splitNode.outcomes;
      const restoredOutcomes = newSnapshots[newCriterionId] || {};

      updateNode({
          ...splitNode,
          criterionId: newCriterionId,
          outcomes: restoredOutcomes,
          snapshots: newSnapshots
      });
  };

  const handleCopy = () => {
      if (onCopy) {
          onCopy(node);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
      }
  };

  const handlePaste = () => {
      if (onPaste && hasClipboard) {
          const newNode = onPaste(node);
          if (newNode) {
              updateNode(newNode);
          }
      }
  };

  const renderContent = () => {
    if (node.type === 'value') {
      return (
        <div className="flex items-center gap-2 mt-2 animate-fade-in">
          <label className="text-sm text-slate-600 dark:text-slate-300">Utility Score:</label>
          <NumberInput
            value={node.value}
            onChange={(val) => updateNode({ ...node, value: val })}
            className="w-24 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded focus:ring-2 focus:ring-primary outline-none dark:bg-slate-700 dark:text-white transition-colors"
          />
        </div>
      );
    }

    if (node.type === 'split') {
      const currentCrit = criteria.find(c => c.id === node.criterionId);
      
      return (
        <div className="mt-3 space-y-3 animate-fade-in">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Decision on:</label>
            <select 
                value={node.criterionId}
                onChange={(e) => handleSplitCriterionChange(node, e.target.value)}
                className="px-2 py-1 border border-slate-300 dark:border-slate-600 rounded text-sm bg-white dark:bg-slate-700 dark:text-white outline-none focus:border-primary transition-colors"
            >
                {criteria.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="pl-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-4">
             {Object.entries(node.outcomes).map(([levelName, childNode]) => (
                 <div key={levelName} className="relative">
                    <div className="absolute -left-4 top-4 w-4 h-px bg-slate-300 dark:bg-slate-600"></div>
                    <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">{currentCrit?.name}:</span>
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 px-2 py-0.5 rounded border border-slate-100 dark:border-slate-600 shadow-sm">{levelName}</span>
                            </div>
                            <button 
                                onClick={() => {
                                    const newOutcomes = { ...node.outcomes };
                                    delete newOutcomes[levelName];
                                    updateNode({ ...node, outcomes: newOutcomes });
                                }}
                                className="text-slate-400 hover:text-danger dark:text-slate-500 dark:hover:text-red-400"
                            >
                                <TrashIcon className="w-4 h-4" />
                            </button>
                        </div>
                        <TreeEditor 
                            node={childNode} 
                            criteria={criteria.filter(c => c.id !== node.criterionId)}
                            updateNode={(newNode) => updateNode({
                                ...node,
                                outcomes: { ...node.outcomes, [levelName]: newNode }
                            })}
                            path={[...path, { label: currentCrit?.name || 'Unknown', value: levelName }]}
                            depth={depth + 1}
                            onCopy={onCopy}
                            onPaste={onPaste}
                            hasClipboard={hasClipboard}
                        />
                    </div>
                 </div>
             ))}

             {currentCrit && (
                 <div className="mt-2">
                     <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Add branch:</span>
                     {currentCrit.levels
                        .filter(l => !node.outcomes[l])
                        .map(l => (
                            <button
                                key={l}
                                onClick={() => updateNode({
                                    ...node,
                                    outcomes: { 
                                        ...node.outcomes, 
                                        [l]: { id: generateId(), type: 'value', value: 0, parentId: node.id } 
                                    }
                                })}
                                className="inline-block mr-2 mb-2 px-2 py-1 text-xs bg-white dark:bg-slate-700 border border-dashed border-slate-300 dark:border-slate-600 text-primary dark:text-indigo-400 hover:border-primary hover:bg-primary/5 rounded transition-colors"
                            >
                                + {l}
                            </button>
                        ))
                     }
                     {currentCrit.levels.length > 0 && currentCrit.levels.every(l => node.outcomes[l]) && (
                         <span className="text-xs text-slate-400 italic">All levels covered</span>
                     )}
                     {currentCrit.levels.length === 0 && (
                         <span className="text-xs text-danger">No levels defined for this criterion</span>
                     )}
                 </div>
             )}
          </div>
        </div>
      );
    }

    if (node.type === 'linear') {
        return (
            <div className="mt-3 space-y-4 bg-indigo-50/50 dark:bg-indigo-900/20 p-3 rounded border border-indigo-100 dark:border-indigo-800/50 animate-fade-in">
                <div className="flex items-center gap-2">
                    <label className="text-sm text-slate-600 dark:text-slate-300">Base Utility:</label>
                    <NumberInput 
                        value={node.baseValue} 
                        onChange={val => updateNode({...node, baseValue: val})}
                        className="w-20 px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded outline-none focus:border-primary"
                    />
                </div>
                
                <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Additive Factors</p>
                    {criteria.map(c => {
                        const isIncluded = node.weights[c.id] !== undefined;
                        return (
                            <div key={c.id} className={`p-2 rounded border transition-all ${isIncluded ? 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-700' : 'bg-slate-50 dark:bg-slate-800/50 border-transparent opacity-75'}`}>
                                <div className="flex items-center justify-between">
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            checked={isIncluded}
                                            onChange={(e) => {
                                                const newWeights = { ...node.weights };
                                                const newCurves = { ...node.curves };
                                                if (e.target.checked) {
                                                    newWeights[c.id] = 1;
                                                    newCurves[c.id] = c.levels.reduce((acc, l) => ({...acc, [l]: 0}), {});
                                                    updateNode({ ...node, weights: newWeights, curves: newCurves });
                                                } else {
                                                    delete newWeights[c.id];
                                                    delete newCurves[c.id];
                                                    updateNode({ ...node, weights: newWeights, curves: newCurves });
                                                }
                                            }}
                                            className="rounded text-primary focus:ring-primary"
                                        />
                                        {c.name}
                                    </label>
                                    {isIncluded && (
                                         <div className="flex items-center gap-1">
                                            <span className="text-xs text-slate-400">Weight:</span>
                                            <NumberInput
                                                value={node.weights[c.id]}
                                                onChange={(val) => updateNode({
                                                    ...node,
                                                    weights: { ...node.weights, [c.id]: val }
                                                })}
                                                className="w-16 px-1 py-0.5 text-sm border border-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded outline-none"
                                            />
                                         </div>
                                    )}
                                </div>
                                {isIncluded && (
                                    <div className="mt-2 grid grid-cols-3 gap-2">
                                        {c.levels.map(l => (
                                            <div key={l} className="flex flex-col">
                                                <span className="text-[10px] text-slate-400 truncate" title={l}>{l}</span>
                                                <NumberInput
                                                    value={node.curves[c.id]?.[l] || 0}
                                                    onChange={(val) => {
                                                        const newCurves = { ...node.curves };
                                                        newCurves[c.id] = { ...newCurves[c.id], [l]: val };
                                                        updateNode({ ...node, curves: newCurves });
                                                    }}
                                                    className="px-1 py-0.5 text-xs border border-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded outline-none"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        )
    }
    return null;
  };

  return (
    <div className="flex flex-col">
       {depth === 0 && (
           <div className="mb-2 flex justify-end gap-2">
                <button onClick={handleCopy} className="text-xs flex items-center gap-1 text-slate-500 hover:text-primary transition-colors">
                    {copied ? <CheckIcon className="w-3 h-3 text-green-500" /> : <CopyIcon className="w-3 h-3" />}
                    {copied ? 'Copied Logic' : 'Copy Logic'}
                </button>
                {onPaste && (
                    <button 
                        onClick={handlePaste} 
                        disabled={!hasClipboard}
                        className={`text-xs flex items-center gap-1 transition-colors ${hasClipboard ? 'text-slate-500 hover:text-primary cursor-pointer' : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'}`}
                    >
                        <CopyIcon className="w-3 h-3" /> Paste Logic
                    </button>
                )}
           </div>
       )}

      {path.length > 0 && (
          <div className="text-xs text-slate-400 dark:text-slate-500 mb-2 flex flex-wrap items-center gap-1">
             {path.map((p, i) => (
                 <React.Fragment key={i}>
                     <span className="font-medium text-slate-500 dark:text-slate-400">{p.label}:</span>
                     <span className="font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded">{p.value}</span>
                     {i < path.length - 1 && <span className="mx-1 text-slate-300 dark:text-slate-600">/</span>}
                 </React.Fragment>
             ))}
          </div>
      )}
      
      <div className="flex items-center gap-2">
         <div className="flex bg-slate-100 dark:bg-slate-800 rounded p-0.5">
             {(['value', 'split', 'linear'] as NodeType[]).map(t => (
                 <button
                    key={t}
                    onClick={() => changeType(t)}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors ${node.type === t ? 'bg-white dark:bg-slate-600 text-primary dark:text-indigo-300 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                 >
                     {t.charAt(0).toUpperCase() + t.slice(1)}
                 </button>
             ))}
         </div>
      </div>
      
      {renderContent()}
    </div>
  );
};
