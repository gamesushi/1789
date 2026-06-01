
import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import type { GameNode, GlossaryEntry } from '../types';
import { Scroll, Feather, Map, RotateCcw, Award, ShieldAlert } from 'lucide-react';
import { AudioManager } from '../utils/audioManager';

interface Props {
    node: GameNode;
    onNavigate: (id: string) => void;
    intuition: number;
    social: number;
    glossary: GlossaryEntry[];
}

export default function GameNodeView({ node, onNavigate, intuition, social, glossary }: Props) {
    // 1. Delta Stats Floating Number Logic
    const [intDelta, setIntDelta] = useState<number | null>(null);
    const [socDelta, setSocDelta] = useState<number | null>(null);
    const [intKey, setIntKey] = useState(0);
    const [socKey, setSocKey] = useState(0);

    const prevIntRef = useRef(intuition);
    const prevSocRef = useRef(social);

    useEffect(() => {
        const diff = intuition - prevIntRef.current;
        if (diff !== 0) {
            setIntDelta(diff);
            setIntKey(prev => prev + 1);
        }
        prevIntRef.current = intuition;
    }, [intuition]);

    useEffect(() => {
        const diff = social - prevSocRef.current;
        if (diff !== 0) {
            setSocDelta(diff);
            setSocKey(prev => prev + 1);
        }
        prevSocRef.current = social;
    }, [social]);

    // Handle button hover sound
    const handleBtnHover = () => {
        AudioManager.playSFX('hover');
    };

    // 2. Game Ending Screen Logic
    const isGameOver = intuition <= 0 || social <= 0;
    const isVictory = node.id === '38' || node.id === '尾声';

    if (isGameOver) {
        return (
            <div className="max-w-xl w-full bg-[#111] border-2 border-crimson/50 rounded-sm shadow-2xl p-8 text-center double-border flex flex-col items-center">
                <ShieldAlert className="w-16 h-16 text-crimson mb-4 animate-pulse" />
                <h1 className="font-serif font-bold text-2xl text-crimson tracking-wider mb-2">您的政治生涯在此终结！</h1>
                <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-crimson to-transparent my-4" />
                <p className="font-serif text-[#bbb] leading-relaxed text-sm text-left mb-6">
                    在这场狂风暴雨的法兰西大革命中，您的资本已彻底耗尽。
                    {intuition <= 0 ? " 您失去了对危险政治局势的敏锐直觉，在一次致命的议会辩论中发表了错误的见解，被指控为共和国的敌人。" : ""}
                    {social <= 0 ? " 您失去了革命群众与政坛同仁的信任，变得孤立无援。长裤党视您为投机分子，或者贵族们判定您是无信的叛徒。" : ""}
                    在凄凉的嘎吱声中，革命法庭签发了通缉令。在一片混乱的呐喊声中，您被押上了断头台……
                </p>
                <button
                    onClick={() => onNavigate('1')}
                    onMouseEnter={handleBtnHover}
                    className="px-6 py-3 bg-crimson hover:bg-red-800 text-white font-serif text-sm tracking-widest rounded-sm border border-red-700 hover:border-white transition-all shadow-lg flex items-center gap-2 group cursor-pointer"
                >
                    <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                    重写历史（重新开始）
                </button>
            </div>
        );
    }

    if (isVictory) {
        return (
            <div className="max-w-2xl w-full bg-[#151515] border-2 border-gold/50 rounded-sm shadow-2xl p-8 text-center double-border flex flex-col items-center">
                <Award className="w-16 h-16 text-gold mb-4 animate-bounce" />
                <h1 className="font-serif font-bold text-3xl text-gold tracking-widest mb-2">革命终章 · 伟业已成</h1>
                <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-gold to-transparent my-4" />
                <p className="font-serif text-[#ddd] leading-relaxed text-sm text-left mb-6">
                    雾月十八日，大炮轰碎了旧制度的重重阻碍，波拿巴将军将秩序与和平带回了法兰西。
                    在这场浩荡十载的伟大学说与流血斗争中，您成功地保全了自身，引导了法兰西政治巨轮摆脱动荡，迈向稳定。
                    您最终赢得了 **{intuition} 分直觉资本** 与 **{social} 分社会资本**，成为了这场大革命洪流里当之无愧的传奇政治家！
                </p>
                
                {node.id === '38' ? (
                    <button
                        onClick={() => onNavigate('尾声')}
                        onMouseEnter={handleBtnHover}
                        className="px-6 py-3 bg-gold hover:bg-[#b5922c] text-neutral-950 font-serif font-bold text-sm tracking-widest rounded border border-yellow-500 transition-all shadow-lg cursor-pointer animate-pulse"
                    >
                        阅读大革命《尾声》与成就说明
                    </button>
                ) : (
                    <button
                        onClick={() => onNavigate('1')}
                        onMouseEnter={handleBtnHover}
                        className="px-6 py-3 bg-neutral-800 hover:bg-neutral-700 text-gold font-serif text-sm tracking-widest rounded border border-neutral-700 hover:border-gold transition-all shadow-lg flex items-center gap-2 cursor-pointer"
                    >
                        <RotateCcw className="w-4 h-4" />
                        再历狂澜（重新开始）
                    </button>
                )}
            </div>
        );
    }

    // Process glossary tags in markdown content
    // Convert `贵族(noblesse*)` or `教士(clergé\*)` to `[贵族](glossary:noblesse)`
    const processedContent = node.content.replace(
        /([^\s()]+)\(([a-zA-Z\s,;-]+)\\?\*\)/g,
        '[$1](glossary:$2)'
    );

    return (
        <div className="max-w-4xl w-full bg-[#161616] border border-neutral-800 shadow-2xl rounded-sm overflow-hidden flex flex-col md:flex-row min-h-[600px] transition-all relative">
            
            {/* Left Panel: Image & Status */}
            <div className="md:w-1/2 relative bg-black flex flex-col border-b md:border-b-0 md:border-r border-neutral-800">
                {node.image ? (
                    <div className="flex-grow relative max-h-[300px] md:max-h-[480px] overflow-hidden flex items-center justify-center bg-neutral-950">
                        <img
                            src={node.image}
                            alt="Scene Illustration"
                            loading="eager"
                            className="w-full h-full object-cover opacity-75 object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-transparent to-black/30 pointer-events-none" />
                    </div>
                ) : (
                    <div className="flex-grow flex flex-col items-center justify-center bg-[#111] py-12">
                        <Map className="w-16 h-16 text-neutral-800 mb-2" />
                        <span className="text-xs text-neutral-600 font-serif tracking-wider">MAP OF PARIS 1789</span>
                    </div>
                )}

                {/* Stats Panel */}
                <div className="p-4 bg-[#121212] border-t border-neutral-800 flex justify-around text-xs tracking-wider relative overflow-visible">
                    {/* Intuition Stat */}
                    <div className="flex items-center gap-3 relative overflow-visible animate-pulse" title="直觉资本：评估局势的眼光">
                        <div className="p-2 bg-neutral-900 border border-neutral-800 rounded-sm">
                            <Feather className="w-4 h-4 text-gold" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-neutral-500 font-serif text-[10px]">INTUITION</span>
                            <span className="text-sm font-serif font-bold text-gold relative">
                                {intuition}
                                <AnimatePresence>
                                    {intDelta !== null && (
                                        <span
                                            key={intKey}
                                            className={`absolute left-8 -top-1 font-sans text-xs font-bold animate-float-up ${
                                                intDelta > 0 ? 'text-green-500' : 'text-crimson'
                                            }`}
                                        >
                                            {intDelta > 0 ? `+${intDelta}` : intDelta}
                                        </span>
                                    )}
                                </AnimatePresence>
                            </span>
                        </div>
                    </div>

                    {/* Social Stat */}
                    <div className="flex items-center gap-3 relative overflow-visible" title="社会资本：人民与同僚的信赖">
                        <div className="p-2 bg-neutral-900 border border-neutral-800 rounded-sm">
                            <Scroll className="w-4 h-4 text-gold" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-neutral-500 font-serif text-[10px]">SOCIAL</span>
                            <span className="text-sm font-serif font-bold text-gold relative">
                                {social}
                                <AnimatePresence>
                                    {socDelta !== null && (
                                        <span
                                            key={socKey}
                                            className={`absolute left-8 -top-1 font-sans text-xs font-bold animate-float-up ${
                                                socDelta > 0 ? 'text-green-500' : 'text-crimson'
                                            }`}
                                        >
                                            {socDelta > 0 ? `+${socDelta}` : socDelta}
                                        </span>
                                    )}
                                </AnimatePresence>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Panel: Text & Choices */}
            <div className="md:w-1/2 p-6 md:p-8 flex flex-col font-serif relative bg-[#161616]">
                {/* Vintage large page index label */}
                <div className="absolute top-0 right-0 p-4 text-neutral-800 text-6xl font-bold font-serif opacity-30 select-none pointer-events-none">
                    {node.id}
                </div>

                {/* Narrative content block with transition */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={node.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                        className="flex-grow flex flex-col justify-between"
                    >
                        <div className="prose prose-invert max-w-none text-[#ccc] font-serif text-sm leading-relaxed mb-6 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
                            <ReactMarkdown
                                components={{
                                    a: ({ href, children }) => {
                                        if (href && href.startsWith('glossary:')) {
                                            const english = href.replace('glossary:', '').toLowerCase();
                                            return (
                                                <GlossaryButton
                                                    english={english}
                                                    text={String(children)}
                                                    glossary={glossary}
                                                />
                                            );
                                        }
                                        return (
                                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                                                {children}
                                            </a>
                                        );
                                    },
                                    p: ({ children }) => <p className="mb-4 text-justify font-serif leading-relaxed">{children}</p>,
                                    strong: ({ children }) => <strong className="text-gold font-bold">{children}</strong>,
                                    h1: ({ children }) => <h1 className="text-xl font-bold tracking-widest text-gold mb-4 border-b border-neutral-800 pb-2">{children}</h1>,
                                    h2: ({ children }) => <h2 className="text-lg font-bold text-gold/90 mt-4 mb-2">{children}</h2>
                                }}
                            >
                                {processedContent}
                            </ReactMarkdown>
                        </div>

                        {/* Choices Area */}
                        <div className="space-y-3 mt-4">
                            {node.choices.map((choice, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => onNavigate(choice.targetId)}
                                    onMouseEnter={handleBtnHover}
                                    className="w-full text-left p-3.5 bg-neutral-900/60 hover:bg-neutral-800/80 border-l border-neutral-800 hover:border-gold transition-all duration-300 group rounded-sm shadow-sm flex items-center justify-between cursor-pointer"
                                >
                                    <span className="text-[#ddd] group-hover:text-gold transition-colors font-serif text-xs md:text-sm leading-snug max-w-[80%]">
                                        {choice.text}
                                    </span>
                                    <span className="text-[10px] text-neutral-600 font-sans group-hover:text-gold uppercase tracking-widest border border-neutral-800 group-hover:border-gold px-1.5 py-0.5 rounded-sm transition-all select-none">
                                        GO TO {choice.targetId}
                                    </span>
                                </button>
                            ))}

                            {node.choices.length === 0 && (
                                <div className="text-center text-crimson italic p-4 bg-crimson/5 rounded-sm border border-crimson/20">
                                    这里便是历史的分水岭吗？（未检测到后续去向）
                                    <br />
                                    <button 
                                        onClick={() => onNavigate('1')} 
                                        onMouseEnter={handleBtnHover}
                                        className="mt-4 px-4 py-1.5 bg-neutral-800 text-xs font-bold text-gold rounded border border-neutral-700 hover:border-gold transition-colors cursor-pointer"
                                    >
                                        重写历史（重新开始）
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

// Internal Sub-component for interactive glossary links
interface GlossaryButtonProps {
    text: string;
    english: string;
    glossary: GlossaryEntry[];
}

function GlossaryButton({ text, english, glossary }: GlossaryButtonProps) {
    const [isOpen, setIsOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    // Normalize comparison
    const entry = glossary.find(g => {
        const engClean = english.trim().toLowerCase();
        const gEngClean = g.english.trim().toLowerCase();
        return (
            gEngClean.includes(engClean) || 
            engClean.includes(gEngClean) || 
            g.chinese.includes(text) ||
            text.includes(g.chinese)
        );
    });

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                popoverRef.current && 
                !popoverRef.current.contains(event.target as Node) &&
                buttonRef.current &&
                !buttonRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    if (!entry) {
        return <span className="font-serif border-b border-dashed border-neutral-600 text-neutral-400">{text}</span>;
    }

    return (
        <span className="relative inline-block overflow-visible">
            <button
                ref={buttonRef}
                onClick={() => setIsOpen(!isOpen)}
                onMouseEnter={() => AudioManager.playSFX('hover')}
                className="font-serif font-bold text-gold hover:text-red-400 border-b border-dashed border-gold hover:border-red-400 transition-colors cursor-help focus:outline-none select-none"
            >
                {text}
            </button>
            
            {isOpen && (
                <div
                    ref={popoverRef}
                    className="absolute z-50 left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0 mt-2 w-72 aged-paper-panel p-4 rounded-sm shadow-2xl text-ink text-left"
                >
                    <div className="font-serif font-bold text-base border-b border-double border-[#8b7a5f] pb-1 mb-2 flex justify-between items-center text-crimson">
                        <span className="capitalize">{entry.word}</span>
                        <button onClick={() => setIsOpen(false)} className="text-xs text-neutral-600 hover:text-black focus:outline-none p-1">✕</button>
                    </div>
                    <p className="font-sans text-xs leading-relaxed text-neutral-800">
                        {entry.meaning}
                    </p>
                </div>
            )}
        </span>
    );
}

