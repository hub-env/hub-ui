/**
 * Paints with React the templates the Angular tests write, putting each component of ours in the
 * place of the Angular one. It writes what somebody who uses React would: inputs are props, outputs
 * are `onX`, `[(x)]` is a value with its handler, and a template is a function that paints.
 */
import { createElement, Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CssSelector, parseTemplate, SelectorMatcher } from '@angular/compiler';
import { hubMergeProps } from 'react-hub-ui-utils';
import { ElementRef, IN, members, metadata, OUT, read, TemplateRef } from './core';
import { attribute, eventOf, eventProp, parseStyle, styleProperty, toClasses, toStyle } from './dom';
import { assignModel, evaluate, type Names } from './expressions';
import { fieldProps, nativeFieldProps, useControl } from './forms';
import { Mounted } from './mounted';
import { isHook, standInOf, type StandIn } from './stand-in';
import type { View } from './context';

type Locals = Record<string, any>;
type Render = ((context?: any) => ReactNode) & { elementRef?: any };

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const templates = new Map<string, any[]>();
function nodesOf(template: string): any[] {
	if (!templates.has(template)) {
		const { nodes, errors } = parseTemplate(template, 'test.html', { preserveWhitespaces: false });
		if (errors?.length) throw new Error(errors.map(String).join('\n'));
		templates.set(template, nodes);
	}
	return templates.get(template)!;
}

/** Every class a list of `imports` brings, through modules and arrays. */
export function flatten(imports: any): any[] {
	return [imports].flat(Infinity).flatMap((one: any) => {
		if (!one) return [];
		const known = standInOf(one);
		if (known?.info.kind === 'module') return Object.values(known.all?.() ?? {}).filter((each) => standInOf(each));
		const own = metadata.get(one);
		if (own?.['kind'] === 'module') return flatten([own['exports'] ?? [], own['imports'] ?? []]);
		return [one];
	});
}

/** Props of a directive: `hubTooltipPlacement` of `[hubTooltip]` is `placement`, and the main one has no name. */
function shorten(input: string, selector = ''): string {
	const prefix = [...selector.matchAll(/\[([\w-]+)\]/g)].map((m) => m[1]).find((name) => input.startsWith(name));
	const rest = prefix && input.slice(prefix.length);
	return prefix === undefined ? input : rest ? rest[0].toLowerCase() + rest.slice(1) : '';
}

function transformed(info: { transform?: string } | undefined, value: any): any {
	if (info?.transform === 'booleanAttribute')
		return typeof value === 'boolean' ? value : value != null && `${value}` !== 'false';
	if (info?.transform === 'numberAttribute') return value == null || value === '' ? value : Number(value);
	return value;
}

/** What the template says of an element, already worked out. */
interface Written {
	/** Everything written by name, for the inputs of whoever has them. */
	values: Map<string, any>;
	/** The same for the outputs. A two-way binding is in both. */
	handlers: Map<string, (event: any) => void>;
	twoWay: Set<string>;
	/** Names written as plain attributes. */
	attributes: Set<string>;
	forced: Map<string, any>;
	classes: string[];
	style: Record<string, any>;
	references: any[];
	order: number;
	/** The closest `[formGroup]` around the element. */
	group: any;
}

let created = 0;

/** A component that a test wrote, with its template. */
export class HostView implements View {
	readonly mounted = new Set<Mounted>();
	readonly references = new Map<string, any>();
	readonly templates: Render[] = [];
	readonly instance: any;
	element: HTMLElement | null = null;
	/** Something was read before it was on the page, so the view has to be painted again. */
	early = false;
	#after: Array<() => void> = [];
	#matcher = new SelectorMatcher<any>();
	#pipes = new Map<string, (...args: any[]) => any>();
	#meta: Record<string, any>;
	#started = false;

	constructor(
		readonly type: any,
		create: (view: HostView) => any,
		declared: any[] = []
	) {
		this.#meta = metadata.get(type) ?? {};
		for (const one of flatten([this.#meta['imports'] ?? [], declared])) this.#declare(one);
		this.instance = create(this);
	}

	#declare(type: any): void {
		const known = standInOf(type);
		const own = metadata.get(type);
		const pipe = known?.info.pipe ?? (own?.['kind'] === 'pipe' ? own['name'] : undefined);
		if (pipe)
			/* A hook is called right here, while React paints. Any other pipe is made as the test would. */
			this.#pipes.set(pipe, (...args) => (isHook(known?.hook) ? known!.hook!(...args) : new type().transform(...args)));
		const selector = known?.info.selector ?? own?.['selector'];
		if (selector) this.#matcher.addSelectables(CssSelector.parse(selector), type);
	}

	query(token: any, read?: any): any[] {
		const as = (one: Mounted) => (read === ElementRef ? new ElementRef(one.element) : one.instance);
		let found: any[];
		if (token === TemplateRef) found = this.templates;
		else if (typeof token === 'string') {
			const value = this.references.get(token);
			const one = [...this.mounted].find((each) => each.instance === value);
			found = value === undefined ? [] : [one ? as(one) : value instanceof Node ? new ElementRef(value) : value];
		} else
			found = [...this.mounted]
				.filter((one) => one.type === token || standInOf(one.type) === standInOf(token))
				.filter((one) => standInOf(token) || one.type === token)
				.sort((a, b) => a.order - b.order)
				.map(as);
		if (!found.length) this.early = true;
		return found;
	}
	watchQueries(): void {
		/* The results are looked for each time they are read. */
	}
	afterRender(work: () => void): void {
		this.#after.push(work);
	}

	/** Runs what Angular calls once the view is on the page. */
	settle(): void {
		if (!this.#started) {
			this.#started = true;
			this.instance.ngAfterContentInit?.();
			this.instance.ngAfterViewInit?.();
		}
		this.#after.splice(0).forEach((work) => work());
	}

	render(children?: ReactNode): ReactNode {
		if (!this.#started) this.instance.ngOnInit?.();
		this.early = false;
		this.templates.length = 0;
		created = 0;
		const template = this.#meta['template'] ?? '';
		return this.#nodes(nodesOf(template), new Scope(this, { '\0content': children }));
	}

	pipe(name: string): (...args: any[]) => any {
		const found = this.#pipes.get(name);
		if (!found) throw new Error(`There is no pipe called ${name} in the imports of the test`);
		return found;
	}

	/* ------------------------------------------------------------------ nodes */

	#nodes(nodes: any[], scope: Scope, parents: Slots[] = []): ReactNode {
		/* A template can be used before the place where it is written. */
		for (const node of nodes) if (nameOf(node) === 'Template' && node.references.length) this.#template(node, scope);
		const local = new Scope(this, {}, scope);
		const painted = nodes.map((node, index) => <Fragment key={index}>{this.#node(node, local, parents)}</Fragment>);
		return painted.length ? painted : null;
	}

	#node(node: any, scope: Scope, parents: Slots[]): ReactNode {
		const children = (list: any[], locals: Locals = {}) => this.#nodes(list, new Scope(this, locals, scope), parents);
		switch (nameOf(node)) {
			case 'Text':
				return node.value;
			case 'BoundText':
				return evaluate(node.value, scope);
			case 'Element':
				return this.#element(node, scope, parents);
			case 'Template':
				return this.#structure(node, scope, parents);
			case 'Content':
				return (scope.get('\0content') as ReactNode) ?? null;
			case 'IfBlock':
				for (const branch of node.branches) {
					const value = branch.expression ? evaluate(branch.expression, scope) : true;
					if (value)
						return children(
							branch.children,
							branch.expressionAlias ? { [branch.expressionAlias.name]: value } : {}
						);
				}
				return null;
			case 'SwitchBlock': {
				const value = evaluate(node.expression, scope);
				const cases = (group: any) => group.cases;
				const chosen =
					node.groups.find((group: any) =>
						cases(group).some((one: any) => one.expression && evaluate(one.expression, scope) === value)
					) ?? node.groups.find((group: any) => cases(group).some((one: any) => !one.expression));
				return chosen ? children(chosen.children) : null;
			}
			case 'ForLoopBlock': {
				const items = [...(evaluate(node.expression, scope) ?? [])];
				if (!items.length) return node.empty ? children(node.empty.children) : null;
				return items.map((item, index) => {
					const context: Locals = { ...loopContext(index, items.length), [node.item.name]: item };
					for (const variable of node.contextVariables) context[variable.name] = context[variable.value];
					const key = evaluate(node.trackBy, new Scope(this, context, scope));
					return <Fragment key={keyOf(key, index)}>{children(node.children, context)}</Fragment>;
				});
			}
			case 'LetDeclaration':
			case 'LetDeclaration$1':
				scope.locals[node.name] = evaluate(node.value, scope);
				return null;
			case 'DeferredBlock':
				return children(node.children);
			default:
				throw new Error(`The bench does not know the template node ${nameOf(node)}`);
		}
	}

	/** Makes the function that paints a template, and gives it the names it has. */
	#template(node: any, scope: Scope, parents: Slots[] = []): Render {
		const render: Render = (context = {}) => {
			const locals: Locals = {};
			for (const variable of node.variables) locals[variable.name] = context?.[variable.value || '$implicit'];
			return this.#nodes(node.children, new Scope(this, locals, scope), parents);
		};
		for (const reference of node.references) this.references.set(reference.name, render);
		this.templates.push(render);
		return render;
	}

	/** An `<ng-template>` or an element with a `*directive`. */
	#structure(node: any, scope: Scope, parents: Slots[]): ReactNode {
		const attributes = [
			...node.templateAttrs,
			...(node.tagName === 'ng-template' ? [...node.attributes, ...node.inputs] : [])
		];
		const read = new Map<string, any>(
			attributes.map((one: any) => [one.name, typeof one.value === 'string' ? one.value : evaluate(one.value, scope)])
		);
		const inner = (locals: Locals) => {
			const context: Locals = {};
			for (const variable of node.variables) context[variable.name] = locals[variable.value || '$implicit'];
			return this.#nodes(node.children, new Scope(this, context, scope), parents);
		};
		if (read.has('ngIf')) {
			const value = read.get('ngIf');
			if (value) return inner({ $implicit: value, ngIf: value });
			return read.get('ngIfElse')?.() ?? null;
		}
		if (read.has('ngForOf')) {
			const items = [...(read.get('ngForOf') ?? [])];
			const track = read.get('ngForTrackBy');
			return items.map((item, index) => {
				const context = loopContext(index, items.length);
				const plain = Object.fromEntries(Object.entries(context).map(([name, value]) => [name.slice(1), value]));
				return (
					<Fragment key={keyOf(track?.(index, item) ?? item, index)}>{inner({ $implicit: item, ...plain })}</Fragment>
				);
			});
		}
		if (read.has('ngTemplateOutlet')) return read.get('ngTemplateOutlet')?.(read.get('ngTemplateOutletContext')) ?? null;
		const render = this.#template(node, scope, parents);
		const selector = createSelector('ng-template', [...read.keys()], read);
		for (const type of this.#match(selector)) this.#fill(type, render, read, parents, scope, node);
		return null;
	}

	/** Hands a template, or an element, to the component that has a prop for it. */
	#fill(type: any, content: any, written: Map<string, any>, parents: Slots[], scope: Scope, node: any): boolean {
		const known = standInOf(type);
		const owner = known?.info.coveredBy?.split('.');
		if (!known || (!owner?.[1] && !known.glue.fill)) return false;
		const inputs = inputsOf(known, written);
		const named = owner && [...parents].reverse().find((one) => one.names.includes(owner[0]));
		/* Several components may have the same slot, and the parity of the package names one of them. */
		const parent = named ?? (!owner || known.glue.fill ? parents.at(-1) : undefined);
		for (const reference of node.references ?? []) this.references.set(reference.name, content);
		if (!parent) return false;
		if (known.glue.fill) known.glue.fill(parent.props, content, inputs);
		else {
			const isFunction = typeof content === 'function';
			parent.props[owner![1]] =
				isFunction && !/^render[A-Z]/.test(owner![1])
					? content({})
					: !isFunction && /^render[A-Z]/.test(owner![1])
						? () => content
						: content;
		}
		return true;
	}

	#match(selector: CssSelector): any[] {
		const found: any[] = [];
		this.#matcher.match(selector, (_, type) => {
			if (!found.includes(type)) found.push(type);
		});
		return found;
	}

	/* --------------------------------------------------------------- elements */

	#read(node: any, scope: Scope): Written {
		const written: Written = {
			values: new Map(),
			handlers: new Map(),
			twoWay: new Set(),
			attributes: new Set(),
			forced: new Map(),
			classes: [],
			style: {},
			references: node.references,
			order: created++,
			group: scope.get('\0group')
		};
		for (const { name, value } of node.attributes) {
			if (name === 'class') written.classes.push(...toClasses(value));
			else if (name === 'style') Object.assign(written.style, parseStyle(value));
			else {
				written.values.set(name, value);
				written.attributes.add(name);
			}
		}
		for (const { name, type, value, unit } of node.inputs) {
			const result = evaluate(value, scope);
			if (type === 1) written.forced.set(name, result);
			else if (type === 2) written.classes.push(...(result ? [name] : []));
			else if (type === 3) Object.assign(written.style, styleProperty(name, result, unit));
			else if (name === 'class' || name === 'className' || name === 'ngClass') written.classes.push(...toClasses(result));
			else if (name === 'style' || name === 'ngStyle') Object.assign(written.style, toStyle(result));
			/* `[(open)]="open"` with a signal binds what the signal holds. */
			else written.values.set(name, type === 5 ? read(result) : result);
			if (type === 5) written.twoWay.add(name);
		}
		for (const { name, type, handler, target } of node.outputs) {
			const run = (event: any) =>
				type === 2 ? assignModel(handler, event, scope) : evaluate(handler, new Scope(this, { $event: event }, scope));
			written.handlers.set(target ? `${target}:${name}` : name, (event) => {
				if (run(event) === false) event?.preventDefault?.();
			});
		}
		return written;
	}

	#element(node: any, scope: Scope, parents: Slots[]): ReactNode {
		if (node.name === 'ng-content') return (scope.get('\0content') as ReactNode) ?? null;
		const written = this.#read(node, scope);
		scope = withGroup(this, scope, written);
		const names = [...written.values.keys(), ...written.handlers.keys(), ...written.forced.keys()];
		const selector = createSelector(node.name, names, written.values, written.classes);
		const types = this.#match(selector);
		if (node.name === 'ng-container') {
			if (written.values.has('ngTemplateOutlet'))
				return written.values.get('ngTemplateOutlet')?.(written.values.get('ngTemplateOutletContext')) ?? null;
			const content = this.#nodes(node.children, scope, parents);
			return types.some((type) => this.#fill(type, content, written.values, parents, scope, node)) ? null : content;
		}
		const component = types.find((type) => {
			const known = standInOf(type);
			return known ? Boolean(known.component) : metadata.get(type)?.['kind'] === 'component';
		});
		const known = component && standInOf(component);
		const slots: Slots | null = known
			? {
					names: [known.info.name, known.glue.react?.name, shortName(known.info.name)],
					props: {},
					slots: known.glue.slots ?? {}
				}
			: null;
		const own = slots ? [...parents, slots] : parents;
		const loose: any[] = [];
		for (const child of node.children) {
			const slot = slots && nameOf(child) === 'Element' && this.#slotOf(child, slots);
			if (slot) {
				const before = slots.props[slot];
				const content = this.#nodes([child], scope, own);
				slots.props[slot] = before
					? [before, content].map((one, key) => <Fragment key={key}>{one}</Fragment>)
					: content;
			} else loose.push(child);
		}
		const children = this.#nodes(loose, scope, own);
		const painted = createElement(component && !known ? OwnComponent : Element, {
			key: `${node.name}`,
			view: this,
			tag: node.name,
			type: component,
			hooks: types.filter((type) => type !== component && standInOf(type)?.hook),
			own: types.filter((type) => type !== component && !standInOf(type)),
			written,
			slots: slots?.props ?? {},
			content: loose.length ? children : undefined
		} as any);
		const covered = types.some(
			(type) =>
				type !== component && !standInOf(type)?.hook && this.#fill(type, painted, written.values, parents, scope, node)
		);
		return covered ? null : painted;
	}

	/** The slot of its parent an element goes to, by the selector Angular projects it with. */
	#slotOf(child: any, { slots }: Slots): string | undefined {
		const names = [...child.attributes, ...child.inputs].map((one: any) => one.name);
		const values = new Map<string, any>(child.attributes.map((one: any) => [one.name, one.value]));
		const selector = createSelector(child.name, names, values, toClasses(values.get('class')));
		return Object.entries(slots).find(([wanted]) => {
			const matcher = new SelectorMatcher<null>();
			matcher.addSelectables(CssSelector.parse(wanted), null);
			return matcher.match(selector, null);
		})?.[1];
	}
}

interface Slots {
	names: Array<string | undefined>;
	/** Props that the content of the element fills. */
	props: Record<string, any>;
	slots: Record<string, string>;
}

const nameOf = (node: any): string => node.constructor.name.replace(/\$\d+$/, '');
const shortName = (name: string) => name.replace(/(Component|Directive|Service)$/, '');
const keyOf = (value: any, index: number) => (['string', 'number'].includes(typeof value) ? value : index);
const loopContext = (index: number, count: number) => ({
	$index: index,
	$count: count,
	$first: index === 0,
	$last: index === count - 1,
	$even: index % 2 === 0,
	$odd: index % 2 === 1
});

function createSelector(name: string, attributes: string[], values: Map<string, any>, classes: string[] = []): CssSelector {
	const selector = new CssSelector();
	selector.setElement(name);
	for (const one of attributes) {
		const value = values.get(one);
		selector.addAttribute(one, typeof value === 'string' ? value : '');
	}
	classes.forEach((one) => selector.addClassName(one));
	return selector;
}

/** The names a piece of template can read. */
class Scope implements Names {
	constructor(
		private readonly view: HostView,
		readonly locals: Locals,
		private readonly parent?: Scope
	) {}

	get(name: string): any {
		if (Object.hasOwn(this.locals, name)) return this.locals[name];
		if (this.parent) return this.parent.get(name);
		if (name === '$any') return (value: any) => value;
		if (this.view.references.has(name)) return this.view.references.get(name);
		if (name.startsWith('\0')) return undefined;
		if (!(name in this.view.instance)) this.view.early = true;
		const value = this.view.instance[name];
		/* What the instance has as its own is given as it is. A method needs to know whose it is. */
		return typeof value === 'function' &&
			!Object.hasOwn(this.view.instance, name) &&
			!Object.keys(value).length &&
			value.prototype === undefined &&
			!isSignalLike(value)
			? value.bind(this.view.instance)
			: value;
	}
	set(name: string, value: any): void {
		if (Object.hasOwn(this.locals, name)) this.locals[name] = value;
		else if (this.parent) this.parent.set(name, value);
		else this.view.instance[name] = value;
	}
	pipe(name: string): (...args: any[]) => any {
		return this.view.pipe(name);
	}
}
const isSignalLike = (value: any) => typeof value.set === 'function' || Object.getOwnPropertySymbols(value).length > 0;

/** Leaves the group of an element where the controls inside it look for it. */
function withGroup(view: HostView, scope: Scope, { values, group }: Written): Scope {
	const name = values.get('formGroupName') ?? values.get('formArrayName');
	const own = values.get('formGroup') ?? (name == null ? undefined : group?.get([name]));
	return own ? new Scope(view, { '\0group': own }, scope) : scope;
}

/** The inputs of a class among what the template writes, by the name of the class member's alias. */
function inputsOf({ info }: StandIn, values: Map<string, any>): Record<string, any> {
	const found: Record<string, any> = {};
	for (const input of Object.values(info.inputs))
		if (values.has(input.alias)) found[input.alias] = transformed(input, values.get(input.alias));
	return found;
}

/* ------------------------------------------------------------- React components */

interface ElementProps {
	view: HostView;
	tag: string;
	type?: any;
	hooks: any[];
	/** Directives that the test wrote for itself. */
	own: any[];
	written: Written;
	slots: Record<string, any>;
	content?: ReactNode;
}

/** Keeps what the bench knows of a component while it is on the page. */
export function useMounted(view: Pick<HostView, 'mounted'> | null, type: any, order: number): Mounted {
	const [, repaint] = useState(0);
	const [mounted] = useState(() => new Mounted(type, () => repaint((count) => count + 1)));
	mounted.order = order;
	useLayoutEffect(() => {
		view?.mounted.add(mounted);
		return () => void view?.mounted.delete(mounted);
	}, [view, mounted]);
	return mounted;
}

/** An element of the template, or one of our components in the place of the Angular one. */
function Element({ view, tag, type, hooks, own, written, slots, content }: ElementProps) {
	const known: StandIn | undefined = type && standInOf(type);
	const element = useRef<HTMLElement | null>(null);
	const self = useMounted(known ? view : null, type, written.order);
	const used = new Set<string>();
	let props: Record<string, any> = {};

	if (known) {
		for (const input of Object.values(known.info.inputs)) if (written.values.has(input.alias)) used.add(input.alias);
		const outputs = Object.values(known.info.outputs).filter((alias) => written.handlers.has(alias));
		outputs.forEach((alias) => used.add(`(${alias})`));
		props = self.props(
			inputsOf(known, written.values),
			Object.fromEntries(outputs.map((alias) => [alias, written.handlers.get(alias)!]))
		);
		/* `hub-button, [hubButton]` may be written on another element, and then it is that element. */
		const selectors = known.info.selector?.split(',').map((one) => one.trim()) ?? [];
		const onAnother = selectors.some((one) => one.includes('[')) && !selectors.includes(tag);
		if (known.info.kind === 'directive' || onAnother) props = { as: tag, ...props };
	}

	/* The hooks of an element are always the same ones, because they are written in its template. */
	const records: Mounted[] = [];
	for (const hook of hooks) {
		const tool = standInOf(hook)!;
		const record = useMounted(view, hook, written.order);
		records.push(record);
		for (const input of Object.values(tool.info.inputs)) if (written.values.has(input.alias)) used.add(input.alias);
		const outputs = Object.values(tool.info.outputs).filter((alias) => written.handlers.has(alias));
		outputs.forEach((alias) => used.add(`(${alias})`));
		const inputs = record.props(
			inputsOf(tool, written.values),
			Object.fromEntries(outputs.map((alias) => [alias, written.handlers.get(alias)!]))
		);
		const result = tool.glue.call ? tool.glue.call(tool.hook, inputs) : callHook(tool, inputs);
		record.handle = result;
		/* A hook that also gives methods keeps the props of the element apart. */
		const { ref, ...rest } = result?.props ?? result ?? {};
		const passed = Object.fromEntries(
			Object.entries(rest).filter(([name]) =>
				/^(on[A-Z]|aria-|data-)|^(className|style|id|role|title|tabIndex|type|disabled|href|htmlFor|children)$/.test(
					name
				)
			)
		);
		props = hubMergeProps(props, ref ? { ...passed, ref } : passed);
	}

	for (const type of own) {
		const record = useMounted(view, type, written.order);
		record.instance ??= createOwn(type, view as HostView);
		writeInputs(type, record.instance, written.values);
		records.push(record);
	}

	const control = useControl(written.values, written.handlers, written.group);
	if (control) {
		['formControl', 'ngModel', 'ngModelOptions', 'name'].forEach((name) => used.add(name));
		/* On an element of the browser it stays written, and tests look for it. */
		if (known) {
			used.add('formControlName');
			props = hubMergeProps(fieldProps(control, known.glue.states), props);
		}
	}
	if (written.values.has('formGroup')) used.add('formGroup');

	const native: Array<[string, (event: any) => void]> = [];
	const properties: Array<[string, any]> = [];
	for (const [name, value] of [...written.values, ...written.forced]) {
		if (used.has(name) || /^(ng[A-Z]|routerLink)/.test(name)) continue;
		if (hooks.some((hook) => standInOf(hook)?.info.selector?.includes(`[${name}]`)) || own.length)
			if (value === '') continue;
		if (known?.info.selector?.includes(`[${name}]`)) continue;
		if (name === 'innerHTML') props['dangerouslySetInnerHTML'] = { __html: value };
		else if (name === 'textContent') content = value;
		else if (!known && ['value', 'checked', 'indeterminate', 'selectedIndex', 'scrollTop'].includes(name))
			properties.push([name, value]);
		else {
			const [prop, said] = attribute(name, value);
			if (said !== undefined) props[prop] = said;
		}
	}
	for (const [name, handler] of written.handlers) {
		if (used.has(`(${name})`) || (control && /^ngModel/.test(name))) continue;
		const [target, event] = name.includes(':') ? name.split(':') : [null, name];
		const { type: kind, matches } = eventOf(event);
		const listen = (one: any) => {
			if (matches(one)) handler(one);
		};
		const prop = target ? null : eventProp(kind, listen);
		if (prop) props = hubMergeProps(props, { [prop[0]]: prop[1] });
		else native.push([name.replace(event, kind), listen]);
	}
	if (control && !known) {
		const field = nativeFieldProps(control, element, written.values.get('type'));
		properties.push(...field.properties);
		native.push(...field.listeners);
		if (field.disabled) props['disabled'] = true;
	}

	const latest = useRef(native);
	latest.current = native;
	const names = native.map(([name]) => name).join();
	useLayoutEffect(() => {
		const node = known ? self.element : element.current;
		const stop = latest.current.map(([name], index) => {
			const [target, event] = name.includes(':') ? name.split(':') : [null, name];
			const place: EventTarget | null =
				target === 'window' ? window : target === 'document' ? document : target === 'body' ? document.body : node;
			const listener = (one: any) => latest.current[index][1](one);
			place?.addEventListener(event, listener);
			return () => place?.removeEventListener(event, listener);
		});
		return () => stop.forEach((work) => work());
	}, [names, known, self]);
	useLayoutEffect(() => {
		const node: any = element.current;
		if (node && !known) for (const [name, value] of properties) if (node[name] !== value) node[name] = value ?? '';
	});

	const classes = [...written.classes, ...toClasses(props['className'])].join(' ');
	if (classes) props['className'] = classes;
	else delete props['className'];
	if (Object.keys(written.style).length) props['style'] = { ...written.style, ...props['style'] };

	const attach = (node: any) => {
		if (known) self.handle = node;
		element.current = known ? self.element : node;
		records.forEach((record) => (record.at = element.current));
		for (const { name, value } of written.references) {
			const record = value
				? [self, ...records].find((one) => standInOf(one.type)?.info.exportAs === value)
				: known
					? self
					: null;
			if (node) view.references.set(name, record ? record.instance : element.current);
			else view.references.delete(name);
		}
		if (node && own.length) view.afterRender(() => undefined);
	};
	const ref = useRef(attach);
	ref.current = attach;
	const [stable] = useState(() => (node: any) => ref.current(node));
	props = hubMergeProps(props, { ref: stable });

	if (known) {
		Object.assign(props, slots);
		if (known.glue.props) props = known.glue.props(props, Object.fromEntries(written.values), written.group);
		return createElement(known.component!, props, content);
	}
	if (tag.includes('-') && props['className']) {
		props['class'] = props['className'];
		delete props['className'];
	}
	return createElement(tag, props, content);
}

/** Calls a hook as it is documented: the main input first, when it has one, and the rest together. */
function callHook({ hook, info }: StandIn, props: Record<string, any>): any {
	const options: Record<string, any> = {};
	let main: any[] = [];
	const hasMain = Object.values(info.inputs).some((input) => shorten(input.alias, info.selector) === '');
	if (hasMain) main = [undefined];
	for (const [name, value] of Object.entries(props)) {
		const short = /^on[A-Z]/.test(name) ? name : shorten(name, info.selector);
		if (short) options[short] = value;
		else main = [value];
	}
	return hook!(...main, options);
}

/** Gives the inputs of a class that the test wrote what the template has for them. */
function writeInputs(type: any, instance: any, values: Map<string, any>): void {
	for (const [name, value] of Object.entries(instance) as Array<[string, any]>) {
		const alias = value?.[IN]?.alias ?? name;
		if (value?.[IN] && values.has(alias)) (value.write ?? value.set)(values.get(alias));
	}
	for (const name of Object.keys(members.get(type)?.['Input'] ?? {})) if (values.has(name)) instance[name] = values.get(name);
}

/** A component that the test wrote for itself, inside the one it mounts. */
function OwnComponent({ view, tag, type, written, content }: ElementProps) {
	const [inner] = useState(() => new HostView(type, (self) => createOwn(type, self)));
	const mounted = useMounted(view, type, written.order);
	mounted.instance = inner.instance;
	const declared = members.get(type) ?? {};
	for (const [name, value] of Object.entries(inner.instance)) {
		const options = (value as any)?.[IN];
		const alias = options?.alias ?? name;
		if (options && written.values.has(alias)) ((value as any).write ?? (value as any).set)(written.values.get(alias));
	}
	for (const name of Object.keys(declared['Input'] ?? {}))
		if (written.values.has(name)) inner.instance[name] = written.values.get(name);
	const latest = useRef(written);
	latest.current = written;
	useLayoutEffect(() => {
		const stop = Object.entries(inner.instance).flatMap(([name, value]: [string, any]) => {
			const isOutput = value?.[OUT] || name in (declared['Output'] ?? {});
			if (!isOutput) return [];
			const alias = value[IN] ? `${value[IN].alias ?? name}Change` : (value[OUT]?.alias ?? name);
			return [value.subscribe((one: any) => latest.current.handlers.get(alias)?.(one))];
		});
		inner.settle();
		return () => {
			stop.forEach((one) => one.unsubscribe());
			inner.instance.ngOnDestroy?.();
		};
	}, [inner, declared]);
	const classes = written.classes.join(' ');
	const attributes = Object.fromEntries([...written.attributes].map((name) => attribute(name, written.values.get(name))));
	return createElement(
		tag,
		{
			...attributes,
			...(classes ? { [tag.includes('-') ? 'class' : 'className']: classes } : {}),
			ref: (node: HTMLElement | null) => {
				mounted.at = node;
				for (const { name } of written.references) if (node) view.references.set(name, inner.instance);
			}
		},
		inner.render(content)
	);
}

/** A component of the test that is handed over as a value, such as the content of a dialog. */
function Loose({ type, inputs }: { type: any; inputs: Record<string, any> }) {
	const [view] = useState(() => new HostView(type, (self) => createOwn(type, self)));
	writeInputs(type, view.instance, new Map(Object.entries(inputs)));
	useLayoutEffect(() => {
		view.settle();
		return () => view.instance.ngOnDestroy?.();
	}, [view]);
	const tag = metadata.get(type)?.['selector']?.match(/^[\w-]+$/)?.[0] ?? 'ng-component';
	return createElement(tag, {}, view.render());
}

/** What React paints for something Angular takes as content: a class, a template or a text. */
export function contentOf(value: any, context: Record<string, any> = {}): ReactNode {
	const known = standInOf(value);
	if (known?.component) return createElement(known.component, context);
	if (typeof value === 'function') return metadata.has(value) ? <Loose type={value} inputs={context} /> : value(context);
	return value;
}

let createOwn: (type: any, view: HostView) => any = (type) => new type();
/** Lets the test bed say how a class is created, with its injector ready. */
export const creatingWith = (create: typeof createOwn): void => void (createOwn = create);

export { capital, shorten, transformed };
