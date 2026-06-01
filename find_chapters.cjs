const fs = require('fs');
const content = fs.readFileSync('d:/web/1789/game-app/public/1789.md', 'utf-8');
const lines = content.split('\n');
const regex = /^#+\s*第([一二三四五六七八九十百零0-9]+)章/i;
const chapters = [];
for (let line of lines) {
    const match = line.match(regex);
    if (match) {
        chapters.push(match[1]);
    }
}
console.log(chapters.join(', '));
