
import React, { useState } from 'react';
import { AppState } from '../types';
import { DownloadIcon, UploadIcon } from './Icons';

interface Props {
  state: AppState;
  onImport: (newState: AppState) => void;
  onSuccess: (msg: string) => void;
}

export const ImportExport: React.FC<Props> = ({ state, onImport, onSuccess }) => {
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    
    // Format: YYYY-MM-DDTHHmmss
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `decision_matrix_${timestamp}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const validateAndLoad = (jsonString: string) => {
    try {
        setError(null);
        const parsed = JSON.parse(jsonString);
        // Basic checks
        if (parsed.projects && Array.isArray(parsed.projects)) {
             // New format
             onImport(parsed);
             setJsonInput('');
             onSuccess("Project data imported successfully.");
        } else if (parsed.model && parsed.options) {
             // Legacy format support
             // Wrap it in new structure
             const wrappedState: AppState = {
                 projects: [{
                     id: 'imported-legacy-' + Date.now(),
                     name: parsed.model.name || 'Imported Project',
                     criteria: parsed.criteria,
                     options: parsed.options,
                     root: parsed.model.root,
                     lastModified: Date.now()
                 }],
                 currentProjectId: 'imported-legacy-' + Date.now(),
                 darkMode: state.darkMode
             }
             onImport(wrappedState);
             setJsonInput('');
             onSuccess("Legacy project data imported successfully.");
        } else {
             throw new Error("Unknown file format.");
        }
    } catch (e: any) {
        setError(e.message || "Invalid JSON");
    }
  };

  const handlePasteImport = () => {
    validateAndLoad(jsonInput);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (evt) => {
          if (evt.target?.result) {
              validateAndLoad(evt.target.result as string);
              // Reset value so same file can be selected again if needed
              e.target.value = '';
          }
      };
      reader.readAsText(file);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 transition-colors">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">Data Management</h2>
            
            <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <h3 className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <DownloadIcon className="w-4 h-4" /> Export
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Download your current decision model and data to JSON.</p>
                    <button 
                        onClick={handleExport}
                        className="w-full py-2 px-4 border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition"
                    >
                        Download JSON
                    </button>
                </div>

                <div className="space-y-4 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-700 pt-4 md:pt-0 md:pl-8">
                     <h3 className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <UploadIcon className="w-4 h-4" /> Import
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Upload a JSON file or paste data below.</p>
                    
                    <div className="flex items-center gap-2">
                        <label className="flex-1 cursor-pointer bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-sm py-2 px-4 rounded text-center transition">
                            Choose File
                            <input type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
                        </label>
                        <span className="text-xs text-slate-400">or paste:</span>
                    </div>

                    <textarea
                        value={jsonInput}
                        onChange={e => setJsonInput(e.target.value)}
                        className="w-full h-32 text-xs font-mono p-2 border border-slate-300 dark:border-slate-600 rounded focus:border-primary outline-none bg-slate-50 dark:bg-slate-900 dark:text-slate-300"
                        placeholder='Paste JSON here...'
                    />
                    {error && <p className="text-xs text-danger">{error}</p>}
                    <button 
                        onClick={handlePasteImport}
                        className="w-full py-2 px-4 bg-slate-800 dark:bg-slate-600 text-white rounded hover:bg-slate-900 dark:hover:bg-slate-500 font-medium transition"
                    >
                        Load Data
                    </button>
                </div>
            </div>
        </div>
    </div>
  );
};
