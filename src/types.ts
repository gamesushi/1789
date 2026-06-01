export interface Choice {
    text: string;
    targetId: string;
}

export interface GameEffect {
    type: 'intuition' | 'social';
    value: number;
}

export interface GameNode {
    id: string;
    content: string;
    image?: string;
    choices: Choice[];
    effects?: GameEffect[];
}

export interface GlossaryEntry {
    word: string;
    chinese: string;
    english: string;
    meaning: string;
}

export interface HistoryStep {
    nodeId: string;
    nodeTitle: string;
    choiceMade?: string;
}

export type GameState = {
    currentNodeId: string;
    intuition: number;
    social: number;
    history: HistoryStep[]; // 储存剧情线上的足迹
    visitedNodes: Set<string>;
    nodes: Record<string, GameNode>;
    glossary: GlossaryEntry[];
    loading: boolean;
};

