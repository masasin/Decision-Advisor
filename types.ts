// Core Entities

export type Level = string;

export interface Criterion {
  id: string;
  name: string;
  levels: Level[];
}

export type ProbabilityDistribution = Record<string, number>; // Level -> Probability (0-100)

export interface Option {
  id: string;
  name: string;
  // Map<CriterionId, ProbabilityDistribution>
  distributions: Record<string, ProbabilityDistribution>;
}

// Decision Tree / Utility Model Nodes

export type NodeType = 'value' | 'split' | 'linear';

export interface BaseNode {
  id: string;
  type: NodeType;
  parentId?: string;
}

// Leaf node: Returns a static utility value
export interface ValueNode extends BaseNode {
  type: 'value';
  value: number;
}

// Split node: Branches based on a specific criterion
export interface SplitNode extends BaseNode {
  type: 'split';
  criterionId: string;
  // Map<LevelName, Node>
  outcomes: Record<string, Node>;
  // Cache for other criteria choices to prevent data loss
  // criterionId -> { level -> Node }
  snapshots?: Record<string, Record<string, Node>>;
}

// Linear node: Base value + Weighted sum of sub-utilities
export interface LinearNode extends BaseNode {
  type: 'linear';
  baseValue: number;
  // Map<CriterionId, Weight>
  weights: Record<string, number>;
  // Map<CriterionId, Map<LevelName, UtilityValue>>
  curves: Record<string, Record<string, number>>;
}

export type Node = ValueNode | SplitNode | LinearNode;

export interface DecisionProject {
  id: string;
  name: string;
  lastModified: number;
  criteria: Criterion[];
  options: Option[];
  root: Node;
}

export interface AppState {
  projects: DecisionProject[];
  currentProjectId: string;
  darkMode: boolean;
}