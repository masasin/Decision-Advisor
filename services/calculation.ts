import { Node, Option, Criterion, DecisionProject } from '../types';

// Helper to get probability of a specific level for an option's criterion
const getProbability = (option: Option, criterionId: string, level: string): number => {
  const dist = option.distributions[criterionId];
  if (!dist) return 0;
  return (dist[level] || 0) / 100;
};

export const calculateExpectedUtility = (
  node: Node,
  option: Option,
  criteriaMap: Record<string, Criterion>
): number => {
  if (node.type === 'value') {
    return node.value;
  }

  if (node.type === 'split') {
    const criterion = criteriaMap[node.criterionId];
    if (!criterion) return 0;

    let expectedValue = 0;
    
    // Safely iterate outcomes that match the current criterion's levels
    // This ensures if we have 'stale' outcomes from a different criterion (though UI should prevent this),
    // they don't interfere.
    criterion.levels.forEach(levelName => {
        const childNode = node.outcomes[levelName];
        if (childNode) {
            const prob = getProbability(option, node.criterionId, levelName);
            if (prob > 0) {
                expectedValue += prob * calculateExpectedUtility(childNode, option, criteriaMap);
            }
        }
    });

    return expectedValue;
  }

  if (node.type === 'linear') {
    let total = node.baseValue;

    Object.entries(node.weights).forEach(([critId, weight]) => {
       const curve = node.curves[critId];
       if (!curve) return;

       let criterionContribution = 0;
       Object.entries(curve).forEach(([level, utilityVal]) => {
           const prob = getProbability(option, critId, level);
           criterionContribution += prob * utilityVal;
       });

       total += weight * criterionContribution;
    });

    return total;
  }

  return 0;
};

export const calculateAllOptions = (project: DecisionProject) => {
    const criteriaMap = project.criteria.reduce((acc, c) => ({ ...acc, [c.id]: c }), {} as Record<string, Criterion>);
    
    return project.options.map(opt => ({
        option: opt,
        score: calculateExpectedUtility(project.root, opt, criteriaMap)
    })).sort((a, b) => b.score - a.score);
};