import fs from 'node:fs';
const results = JSON.parse(fs.readFileSync(new URL('../dist/styles-check.json', import.meta.url), 'utf8'));
for (const r of results.filter((x) => x.differences)) {
	const groups = new Map();
	for (const [who, prop, a, b] of r.sample) {
		const key = `${who.replace(/^\S*\s/, '')} · ${prop}: ${a} → ${b}`;
		groups.set(key, (groups.get(key) ?? 0) + 1);
	}
	console.log(`\n${r.lib}`);
	[...groups]
		.sort((a, b) => b[1] - a[1])
		.slice(0, 9)
		.forEach(([k, n]) => console.log(`   ×${n} ${k.slice(0, 210)}`));
}
