const fs = require('fs');
const content = fs.readFileSync('d:/web/1789/game-app/dist/new/1789.md', 'utf-8');
const lines = content.split('\n');

// We need to parse chapters.
// The formats are:
// ### \d+
// <!-- \d+ -->
// **\d+**
// <!-- **\d+** -->
// maybe others.

const chapterRegexes = [
    /^###\s+(\d+)\s*$/,
    /^<!--\s+(\d+)\s*-->\s*$/,
    /^\*\*(\d+)\*\*\s*$/,
    /^<!--\s*\*\*(\d+)\*\*\s*-->\s*$/
];

const found = [];
for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    let matched = false;
    for (let r of chapterRegexes) {
        const m = line.match(r);
        if (m) {
            found.push({ lineNum: i + 1, text: line, chapterNum: parseInt(m[1], 10) });
            matched = true;
            break;
        }
    }
}

console.log(JSON.stringify(found, null, 2));
