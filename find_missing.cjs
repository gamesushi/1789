const fs = require('fs');
const content = fs.readFileSync('d:/web/1789/game-app/public/1789.md', 'utf-8');
const lines = content.split('\n');
const regex = /^###\s+(\d+)\s*$/;
const chapters = [];
for (let line of lines) {
    const match = line.match(regex);
    if (match) {
        chapters.push(parseInt(match[1], 10));
    }
}
chapters.sort((a, b) => a - b);
const maxChapter = chapters[chapters.length - 1];
const missing = [];
let currentIdx = 0;
for (let i = 1; i <= maxChapter; i++) {
    if (!chapters.includes(i)) {
        missing.push(i);
    }
}
console.log('Found ' + chapters.length + ' chapters.');
console.log('Max chapter: ' + maxChapter);
console.log('Missing chapters: ' + missing.join(', '));
