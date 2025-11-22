
import { DecisionProject, Node } from '../types';

// Helper to recursively update the decision tree when a level is renamed or deleted
const updateTreeLevels = (
    node: Node, 
    criterionId: string, 
    action: 'rename' | 'delete', 
    oldLevel: string, 
    newLevel?: string
): Node => {
    // If it's a split node on the affected criterion
    if (node.type === 'split' && node.criterionId === criterionId) {
        const newOutcomes = { ...node.outcomes };
        
        if (action === 'delete') {
            delete newOutcomes[oldLevel];
        } else if (action === 'rename' && newLevel) {
            if (newOutcomes[oldLevel]) {
                newOutcomes[newLevel] = newOutcomes[oldLevel];
                delete newOutcomes[oldLevel];
            }
        }
        
        // Recursively process children (in case of nested splits on same criterion, rare but possible)
        // and other branches
        const updatedOutcomes: Record<string, Node> = {};
        Object.entries(newOutcomes).forEach(([lvl, child]) => {
            updatedOutcomes[lvl] = updateTreeLevels(child, criterionId, action, oldLevel, newLevel);
        });

        return { ...node, outcomes: updatedOutcomes };
    }

    // If split on other criterion, recurse into children
    if (node.type === 'split') {
        const updatedOutcomes: Record<string, Node> = {};
        Object.entries(node.outcomes).forEach(([lvl, child]) => {
            updatedOutcomes[lvl] = updateTreeLevels(child, criterionId, action, oldLevel, newLevel);
        });
        return { ...node, outcomes: updatedOutcomes };
    }

    return node;
};

const removeCriterionFromTree = (node: Node, criterionId: string): Node => {
    if (node.type === 'split') {
        // If the node splits on the deleted criterion, it is no longer valid.
        // We replace it with a Value node of 0 to prune the branch safely.
        if (node.criterionId === criterionId) {
            return { id: node.id, type: 'value', value: 0, parentId: node.parentId };
        }
        
        // Otherwise, recurse children
        const newOutcomes: Record<string, Node> = {};
        Object.entries(node.outcomes).forEach(([lvl, child]) => {
            newOutcomes[lvl] = removeCriterionFromTree(child, criterionId);
        });
        return { ...node, outcomes: newOutcomes };
    }

    if (node.type === 'linear') {
        const newWeights = { ...node.weights };
        const newCurves = { ...node.curves };
        
        delete newWeights[criterionId];
        delete newCurves[criterionId];

        return { ...node, weights: newWeights, curves: newCurves };
    }

    return node;
};

export const cascadeDeleteLevel = (project: DecisionProject, criterionId: string, levelName: string): DecisionProject => {
    // 1. Update Criteria Definition
    const newCriteria = project.criteria.map(c => 
        c.id === criterionId 
            ? { ...c, levels: c.levels.filter(l => l !== levelName) } 
            : c
    );

    // 2. Update Options (Remove probability entry)
    const newOptions = project.options.map(opt => {
        const dist = opt.distributions[criterionId];
        if (!dist) return opt;
        
        const newDist = { ...dist };
        delete newDist[levelName];
        
        return {
            ...opt,
            distributions: { ...opt.distributions, [criterionId]: newDist }
        };
    });

    // 3. Update Tree (Remove branches)
    const newRoot = updateTreeLevels(project.root, criterionId, 'delete', levelName);

    return {
        ...project,
        criteria: newCriteria,
        options: newOptions,
        root: newRoot,
        lastModified: Date.now()
    };
};

export const cascadeRenameLevel = (project: DecisionProject, criterionId: string, oldName: string, newName: string): DecisionProject => {
    if (oldName === newName) return project;

    // 1. Update Criteria Definition
    const newCriteria = project.criteria.map(c => 
        c.id === criterionId 
            ? { ...c, levels: c.levels.map(l => l === oldName ? newName : l) } 
            : c
    );

    // 2. Update Options (Move probability value)
    const newOptions = project.options.map(opt => {
        const dist = opt.distributions[criterionId];
        if (!dist) return opt;
        
        const newDist = { ...dist };
        if (newDist[oldName] !== undefined) {
            newDist[newName] = newDist[oldName];
            delete newDist[oldName];
        }
        
        return {
            ...opt,
            distributions: { ...opt.distributions, [criterionId]: newDist }
        };
    });

    // 3. Update Tree (Rename branches)
    const newRoot = updateTreeLevels(project.root, criterionId, 'rename', oldName, newName);

    return {
        ...project,
        criteria: newCriteria,
        options: newOptions,
        root: newRoot,
        lastModified: Date.now()
    };
};

export const cascadeDeleteCriterion = (project: DecisionProject, criterionId: string): DecisionProject => {
    // 1. Remove from Criteria list
    const newCriteria = project.criteria.filter(c => c.id !== criterionId);

    // 2. Remove from Options
    const newOptions = project.options.map(opt => {
        const newDist = { ...opt.distributions };
        delete newDist[criterionId];
        return { ...opt, distributions: newDist };
    });

    // 3. Clean up Tree
    const newRoot = removeCriterionFromTree(project.root, criterionId);

    return {
        ...project,
        criteria: newCriteria,
        options: newOptions,
        root: newRoot,
        lastModified: Date.now()
    };
};
