
import { AppState, DecisionProject } from './types';

// A simple ID generator since we can't import uuid easily without package.json in this env
export const generateId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

export const SAMPLE_PROJECT: DecisionProject = {
    id: 'sample-project',
    name: 'Relocation Decision',
    lastModified: Date.now(),
    criteria: [
      { id: 'c1', name: 'Proximity to Nature', levels: ['Excellent', 'Good', 'Poor'] },
      { id: 'c2', name: 'Tech Hub Status', levels: ['Major Hub', 'Regional Hub', 'Not a Hub'] },
      { id: 'c3', name: 'Cost of Living', levels: ['High', 'Medium', 'Low'] },
    ],
    options: [
      {
        id: 'o1',
        name: 'Ghent, Belgium',
        distributions: {
          'c1': { 'Good': 90, 'Poor': 10 },
          'c2': { 'Regional Hub': 80, 'Major Hub': 20 },
          'c3': { 'Medium': 95, 'High': 5 }
        }
      },
      {
          id: 'o2',
          name: 'Vancouver, Canada',
          distributions: {
            'c1': { 'Excellent': 100 },
            'c2': { 'Major Hub': 90, 'Regional Hub': 10 },
            'c3': { 'High': 100 }
          }
        }
    ],
    root: {
      id: 'root',
      type: 'split',
      criterionId: 'c1',
      outcomes: {
        'Poor': { id: 'n1', type: 'value', value: 0, parentId: 'root' },
        'Good': {
             id: 'n2',
             type: 'value',
             value: 60,
             parentId: 'root'
        },
        'Excellent': {
            id: 'n3',
            type: 'linear',
            parentId: 'root',
            baseValue: 100,
            weights: { 'c3': 1 },
            curves: {
                'c3': { 'High': 0, 'Medium': 20, 'Low': 50 }
            }
        }
      }
    }
};

export const EMPTY_PROJECT: DecisionProject = {
    id: 'default-new',
    name: 'New Decision',
    lastModified: Date.now(),
    criteria: [],
    options: [],
    root: { id: 'root', type: 'value', value: 0 }
};

export const INITIAL_STATE: AppState = {
  projects: [EMPTY_PROJECT],
  currentProjectId: 'default-new',
  darkMode: true
};
