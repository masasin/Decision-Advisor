
import React, { useMemo } from 'react';
import { DecisionProject } from '../types';
import { calculateAllOptions } from '../services/calculation';

interface Props {
  project: DecisionProject;
  darkMode: boolean;
}

export const AnalysisDashboard: React.FC<Props> = ({ project, darkMode }) => {
  const results = useMemo(() => {
    return calculateAllOptions(project);
  }, [project]);

  // Calculate range including 0 to ensure the zero line is relevant and visible
  const scores = results.map(r => r.score);
  // Ensure range extends to at least 0 on both ends if needed
  const minScore = Math.min(0, ...scores); 
  const maxScore = Math.max(0, ...scores); 
  
  let totalRange = maxScore - minScore;
  // Avoid division by zero if all scores are exactly 0
  if (totalRange === 0) totalRange = 100; 

  // Calculate zero position as percentage from left
  const zeroPosition = ((0 - minScore) / totalRange) * 100;
  
  // Only show the separator line if we have a true split (values on both sides of zero)
  // checking if min is strictly negative and max is strictly positive
  const hasSplit = minScore < 0 && maxScore > 0;

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto pb-24">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 transition-colors">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">Decision Analysis</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-8">Ranking based on expected utility.</p>

            <div className="space-y-4">
                {results.length === 0 && (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                        No options defined to analyze.
                    </div>
                )}
                
                {results.map((res, idx) => {
                    const score = res.score;
                    const isNegative = score < 0;
                    
                    // Calculate bar dimensions relative to total range
                    const width = (Math.abs(score) / totalRange) * 100;
                    // If negative, bar goes left from zeroPosition. If positive, goes right.
                    const left = isNegative ? zeroPosition - width : zeroPosition;
                    
                    return (
                        <div key={res.option.id} className="flex items-center p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 relative overflow-hidden transition-all hover:shadow-md min-h-[80px]">
                            
                            {/* Zero Line Marker - Dashed line indicating 0. Only show if there is a split. */}
                            {hasSplit && (
                                <div 
                                    className="absolute top-0 bottom-0 border-l border-slate-300 dark:border-slate-600 z-0 opacity-60 border-dashed"
                                    style={{ left: `${zeroPosition}%` }}
                                ></div>
                            )}

                            {/* Utility Value Bar */}
                            <div 
                                className={`absolute top-0 bottom-0 transition-all duration-500 z-0 ${isNegative ? 'bg-red-500/20 dark:bg-red-500/30' : 'bg-primary/20 dark:bg-primary/30'}`} 
                                style={{ 
                                    left: `${left}%`, 
                                    width: `${width}%` 
                                }}
                            ></div>
                            
                            {/* Content Layer */}
                            <div className="relative z-10 flex justify-between w-full items-center px-2">
                                <div className="flex items-center gap-4">
                                    <span className={`flex justify-center items-center w-8 h-8 rounded-full text-sm font-bold ${idx === 0 ? 'bg-primary text-white shadow-sm' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                        {idx + 1}
                                    </span>
                                    <span className="font-bold text-lg text-slate-800 dark:text-slate-200">{res.option.name}</span>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className={`font-bold text-2xl ${isNegative ? 'text-danger dark:text-red-400' : 'text-slate-700 dark:text-slate-200'}`}>
                                        {res.score.toFixed(1)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Axis / Scale Legend */}
            {results.length > 0 && (
                <div className="relative h-6 mt-2 text-xs font-mono text-slate-400">
                    {/* Hide min label if it is 0 to prevent ghosting overlap with center 0 */}
                    {minScore !== 0 && (
                        <span className="absolute left-0">{minScore.toFixed(0)}</span>
                    )}
                    
                    <span 
                        className="absolute -translate-x-1/2 font-bold text-slate-500 dark:text-slate-300"
                        style={{ left: `${zeroPosition}%` }}
                    >
                        0
                    </span>
                    
                    {/* Hide max label if it is 0 to prevent ghosting overlap with center 0 */}
                    {maxScore !== 0 && (
                        <span className="absolute right-0">{maxScore.toFixed(0)}</span>
                    )}
                </div>
            )}
        </div>
    </div>
  );
};
