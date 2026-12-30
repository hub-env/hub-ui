/**
 * Rules for what a React package lacks on purpose, listed in its `parity.json`:
 *
 *   {
 *     "angular": "22.9.2",                 version of the Angular package it matches
 *     "exceptions": {                      items, inputs, outputs and methods
 *       "HubFooTemplateDirective": { "kind": "covered-by", "by": "HubFoo.renderItem" },
 *       "FooDirective": { "kind": "alias-of", "of": "HubFooDirective" },
 *       "HubFooModule.zone": { "kind": "angular-only", "about": "change-detection", "why": "…" }
 *     },
 *     "tests": { "full title of an Angular test": { … same kinds … } }
 *   }
 *
 * `angular-only` is for what has no meaning outside Angular, so the subject comes from a closed list.
 * Being long, hard or unusual is not on it.
 */
import fs from 'node:fs';
import path from 'node:path';

export const SUBJECTS = [
	'change-detection',
	'dependency-injection',
	'modules',
	'reactive-forms',
	'router',
	'signals',
	'template-syntax'
];

/** Without a prototype: a package may export something called `toString`, which every object has. */
const named = (list) => Object.assign(Object.create(null), list);

export function parityOf(lib) {
	const file = path.join(import.meta.dirname, lib, 'parity.json');
	const { exceptions, tests } = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
	return { exceptions: named(exceptions), tests: named(tests) };
}

/** What is wrong with an exception, or null. `exists` tells whether the match it names is there. */
export function problemOf(reason, exists, known) {
	if (reason.kind === 'covered-by') return exists(reason.by ?? '') ? null : `covered by "${reason.by}", which does not exist`;
	if (reason.kind === 'alias-of')
		return known(reason.of ?? '') ? null : `alias of "${reason.of}", which has no match of its own`;
	if (reason.kind !== 'angular-only') return `exception of an unknown kind "${reason.kind}"`;
	if (!SUBJECTS.includes(reason.about)) return `"${reason.about}" is not a subject that only Angular has`;
	return reason.why?.length > 20 ? null : 'the exception does not say why';
}
