
import React from 'react';
import { XIcon } from './Icons';

interface Props {
    onClose: () => void;
    onLoadSample?: () => void;
}

export const HelpDocs: React.FC<Props> = ({ onClose, onLoadSample }) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col animate-fade-in border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-center p-6 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">User Guide</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="overflow-y-auto p-6 space-y-8">
                    <section>
                        <h3 className="text-lg font-semibold text-primary dark:text-indigo-400 mb-3">1. Define Criteria</h3>
                        <p className="text-slate-600 dark:text-slate-300 mb-2">Start by identifying what matters in your decision.</p>
                        <ul className="list-disc list-inside text-sm text-slate-500 dark:text-slate-400 space-y-1">
                            <li>Create criteria like <strong>Cost</strong>, <strong>Distance</strong>, or <strong>Prestige</strong>.</li>
                            <li>Add specific levels for each (e.g., High, Medium, Low).</li>
                            <li>Click a level name to rename it.</li>
                        </ul>
                    </section>

                    <section>
                        <h3 className="text-lg font-semibold text-primary dark:text-indigo-400 mb-3">2. Manage Options</h3>
                        <p className="text-slate-600 dark:text-slate-300 mb-2">Add the candidates you are choosing between.</p>
                        <ul className="list-disc list-inside text-sm text-slate-500 dark:text-slate-400 space-y-1">
                            <li>Create options like "New York Apartment" or "Suburban House".</li>
                            <li>Expand an option to define its <strong>Probability Distribution</strong>.</li>
                            <li>For example, if you aren't sure about the cost, you might set "High Cost: 20%", "Medium Cost: 80%".</li>
                            <li>Totals must equal 100%.</li>
                        </ul>
                    </section>

                    <section>
                        <h3 className="text-lg font-semibold text-primary dark:text-indigo-400 mb-3">3. Build Decision Tree</h3>
                        <p className="text-slate-600 dark:text-slate-300 mb-2">Design your utility logic. How much is each outcome worth?</p>
                        <ul className="list-disc list-inside text-sm text-slate-500 dark:text-slate-400 space-y-1">
                            <li><strong>Split Node:</strong> Branches based on a criterion (e.g., "If Cost is High...").</li>
                            <li><strong>Linear Node:</strong> A weighted sum formula (Base Value + Weight × Utility of Level). Great for combining many small factors.</li>
                            <li><strong>Value Node:</strong> A final utility score (0-100).</li>
                            <li>Use "Copy/Paste Logic" to reuse complex tree structures.</li>
                        </ul>
                    </section>

                    <section>
                        <h3 className="text-lg font-semibold text-primary dark:text-indigo-400 mb-3">4. Analysis</h3>
                        <p className="text-slate-600 dark:text-slate-300 mb-2">View the results.</p>
                        <ul className="list-disc list-inside text-sm text-slate-500 dark:text-slate-400 space-y-1">
                            <li>The app calculates the <strong>Expected Utility</strong> for each option based on your probabilities and tree logic.</li>
                            <li>The highest score represents the mathematically rational choice based on your inputs.</li>
                        </ul>
                    </section>
                </div>

                <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 rounded-b-xl flex justify-between items-center">
                    {onLoadSample && (
                        <button 
                            onClick={() => { onLoadSample(); onClose(); }}
                            className="text-sm text-primary dark:text-indigo-400 hover:underline"
                        >
                            Load Sample Project
                        </button>
                    )}
                    <button 
                        onClick={onClose}
                        className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-indigo-600 transition font-medium"
                    >
                        Got it
                    </button>
                </div>
            </div>
        </div>
    );
};
