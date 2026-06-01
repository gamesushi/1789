import { useEffect, useState } from 'react';
import { parseMarkdown } from './utils/parser';
import { AudioManager } from './utils/audioManager';
import type { GameNode, GameEffect, GlossaryEntry, HistoryStep } from './types';
import GameNodeView from './components/GameNodeView';
import { Loader2, Volume2, VolumeX, History, ChevronRight, Compass, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function App() {
  const [nodes, setNodes] = useState<Record<string, GameNode>>({});
  const [glossary, setGlossary] = useState<GlossaryEntry[]>([]);
  const [isJourneyOpen, setIsJourneyOpen] = useState(false);

  // Init state from localStorage
  const [currentId, setCurrentId] = useState<string>(() => {
    const saved = localStorage.getItem('1789_save_data');
    return saved ? JSON.parse(saved).currentId : '1';
  });
  const [intuition, setIntuition] = useState<number>(() => {
    const saved = localStorage.getItem('1789_save_data');
    return saved ? JSON.parse(saved).intuition : 5;
  });
  const [social, setSocial] = useState<number>(() => {
    const saved = localStorage.getItem('1789_save_data');
    return saved ? JSON.parse(saved).social : 5;
  });
  const [visitedNodes, setVisitedNodes] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('1789_save_data');
    return saved ? new Set(JSON.parse(saved).visitedNodes) : new Set(['1']);
  });
  const [history, setHistory] = useState<HistoryStep[]>(() => {
    const saved = localStorage.getItem('1789_save_data');
    if (saved) {
      const data = JSON.parse(saved);
      if (data && Array.isArray(data.history)) {
        // Compatibility check: string[] or HistoryStep[]
        if (data.history.length > 0 && typeof data.history[0] === 'string') {
          return [{ nodeId: '1', nodeTitle: '欢迎来到1789！' }];
        }
        return data.history;
      }
    }
    return [{ nodeId: '1', nodeTitle: '欢迎来到1789！' }];
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    async function loadGame() {
      try {
        const response = await fetch('/1789.md');
        const text = await response.text();
        const { nodes: parsedNodes, glossary: parsedGlossary } = parseMarkdown(text);
        setNodes(parsedNodes);
        setGlossary(parsedGlossary);
      } catch (e) {
        console.error("Failed to load game", e);
      } finally {
        setIsLoading(false);
      }
    }
    loadGame();

    // Init Audio
    AudioManager.init();
    setIsMuted(AudioManager.getMuteState());

    // Try to play BGM on first click if autoplay failed
    const handleInteraction = () => {
      AudioManager.playBGM();
      window.removeEventListener('click', handleInteraction);
    };
    window.addEventListener('click', handleInteraction);
    return () => window.removeEventListener('click', handleInteraction);
  }, []);

  // Auto-save
  useEffect(() => {
    if (isLoading) return;
    const saveData = {
      currentId,
      intuition,
      social,
      visitedNodes: Array.from(visitedNodes),
      history
    };
    localStorage.setItem('1789_save_data', JSON.stringify(saveData));
  }, [currentId, intuition, social, visitedNodes, history, isLoading]);

  const handleReset = () => {
    if (confirm("确定要重置游戏进度吗？这将清除所有的属性和历史足迹。")) {
      localStorage.removeItem('1789_save_data');
      setIntuition(5);
      setSocial(5);
      setVisitedNodes(new Set(['1']));
      setHistory([{ nodeId: '1', nodeTitle: '欢迎来到1789！' }]);
      setCurrentId('1');
      setIsJourneyOpen(false);
      AudioManager.playSFX('click');
    }
  };

  const toggleMute = () => {
    const muted = AudioManager.toggleMute();
    setIsMuted(muted);
    AudioManager.playSFX('click');
  };

  const handleNavigate = (targetId: string) => {
    const targetNode = nodes[targetId];
    if (targetNode) {
      AudioManager.playSFX('click');

      // Find the choice made from current node to target node
      const currentNode = nodes[currentId];
      let choiceMadeText = '';
      if (currentNode) {
        const choiceFound = currentNode.choices.find(c => c.targetId === targetId);
        if (choiceFound) {
          choiceMadeText = choiceFound.text;
        }
      }

      // Apply effects if not visited
      if (!visitedNodes.has(targetId) && targetNode.effects) {
        targetNode.effects.forEach((effect: GameEffect) => {
          if (effect.type === 'intuition') {
            setIntuition((prev: number) => prev + effect.value);
          } else if (effect.type === 'social') {
            setSocial((prev: number) => prev + effect.value);
          }
        });
      }

      // Calculate step title from node content
      const firstLine = targetNode.content.split('\n')[0] || '';
      // Clean markdown tags
      const cleanTitle = firstLine
        .replace(/[#*`>-]/g, '')
        .replace(/!\[\]\(.*?\)/, '')
        .trim();
      const nodeTitle = cleanTitle.length > 22 ? cleanTitle.substring(0, 20) + '...' : (cleanTitle || `第 ${targetId} 站`);

      // Update history steps
      setHistory((prev: HistoryStep[]) => {
        const updated = [...prev];
        if (updated.length > 0 && choiceMadeText) {
          updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              choiceMade: choiceMadeText
          };
        }
        return [...updated, { nodeId: targetId, nodeTitle }];
      });

      // Mark as visited
      setVisitedNodes((prev: Set<string>) => new Set(prev).add(targetId));
      setCurrentId(targetId);

      // Scroll to top
      window.scrollTo(0, 0);
    } else {
      console.warn(`Node ${targetId} not found`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#060606] flex flex-col items-center justify-center text-gold gap-4">
        <Loader2 className="w-10 h-10 animate-spin" />
        <span className="font-serif tracking-widest text-xs opacity-80">正在整理1789历史书页...</span>
      </div>
    );
  }

  const currentNode = nodes[currentId];

  return (
    <div className="min-h-screen bg-[#070707] text-[#e5e5e5] flex flex-col items-center justify-center p-4 relative overflow-x-hidden">
      
      {/* Background Decorative Frame */}
      <div className="absolute inset-4 border border-neutral-900 pointer-events-none z-0" />
      <div className="absolute inset-6 border border-neutral-900/40 pointer-events-none z-0" />

      {/* Top Header Panel */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-4 z-10">
        <div className="flex flex-col">
          <h1 className="font-serif text-lg md:text-xl font-bold tracking-widest text-gold flex items-center gap-2">
            <Compass className="w-5 h-5 text-gold animate-pulse" />
            追踪 1789 法国大革命
          </h1>
          <span className="text-[10px] text-neutral-500 font-serif tracking-widest uppercase mt-0.5">La Révolution Française 1789 - 1799</span>
        </div>

        <div className="flex gap-2">
          {/* Journey Toggle Button */}
          <button
            onClick={() => setIsJourneyOpen(!isJourneyOpen)}
            onMouseEnter={() => AudioManager.playSFX('hover')}
            className={`px-3 py-1.5 rounded-sm border text-xs font-serif transition-all flex items-center gap-1.5 cursor-pointer ${
              isJourneyOpen 
                ? 'bg-gold text-neutral-950 border-gold shadow-lg shadow-gold/10' 
                : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-gold hover:border-gold'
            }`}
            title="查看我的决策足迹"
          >
            <History className="w-3.5 h-3.5" />
            <span>我的足迹 ({history.length})</span>
          </button>

          {/* Mute Button */}
          <button
            onClick={toggleMute}
            onMouseEnter={() => AudioManager.playSFX('hover')}
            className="p-1.5 bg-neutral-950/60 hover:bg-neutral-900 border border-neutral-800 hover:border-gold text-neutral-400 hover:text-gold rounded-sm transition-all cursor-pointer"
            title={isMuted ? "开启音效" : "静音"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          
          {/* Reset Button */}
          <button
            onClick={handleReset}
            onMouseEnter={() => AudioManager.playSFX('hover')}
            className="px-2.5 py-1.5 bg-crimson/10 hover:bg-crimson/30 text-red-200 text-xs font-serif rounded-sm border border-crimson/30 hover:border-crimson transition-all cursor-pointer"
          >
            重置进度
          </button>
        </div>
      </div>

      {/* Main Node View Frame */}
      <main className="w-full flex justify-center items-center z-10">
        {currentNode ? (
          <GameNodeView
            node={currentNode}
            onNavigate={handleNavigate}
            intuition={intuition}
            social={social}
            glossary={glossary}
          />
        ) : (
          <div className="text-center bg-neutral-950 p-8 border border-neutral-900 rounded double-border max-w-md">
            <h1 className="text-xl font-serif text-crimson mb-4">章节 {currentId} 的历史书页已损毁或不存在</h1>
            <button
              onClick={() => handleNavigate('1')}
              onMouseEnter={() => AudioManager.playSFX('hover')}
              className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-gold rounded border border-neutral-800 hover:border-gold transition-colors font-serif text-sm flex items-center gap-2 mx-auto cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              重新返回起点
            </button>
          </div>
        )}
      </main>

      {/* Slide-out Journey Timeline Panel */}
      <AnimatePresence>
        {isJourneyOpen && (
          <>
            {/* Backdrop cover */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsJourneyOpen(false)}
              className="fixed inset-0 bg-black z-40"
            />

            {/* Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-80 md:w-96 aged-paper-panel shadow-2xl z-50 p-6 flex flex-col justify-between border-l border-[#dcd1b4]"
            >
              <div className="flex flex-col flex-grow overflow-hidden animate-none">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-double border-[#8b7a5f] pb-3 mb-4">
                  <h2 className="font-serif font-bold text-lg text-crimson tracking-wider flex items-center gap-2">
                    <History className="w-5 h-5" />
                    大革命决策足迹
                  </h2>
                  <button 
                    onClick={() => setIsJourneyOpen(false)}
                    className="p-1 text-neutral-600 hover:text-black focus:outline-none transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Timeline List */}
                <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar space-y-4">
                  {history.map((step, idx) => (
                    <div key={idx} className="relative pl-6 flex flex-col text-left group">
                      {/* Timeline dot */}
                      <div className="absolute left-1.5 top-1.5 w-2 h-2 rounded-full bg-crimson border border-[#f5ecd8] z-10 group-hover:scale-125 transition-transform" />
                      
                      {/* Vertical line connecting dots */}
                      {idx < history.length - 1 && (
                        <div className="absolute left-[9px] top-3.5 bottom-[-16px] w-[1px] bg-[#8b7a5f]/40" />
                      )}

                      {/* Content block */}
                      <div className="flex items-baseline justify-between">
                        <span className="font-serif text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                          步骤 {idx + 1} · 章节 {step.nodeId}
                        </span>
                      </div>
                      <span className="font-serif text-sm font-bold text-ink leading-tight mt-0.5">
                        {step.nodeTitle}
                      </span>
                      {step.choiceMade && (
                        <span className="font-serif text-xs text-crimson italic mt-1 bg-[#8b7a5f]/10 px-2 py-0.5 rounded-sm inline-block max-w-max">
                          选择: {step.choiceMade}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Reset warning / tip in footer */}
              <div className="border-t border-[#8b7a5f]/30 pt-4 mt-4 text-[10px] font-sans text-neutral-600 leading-normal text-left">
                提示：历史的洪流如离弦之箭，无法反悔。本面板仅供回顾您的大革命历程与意识形态倾向。若需开辟新征途，请点击顶部的“重置进度”。
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
