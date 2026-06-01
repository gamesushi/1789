import type { GameNode, Choice, GameEffect } from '../types';

export interface GlossaryEntry {
    word: string;
    chinese: string;
    english: string;
    meaning: string;
}

export interface ParsedGame {
    nodes: Record<string, GameNode>;
    glossary: GlossaryEntry[];
}

export function parseMarkdown(text: string): ParsedGame {
    const nodes: Record<string, GameNode> = {};
    const glossary: GlossaryEntry[] = [];

    // Normalize newlines
    const normalizedText = text.replace(/\r\n/g, '\n');

    // Split by "### <ID>"
    const sections = normalizedText.split(/^###\s+(.+)$/gm);

    // sections[0] is preamble before first header.
    if (sections[0].trim()) {
        nodes['intro'] = parseSection('intro', sections[0]);
    }

    // Iterating: sections[1] is ID, sections[2] is content, sections[3] is ID, ...
    for (let i = 1; i < sections.length; i += 2) {
        const id = sections[i].trim();
        const content = sections[i + 1];
        if (id === '名词解释') {
            glossary.push(...parseGlossary(content));
        } else {
            nodes[id] = parseSection(id, content);
        }
    }

    return { nodes, glossary };
}

function parseGlossary(content: string): GlossaryEntry[] {
    const entries: GlossaryEntry[] = [];
    const lines = content.split('\n');
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const colonIdx = trimmed.indexOf('：') !== -1 ? trimmed.indexOf('：') : trimmed.indexOf(':');
        if (colonIdx === -1) continue;
        const head = trimmed.substring(0, colonIdx).trim();
        const meaning = trimmed.substring(colonIdx + 1).trim();

        if (head && meaning) {
            const match = head.match(/^([a-zA-Z\s,;-]+)?\s*(.*?)$/);
            let english = '';
            let chinese = head;
            if (match) {
                english = (match[1] || '').trim().toLowerCase();
                chinese = (match[2] || '').trim();
            }
            entries.push({
                word: head,
                chinese,
                english,
                meaning
            });
        }
    }
    return entries;
}

function parseSection(id: string, content: string): GameNode {
    // 清洗 LaTeX 格式的转录残余符号，以及转义字符
    const cleanContent = content
        .replace(/\\\(?\\triangleright\\\)?/g, ' ▷ ')
        .replace(/\\\(?\\pm\\\)?/g, ' ± ')
        .replace(/\\\(?\\text\{(\d+)\}\\\)?/g, '$1')
        .replace(/\\\((\d+)%\s*\\\)/g, '$1%')
        .replace(/\\\((.*?)\\\)/g, '$1')
        .replace(/\\%/g, '%')
        .replace(/\\~/g, '~')
        .replace(/\\\*/g, '*');

    const lines = cleanContent.split('\n');
    const choices: Choice[] = [];
    const effects: GameEffect[] = extractEffects(cleanContent);
    let image: string | undefined;

    const imageRegex = /!\[\]\((.*?)\)/;
    const imageMatch = cleanContent.match(imageRegex);
    if (imageMatch) {
        const rawPath = imageMatch[1];
        const filename = rawPath.split('/').pop();
        if (filename) {
            image = `/images/${filename}`;
        }
    }

    // Extract Choices
    const choicePattern = /(?:去往|前往|回到|进到|去|到|在|上|向|看|奔向|开往|转道|进到|转往|退到|撤往)\s*(\d{1,3})(?![0-9年])/g;

    lines.forEach(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return;

        const matches: { index: number; text: string; targetId: string }[] = [];
        let match;
        choicePattern.lastIndex = 0;
        while ((match = choicePattern.exec(trimmedLine)) !== null) {
            matches.push({
                index: match.index,
                text: match[0],
                targetId: match[1]
            });
        }

        if (matches.length === 0) return;

        if (matches.length === 1) {
            let text = trimmedLine;
            text = text.replace(/^-\s+/, '').replace(/^\*\s+/, '').replace(/^\d+\.\s+/, '').trim();
            const targetId = matches[0].targetId;
            if (!choices.find(c => c.targetId === targetId)) {
                choices.push({ text, targetId });
            }
        } else {
            for (let i = 0; i < matches.length; i++) {
                const currentMatch = matches[i];
                const targetId = currentMatch.targetId;

                let start = 0;
                if (i > 0) {
                    const prevMatch = matches[i - 1];
                    const endOfPrev = prevMatch.index + prevMatch.text.length;
                    const betweenText = trimmedLine.substring(endOfPrev, currentMatch.index);
                    const splitMatch = betweenText.match(/[。！？；\s]+-?/);
                    if (splitMatch && splitMatch.index !== undefined) {
                        start = endOfPrev + splitMatch.index + splitMatch[0].length;
                    } else {
                        start = endOfPrev + Math.floor(betweenText.length / 2);
                    }
                }

                let end = trimmedLine.length;
                if (i < matches.length - 1) {
                    const nextMatch = matches[i + 1];
                    const betweenText = trimmedLine.substring(currentMatch.index + currentMatch.text.length, nextMatch.index);
                    const splitMatch = betweenText.match(/[。！？；\s]+-?/);
                    if (splitMatch && splitMatch.index !== undefined) {
                        end = currentMatch.index + currentMatch.text.length + splitMatch.index + 1;
                    } else {
                        end = currentMatch.index + currentMatch.text.length + Math.floor(betweenText.length / 2);
                    }
                }

                let text = trimmedLine.substring(start, end).trim();
                text = text.replace(/^-\s+/, '').replace(/^\*\s+/, '').replace(/^\d+\.\s+/, '').trim();
                
                if (!choices.find(c => c.targetId === targetId)) {
                    choices.push({ text, targetId });
                }
            }
        }
    });

    let displayContent = cleanContent.replace(imageRegex, '').trim();

    return {
        id,
        content: displayContent,
        image,
        choices,
        effects
    };
}

function extractEffects(content: string): GameEffect[] {
    const effects: GameEffect[] = [];
    const sentences = content.split(/[。！？]/);

    sentences.forEach(sentence => {
        if (sentence.length > 150) return;

        const isPlayerDirected = /您|你|玩家/.test(sentence);

        const standardGain = /(?:赢得|获得|赚取|增加)(?:了)?\s*(\d+)\s*分\s*(?:的)?\s*(直觉|社会)/g;
        const standardLoss = /(?:丢了|失掉|扣除|扣掉|减少|丧失)(?:了)?\s*(\d+)\s*分\s*(?:的)?\s*(直觉|社会)/g;
        const reverseGain = /(直觉|社会)(?:资本|分|金库)?[^。！？\n]{0,15}(?:赢得|获得|赚取|增加|赚他)(?:了)?\s*(\d+)\s*分/g;
        const reverseLoss = /(直觉|社会)(?:资本|分|金库)?[^。！？\n]{0,15}(?:丢了|失掉|扣除|扣掉|减少|丧失|须扣掉)(?:了)?\s*(\d+)\s*分/g;

        const processMatch = (match: RegExpExecArray, isGain: boolean, typeIdx: number, valIdx: number) => {
            const typeStr = match[typeIdx];
            const valStr = match[valIdx];
            const value = parseInt(valStr, 10) * (isGain ? 1 : -1);
            const type = typeStr.includes('直觉') ? 'intuition' : 'social';

            if (isPlayerDirected || typeIdx === 1) {
                effects.push({ type, value });
            }
        };

        let match;
        standardGain.lastIndex = 0;
        standardLoss.lastIndex = 0;
        reverseGain.lastIndex = 0;
        reverseLoss.lastIndex = 0;

        while ((match = standardGain.exec(sentence)) !== null) processMatch(match, true, 2, 1);
        while ((match = standardLoss.exec(sentence)) !== null) processMatch(match, false, 2, 1);
        while ((match = reverseGain.exec(sentence)) !== null) processMatch(match, true, 1, 2);
        while ((match = reverseLoss.exec(sentence)) !== null) processMatch(match, false, 1, 2);
    });

    return effects;
}
