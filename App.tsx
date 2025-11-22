
import React, { useState, useEffect } from 'react';
import { INITIAL_STATE, generateId, SAMPLE_PROJECT, EMPTY_PROJECT } from './constants';
import { AppState, DecisionProject, Node } from './types';
import { CriteriaManager } from './components/CriteriaManager';
import { OptionsManager } from './components/OptionsManager';
import { TreeEditor } from './components/TreeEditor';
import { AnalysisDashboard } from './components/AnalysisDashboard';
import { ImportExport } from './components/ImportExport';
import { GitBranchIcon, CalculatorIcon, SettingsIcon, PlusIcon, HelpCircleIcon, ListIcon, LayersIcon, BarChart2Icon, DatabaseIcon } from './components/Icons';
import { ToastContainer, ToastMessage } from './components/Toast';
import { HelpDocs } from './components/HelpDocs';
import { ConfirmationModal } from './components/ConfirmationModal';

// Simple tab navigation
type Tab = 'criteria' | 'options' | 'model' | 'analysis' | 'data';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('decisionMatrixState');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            // Basic structure check
            const projects = parsed.projects || [{
                id: 'legacy-project',
                name: parsed.model?.name || 'Legacy Project',
                criteria: parsed.criteria,
                options: parsed.options,
                root: parsed.model?.root,
                lastModified: Date.now()
            }];
            
            return {
                projects,
                currentProjectId: parsed.currentProjectId || projects[0].id,
                // Force default true if undefined in legacy data
                darkMode: parsed.darkMode === undefined ? true : parsed.darkMode
            };
        } catch (e) {
            console.error("Failed to parse saved state", e);
            return INITIAL_STATE;
        }
    }
    return INITIAL_STATE;
  });

  const [activeTab, setActiveTab] = useState<Tab>('criteria');
  const [clipboardNode, setClipboardNode] = useState<Node | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  
  // Project Deletion Modal State
  const [showDeleteProjectModal, setShowDeleteProjectModal] = useState(false);

  // Helper to get current project
  const currentProject = state.projects.find(p => p.id === state.currentProjectId) || state.projects[0];

  // Persistence
  useEffect(() => {
    localStorage.setItem('decisionMatrixState', JSON.stringify(state));
    if (state.darkMode) {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
  }, [state]);

  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'info', onUndo?: () => void) => {
      const id = generateId();
      setToasts(prev => [...prev, { id, message, type, onUndo }]);
  };

  const removeToast = (id: string) => {
      setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Uses functional updates to ensure we are modifying the latest state
  const updateCurrentProject = (updates: Partial<DecisionProject>, undoAction?: () => void) => {
      if (undoAction) {
          addToast("Changes saved", "info", undoAction);
      }
      
      setState(prev => {
          // Determine which project ID to update. 
          // If the updates object contains an ID, use that (for cases where we restore a specific project state).
          // Otherwise, default to the currently selected project in the previous state.
          const targetId = updates.id || prev.currentProjectId;
          
          const updatedProjects = prev.projects.map(p => 
            p.id === targetId 
                ? { ...p, ...updates, lastModified: Date.now() } 
                : p
          );
          
          return { ...prev, projects: updatedProjects };
      });
  };

  const handleNewProject = () => {
      const newProject: DecisionProject = {
          ...EMPTY_PROJECT,
          id: generateId(),
          lastModified: Date.now()
      };
      setState(prev => ({
          ...prev,
          projects: [...prev.projects, newProject],
          currentProjectId: newProject.id
      }));
      setActiveTab('criteria');
      addToast("New project created", "success");
  };

  const handleLoadSample = (createNew: boolean = false) => {
      // Deep copy the sample project
      const sample = JSON.parse(JSON.stringify(SAMPLE_PROJECT));
      sample.lastModified = Date.now();
      
      if (createNew) {
          sample.id = generateId();
          sample.name = "Sample: Relocation";
          setState(prev => ({
              ...prev,
              projects: [...prev.projects, sample],
              currentProjectId: sample.id
          }));
          addToast("Sample project created", "success");
          setActiveTab('analysis'); 
      } else {
          // Overwrite current project data with sample data
          // We keep the current ID to maintain navigation state
          updateCurrentProject({
              name: "Sample: Relocation",
              criteria: sample.criteria,
              options: sample.options,
              root: sample.root
          });
          addToast("Sample data loaded", "success");
      }
  };

  const handleDeleteProject = () => {
      // Open the modal instead of window.confirm
      setShowDeleteProjectModal(true);
  };

  const confirmDeleteProject = () => {
      setShowDeleteProjectModal(false);

      // Store the project we are about to delete to enable undo
      let projectToDelete: DecisionProject | undefined;

      setState(prev => {
           const pidToDelete = prev.currentProjectId;
           projectToDelete = prev.projects.find(p => p.id === pidToDelete);
           
           // If it's the last project, we reset it to a new empty one
           if (prev.projects.length <= 1) {
              const resetProject: DecisionProject = {
                  ...EMPTY_PROJECT,
                  id: generateId(),
                  lastModified: Date.now()
              };
              return {
                  ...prev,
                  projects: [resetProject],
                  currentProjectId: resetProject.id
              };
          } 
          
          const newProjects = prev.projects.filter(p => p.id !== pidToDelete);
          const newCurrentId = newProjects[0].id;

          return {
              ...prev,
              projects: newProjects,
              currentProjectId: newCurrentId
          };
      });
      
      // Provide Undo Capability
      if (projectToDelete) {
          // We need to capture the ID of the project we just deleted to restore it correctly
          const restoredProject = projectToDelete;
          
          addToast("Project deleted", "info", () => {
              setState(prev => ({
                  ...prev,
                  projects: [...prev.projects, restoredProject],
                  currentProjectId: restoredProject.id
              }));
          });
      }
  };

  const handleDuplicateProject = () => {
      const duplicated: DecisionProject = {
          ...JSON.parse(JSON.stringify(currentProject)),
          id: generateId(),
          name: currentProject.name + ' (Copy)',
          lastModified: Date.now()
      };
      setState(prev => ({
          ...prev,
          projects: [...prev.projects, duplicated],
          currentProjectId: duplicated.id
      }));
      addToast("Project duplicated", "success");
  };

  const handleCopyNode = (node: Node) => {
      setClipboardNode(node);
      addToast("Logic copied to clipboard", "success");
  };

  const handlePasteIntoNode = (targetNode: Node): Node | undefined => {
      if (!clipboardNode) return undefined;

      // Recursively assign new IDs to avoid collisions
      const reid = (n: Node, pId?: string): Node => {
          const newId = generateId();
          const base = { ...n, id: newId, parentId: pId };
          if (base.type === 'split') {
              const newOutcomes: any = {};
              Object.keys(base.outcomes).forEach(k => {
                  newOutcomes[k] = reid(base.outcomes[k], newId);
              });
              base.outcomes = newOutcomes;
          }
          return base;
      };

      const newNode = reid(clipboardNode, targetNode.parentId);
      return newNode;
  };


  // Navigation Configuration
  const navItems: { id: Tab; label: string; icon: React.FC<any> }[] = [
    { id: 'criteria', label: 'Criteria', icon: ListIcon },
    { id: 'options', label: 'Options', icon: LayersIcon },
    { id: 'model', label: 'Decision Tree', icon: GitBranchIcon },
    { id: 'analysis', label: 'Analysis', icon: BarChart2Icon }, 
    { id: 'data', label: 'Data', icon: DatabaseIcon },
  ];

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      {showHelp && <HelpDocs onClose={() => setShowHelp(false)} onLoadSample={() => handleLoadSample(true)} />}
      <ConfirmationModal 
        isOpen={showDeleteProjectModal}
        title="Delete Project"
        message={`Are you sure you want to delete "${currentProject.name}"? This action can be undone.`}
        onConfirm={confirmDeleteProject}
        onCancel={() => setShowDeleteProjectModal(false)}
        confirmLabel="Delete Project"
        isDanger
      />
      
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-purple-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md">
                D
                </div>
                <span className="hidden md:block text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 dark:from-slate-100 dark:to-slate-400">
                DecisionMatrix
                </span>
            </div>

            {/* Project Selector */}
            <div className="flex items-center gap-2">
                <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-2"></div>
                <select 
                    value={state.currentProjectId} 
                    onChange={(e) => setState(prev => ({...prev, currentProjectId: e.target.value}))}
                    className="text-sm font-medium bg-transparent text-slate-700 dark:text-slate-200 border-none outline-none cursor-pointer hover:text-primary focus:ring-0 max-w-[100px] sm:max-w-[200px] truncate"
                >
                    {state.projects.map(p => <option key={p.id} value={p.id} className="bg-white dark:bg-slate-800">{p.name}</option>)}
                </select>
                <button 
                    onClick={handleNewProject} 
                    title="New Project"
                    className="p-1 text-slate-400 hover:text-primary transition-colors"
                >
                    <PlusIcon className="w-4 h-4" />
                </button>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Desktop Nav */}
            <nav className="hidden md:flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                {navItems.map(item => (
                <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2
                    ${activeTab === item.id 
                        ? 'bg-white dark:bg-slate-700 text-primary dark:text-indigo-400 shadow-sm' 
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                >
                    {activeTab === item.id && <item.icon className="w-3.5 h-3.5" />}
                    {item.label}
                </button>
                ))}
            </nav>

            {/* Dark Mode & Settings */}
            <div className="flex items-center gap-2 pl-4 border-l border-slate-200 dark:border-slate-800">
                 <button 
                    onClick={() => setShowHelp(true)}
                    className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    title="Help & Documentation"
                 >
                    <HelpCircleIcon className="w-5 h-5" />
                 </button>
                 <button 
                    onClick={() => setState(prev => ({...prev, darkMode: !prev.darkMode}))}
                    className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    title="Toggle Dark Mode"
                 >
                     {state.darkMode ? (
                         <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                     ) : (
                         <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                     )}
                 </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Nav (Sticky Bottom) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-50 flex justify-around p-2 pb-safe">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center p-2 rounded-lg transition w-full
              ${activeTab === item.id ? 'text-primary dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}
          >
            <item.icon className="w-5 h-5 mb-1" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4">
        <div className="max-w-7xl mx-auto">
            {/* Project Meta Controls */}
            <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 max-w-5xl mx-auto">
                <div className="flex-1 w-full sm:w-auto">
                    <input 
                        type="text"
                        value={currentProject.name}
                        onChange={e => updateCurrentProject({ name: e.target.value })}
                        className="text-2xl font-bold bg-transparent border-none outline-none text-slate-800 dark:text-slate-100 placeholder-slate-300 focus:ring-0 w-full p-0"
                    />
                    <p className="text-xs text-slate-400">Last modified: {new Date(currentProject.lastModified).toLocaleString()}</p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                    <button onClick={handleDuplicateProject} className="flex-1 sm:flex-none text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm">
                        Duplicate
                    </button>
                    <button 
                        onClick={(e) => { e.preventDefault(); handleDeleteProject(); }} 
                        className="flex-1 sm:flex-none text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded text-danger hover:bg-red-50 dark:hover:bg-red-900/20 shadow-sm"
                    >
                        Delete Project
                    </button>
                </div>
            </div>

            {activeTab === 'criteria' && (
            <CriteriaManager 
                project={currentProject} 
                onUpdate={updateCurrentProject}
                onLoadSample={() => handleLoadSample(false)}
            />
            )}
            
            {activeTab === 'options' && (
            <OptionsManager 
                options={currentProject.options} 
                criteria={currentProject.criteria}
                onUpdateOptions={(o, undo) => updateCurrentProject({ options: o }, undo)} 
            />
            )}

            {activeTab === 'model' && (
            <div className="max-w-5xl mx-auto pb-24">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 transition-colors">
                <div className="mb-6">
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Decision Logic</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Construct your utility tree. Define splits, values, or weighted linear combinations.</p>
                </div>
                
                <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-6 border border-slate-200 dark:border-slate-700 overflow-x-auto min-h-[400px]">
                    <TreeEditor 
                        node={currentProject.root} 
                        criteria={currentProject.criteria}
                        updateNode={(newNode) => updateCurrentProject({ root: newNode })}
                        path={[]}
                        onCopy={handleCopyNode}
                        onPaste={handlePasteIntoNode}
                        hasClipboard={!!clipboardNode}
                    />
                </div>
                </div>
            </div>
            )}

            {activeTab === 'analysis' && (
            <AnalysisDashboard project={currentProject} darkMode={state.darkMode} />
            )}

            {activeTab === 'data' && (
            <ImportExport 
                state={state} 
                onImport={(newState) => setState(newState)} 
                onSuccess={(msg) => addToast(msg, 'success')}
            />
            )}
        </div>
      </main>
    </div>
  );
};

export default App;
