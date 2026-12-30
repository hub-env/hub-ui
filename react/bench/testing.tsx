/**
 * What the tests get for `@angular/core/testing`: a `TestBed` that mounts everything in one tree of
 * React, with the providers of the test around it, and a fixture that paints when it is told to.
 */
import '@angular/compiler';
import { Component as ReactComponent, createElement, Fragment, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { DOCUMENT } from '@angular/common';
import { afterEach } from 'vitest';
import { HubOutletProvider } from 'react-hub-ui-utils';
import { settle } from './act';
import { pendingWatches, runEffects, setInjector, withView } from './context';
import * as core from './core';
import { asService, Mounted } from './mounted';
import { publish, withdraw } from './sheet';
import { holders, isContext, makers, providedAs, PROVIDER, standInOf, type BenchProvider } from './stand-in';
import { creatingWith, flatten, HostView, useMounted, transformed } from './template';

const { ApplicationRef, ChangeDetectorRef, DestroyRef, ElementRef, Injector, metadata, NgZone } = core;

type Provided = {
	provide: any;
	useValue?: any;
	useClass?: any;
	useFactory?: any;
	useExisting?: any;
	deps?: any[];
	multi?: boolean;
};

/** Reads what a hook or a context gives, from inside the tree. */
function Capture({ read, into }: { read: () => any; into: (value: any) => void }) {
	into(read());
	return null;
}

/** One of our components mounted by itself, with the inputs the test gives it. */
function Alone({ fixture }: { fixture: ComponentFixture<any> }) {
	const known = standInOf(fixture.type)!;
	const mounted = useMounted(null, fixture.type, 0);
	fixture.mounted = mounted;
	mounted.instance = fixture.mountedInstance(mounted);
	let props = mounted.props(fixture.inputs, {});
	props['ref'] = (node: any) => {
		mounted.handle = node;
	};
	if (known.glue.props) props = known.glue.props(props, fixture.inputs);
	if (!known.component) throw new Error(`${known.info.name} has no component in React`);
	return createElement(known.component, props);
}

function Mount({ fixture }: { fixture: ComponentFixture<any> }) {
	return standInOf(fixture.type) ? <Alone fixture={fixture} /> : <>{fixture.view!.render()}</>;
}

/** Leaves the rest of the page alone when a component fails, and gives the error to the test. */
class Catch extends ReactComponent<{ children: ReactNode; failed: (error: unknown) => void }> {
	override state = { failed: false };
	static getDerivedStateFromError = () => ({ failed: true });
	override componentDidCatch(error: unknown) {
		this.props.failed(error);
	}
	override render() {
		return this.state.failed ? null : this.props.children;
	}
}

const keys = new WeakMap<object, number>();
let lastKey = 0;
const keyFor = (token: object): number => keys.get(token) ?? (keys.set(token, ++lastKey), lastKey);

class Bed {
	root: Root | null = null;
	readonly providers: any[] = [];
	readonly declared: any[] = [];
	readonly fixtures = new Set<ComponentFixture<any>>();
	readonly captured = new Map<any, { read: () => any; value?: any; proxy?: any }>();
	readonly created = new Map<any, any>();
	/** Components that the test has changed, with what they said before. */
	readonly overridden = new Map<any, Record<string, any>>();
	#error: { error: unknown } | null = null;
	#painted = 0;

	readonly App = (_: { painted: number }): ReactNode => {
		let tree: ReactNode = (
			<HubOutletProvider>
				{[...this.captured.entries()].map(([token, one]) => (
					<Capture key={keyFor(token)} read={one.read} into={(value) => (one.value = value)} />
				))}
				{[...this.fixtures]
					.filter((fixture) => fixture.shown)
					.map((fixture) => (
						<Fragment key={fixture.id}>
							{createPortal(
								<Catch failed={(error) => (this.#error = { error })}>
									{wrap(<Mount fixture={fixture} />, fixture.providers)}
								</Catch>,
								fixture.surface
							)}
						</Fragment>
					))}
			</HubOutletProvider>
		);
		tree = wrap(tree, this.providers);
		return tree;
	};

	/** Paints everything again, and again while the effects and the queries of the test change something. */
	paint(): void {
		publish();
		for (let round = 0; round < 10; round++) {
			settle(() => {
				runEffects();
				this.root ??= createRoot(document.createElement('div'));
				this.root.render(<this.App painted={this.#painted++} />);
			});
			if (this.#error) {
				const { error } = this.#error;
				this.#error = null;
				throw error;
			}
			const views = [...this.fixtures].filter((one) => one.shown && one.view).map((one) => one.view!);
			views.forEach((view) => view.settle());
			if (!pendingWatches.size && !(round === 0 && views.some((view) => view.early))) return;
		}
	}

	inject(token: any, options?: { optional?: boolean }): any {
		const own = ([...this.providers].reverse().flat(Infinity) as any[]).find((one: any) => one?.provide === token) as
			Provided | undefined;
		if (own) return this.provided(own);
		const known = standInOf(token);
		if (known) {
			if (known.info.kind !== 'service') throw new Error(`${known.info.name} cannot be injected`);
			if (!known.hook && known.glue.create) {
				if (!this.created.has(token)) this.created.set(token, known.glue.create(known.react));
				return this.created.get(token);
			}
			if (!known.hook) throw new Error(`${known.info.name} has no hook in React`);
			return this.#capture(token, () => known.hook!(), known);
		}
		if (isContext(token)) return this.#capture(token, () => useContext(token)).value;
		if (token === DOCUMENT) return document;
		if (token === ApplicationRef) return { tick: () => this.paint() };
		if (token === ChangeDetectorRef) return { markForCheck: () => undefined, detectChanges: () => this.paint() };
		if (token === Injector) return { get: (one: any, fallback?: any) => this.inject(one) ?? fallback };
		if (token === NgZone) return { run: (work: () => any) => work(), runOutsideAngular: (work: () => any) => work() };
		if (token === DestroyRef) return { onDestroy: () => () => undefined };
		if (metadata.get(token)?.['kind'] === 'service') {
			if (!this.created.has(token)) this.created.set(token, new token());
			return this.created.get(token);
		}
		if (options?.optional) return null;
		if (token?.ɵprov?.factory) return token.ɵprov.factory();
		throw new Error(`The bench does not know how to inject ${token?.name ?? token}`);
	}

	provided(own: Provided): any {
		if ('useValue' in own) return own.useValue;
		if (own.useExisting) return this.inject(own.useExisting);
		if (!this.created.has(own.provide))
			this.created.set(
				own.provide,
				own.useClass ? new own.useClass() : own.useFactory(...(own.deps ?? []).map((one) => this.inject(one)))
			);
		return this.created.get(own.provide);
	}

	#capture(token: any, read: () => any, known?: ReturnType<typeof standInOf>): any {
		let one = this.captured.get(token);
		if (!one) {
			one = { read };
			this.captured.set(token, one);
			this.paint();
		}
		if (!known) return one;
		const current = one;
		return (one.proxy ??= asService(known, token.prototype, () => current.value));
	}

	/** A pipe that is a hook in React: something on the page calls it with the last arguments. */
	hookPipe(hook: (...args: any[]) => any): any {
		let args: any[] | null = null;
		const token = {};
		const one = { read: () => (args ? hook(...args) : undefined), value: undefined as any };
		const paint = () => this.paint();
		return {
			transform: (...given: any[]) => {
				const isNew = !args;
				args = given;
				/* It is a component of its own for each pipe, so the hook always runs in the same place. */
				if (isNew) this.captured.set(token, one);
				this.paint();
				return one.value;
			},
			/** What it says now, which may have changed by itself. */
			get value(): any {
				paint();
				return one.value;
			},
			ngOnDestroy: () => {
				if (this.captured.delete(token)) this.paint();
			}
		};
	}

	destroy(): void {
		withdraw();
		/* A test may have cleaned the page by hand already. Angular does not mind, and React would complain. */
		const { removeChild } = Node.prototype;
		Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
			return child.parentNode === this ? (removeChild.call(this, child) as T) : child;
		};
		try {
			if (this.root) settle(() => this.root!.unmount());
		} finally {
			Node.prototype.removeChild = removeChild;
		}
		this.root = null;
		this.fixtures.forEach((fixture) => fixture.container.remove());
		this.fixtures.clear();
		this.captured.clear();
		this.created.clear();
		this.providers.length = 0;
		this.declared.length = 0;
		this.overridden.forEach((meta, type) => metadata.set(type, meta));
		this.overridden.clear();
		pendingWatches.clear();
	}
}

/** Puts around a tree what the providers of a test stand for. */
function wrap(tree: ReactNode, providers: any[]): ReactNode {
	return providers.flat(Infinity).reduceRight<ReactNode>((inside, one: BenchProvider & Provided) => {
		if (one?.[PROVIDER]) return one[PROVIDER](inside);
		const as = providedAs.get(one?.provide);
		if (!as && !isContext(one?.provide)) return inside;
		/* The one the test injects too, so what it spies on is what the page uses. */
		const value = 'useValue' in one || one.useFactory || one.useClass ? bed.provided(one) : undefined;
		if (value === undefined) return inside;
		if (as) return as(value, inside);
		/* Where Angular keeps a signal, React has the value. */
		return <one.provide.Provider value={core.read(value)}>{inside}</one.provide.Provider>;
	}, tree);
}

const bed = new Bed();
makers.pipe = (hook) => bed.hookPipe(hook);
makers.service = (known) => {
	const { info, glue, react } = known;
	const base = info.name.replace(/Service$/, '').replace(/^(?!Hub)/, 'Hub');
	const made = glue.create?.(react) ?? react[`create${base}`]?.() ?? (react[base] && new react[base]());
	if (!made) throw new Error(`${info.name} cannot be created outside a component`);
	return asService(known, {}, () => made);
};
setInjector((token, options) => bed.inject(token, options));
let lastId = 0;

/** Creates a class with `inject()` and the queries ready. */
const create = (type: any, view: HostView): any =>
	withView(view, () => {
		const instance = new type();
		const own = core.members.get(type) ?? {};
		for (const [kind, many] of [
			['ViewChild', false],
			['ViewChildren', true],
			['ContentChild', false],
			['ContentChildren', true]
		] as const)
			for (const [name, [token, options]] of Object.entries(own[kind] ?? {}) as Array<[string, any[]]>)
				Object.defineProperty(instance, name, {
					configurable: true,
					enumerable: true,
					get: () => (many ? view.query(token, options?.read) : view.query(token, options?.read)[0]),
					set: () => undefined
				});
		return instance;
	});
creatingWith(create);

export class ComponentFixture<T> {
	readonly id = lastId++;
	readonly container = document.createElement('div');
	/** Where it is painted: the container, or its shadow when the component asks for one. */
	readonly surface: Element | ShadowRoot = this.container;
	readonly inputs: Record<string, any> = {};
	readonly view: HostView | null = null;
	readonly providers: any[] = [];
	mounted: Mounted | null = null;
	shown = false;
	readonly #instance: any;

	constructor(readonly type: any) {
		this.container.id = `root${this.id}`;
		document.body.appendChild(this.container);
		if (standInOf(type)) this.#instance = this.#direct();
		else {
			const meta = metadata.get(type) ?? {};
			this.providers = [meta['providers'] ?? [], meta['viewProviders'] ?? []];
			if (meta['encapsulation'] === core.ViewEncapsulation.ShadowDom)
				this.surface = this.container.attachShadow({ mode: 'open' });
			this.view = new HostView(type, (view) => create(type, view), bed.declared);
			this.view.element = this.container;
			this.#instance = this.view.instance;
		}
	}

	/** The instance the test holds from the start. The component is mounted when something needs it. */
	#direct(): any {
		const waiting = new Mounted(this.type, () => undefined);
		return new Proxy(Object.create(this.type.prototype), {
			get: (_, name) => {
				if (!this.mounted) this.#show();
				return Reflect.get((this.mounted ?? waiting).instance, name);
			},
			set: (_, name, value) => {
				const input = standInOf(this.type)!.info.inputs[String(name)];
				if (!input) throw new Error(`${this.type.name}.${String(name)} cannot be changed from outside in React`);
				this.inputs[input.alias] = value;
				return true;
			},
			has: (_, name) => Reflect.has((this.mounted ?? waiting).instance, name)
		});
	}
	mountedInstance(mounted: Mounted): any {
		return mounted.instance;
	}

	#show(): void {
		this.shown = true;
		bed.paint();
	}

	get componentInstance(): T {
		return this.#instance;
	}
	get nativeElement(): any {
		if (this.view) return this.container;
		if (!this.shown) this.#show();
		return this.mounted?.element ?? this.container;
	}
	get elementRef(): any {
		return new ElementRef(this.nativeElement);
	}
	get debugElement(): DebugElement {
		return new DebugElement(this.nativeElement, this);
	}
	get componentRef(): any {
		const fixture = this;
		return {
			instance: this.#instance,
			get location() {
				return fixture.elementRef;
			},
			injector: { get: (token: any) => bed.inject(token) },
			changeDetectorRef: this.changeDetectorRef,
			setInput: (alias: string, value: any) => this.setInput(alias, value),
			destroy: () => this.destroy()
		};
	}
	get changeDetectorRef(): any {
		return { detectChanges: () => this.detectChanges(), markForCheck: () => undefined };
	}

	setInput(alias: string, value: any): void {
		const known = standInOf(this.type);
		if (known) {
			const input = Object.values(known.info.inputs).find((one) => one.alias === alias);
			if (!input) throw new Error(`NG0303: ${this.type.name} has no input called ${alias}`);
			this.inputs[alias] = transformed(input, value);
			/* What is read of it comes from its `ref`, which only knows what has been painted. */
			if (known.glue.holds && this.shown) bed.paint();
			return;
		}
		const instance = this.#instance;
		const name = Object.keys(instance).find((key) => (instance[key]?.[core.IN]?.alias ?? key) === alias) ?? alias;
		const target = instance[name];
		if (target?.[core.IN]) (target.write ?? target.set)(value);
		else instance[name] = value;
	}

	detectChanges(): void {
		this.#show();
	}
	autoDetectChanges(): void {
		this.#show();
	}
	async whenStable(): Promise<void> {
		this.#show();
		await Promise.resolve();
		await new Promise<void>((done) => queueMicrotask(done));
		this.#show();
	}
	whenRenderingDone(): Promise<void> {
		return this.whenStable();
	}
	isStable(): boolean {
		return true;
	}
	checkNoChanges(): void {
		/* React has nothing to check. */
	}
	destroy(): void {
		if (!bed.fixtures.delete(this)) return;
		if (this.shown) bed.paint();
		this.view?.instance.ngOnDestroy?.();
		this.container.remove();
	}
}

/**
 * Something a test asks for before the first paint. Angular has already created it by then; React has
 * not, so it is looked for when it is used and the first paint still sees what the test sets up after.
 */
const later = <T extends object>(find: () => T, known: Partial<T> = {}): T =>
	new Proxy({} as T, {
		get: (_, name) => {
			if (Object.hasOwn(known, name)) return known[name as keyof T];
			const found = find();
			const value = Reflect.get(found, name);
			return found instanceof DebugElement && typeof value === 'function' ? value.bind(found) : value;
		},
		set: (_, name, value) => Reflect.set(find(), name, value),
		has: (_, name) => Reflect.has(find(), name)
	});

/** What React keeps in an element that it has painted, by the start of its name. */
const kept = (element: Element, start: string): any =>
	(element as any)[Object.keys(element).find((key) => key.startsWith(start)) ?? ''];

/** Every element inside, those in a shadow too. */
const everyOne = (root: ParentNode): Element[] =>
	[...root.querySelectorAll('*')].flatMap((one) => (one.shadowRoot ? [one, ...everyOne(one.shadowRoot)] : [one]));

/** Whether an element belongs to another one for whoever painted it, wherever it is on the page. */
function isPaintedFrom(element: Element, owner: Element): boolean {
	let node: Element | null = element;
	while (node && !kept(node, '__reactFiber$')) node = node.parentElement;
	for (let at = node && kept(node, '__reactFiber$'); at; at = at.return) {
		if (at.stateNode === owner) return true;
		const place = at.stateNode?.containerInfo;
		if (place && (place === owner || place === owner.shadowRoot)) return true;
	}
	return false;
}

const inner = new WeakMap<object, Mounted>();
/**
 * The component this element is the root of, when another one of the library has painted it. It is
 * only known when its `ref` has the members of the class.
 */
function innerOf(element: Element): Mounted | null {
	for (let at = kept(element, '__reactFiber$')?.return; at && typeof at.type !== 'string'; at = at.return) {
		const type = holders.get(at.elementType);
		const handle = at.ref?.current;
		if (!type || handle?.element !== element) continue;
		const mounted = inner.get(handle) ?? new Mounted(type, () => undefined);
		inner.set(handle, mounted);
		mounted.handle = handle;
		mounted.props(at.memoizedProps, {});
		return mounted;
	}
	return null;
}

/** An element of the page, as the Angular tests look at it. */
export class DebugElement {
	constructor(
		readonly nativeElement: any,
		private readonly fixture: ComponentFixture<any>
	) {}

	#records(): Mounted[] {
		const all = [...bed.fixtures].flatMap((one) => [...(one.view?.mounted ?? []), ...(one.mounted ? [one.mounted] : [])]);
		const own = all.filter((one) => one.element === this.nativeElement);
		const painted = own.length || !holders.size ? null : innerOf(this.nativeElement);
		return painted ? [painted] : own;
	}
	has(type: any): boolean {
		return this.#records().some((one) => one.type === type || (standInOf(type) && standInOf(one.type) === standInOf(type)));
	}
	get name(): string {
		return this.nativeElement.localName;
	}
	get componentInstance(): any {
		if (this.nativeElement === this.fixture.container) return this.fixture.componentInstance;
		const own = this.#records().find((one) => !standInOf(one.type) || standInOf(one.type)!.info.kind === 'component');
		return own ? own.instance : this.fixture.componentInstance;
	}
	get injector(): any {
		return {
			get: (token: any, fallback?: any) => {
				for (let node = this.nativeElement; node; node = node.parentElement) {
					const found = new DebugElement(node, this.fixture)
						.#records()
						.find((one) => one.type === token || (standInOf(token) && standInOf(one.type) === standInOf(token)));
					if (found) return found.instance;
				}
				if (fallback !== undefined && standInOf(token)?.info.kind !== 'service') return fallback;
				return bed.inject(token);
			}
		};
	}
	get children(): DebugElement[] {
		return [...this.nativeElement.children].map((one) => new DebugElement(one, this.fixture));
	}
	get childNodes(): any[] {
		return [...this.nativeElement.childNodes].map((node) => ({ nativeNode: node, nativeElement: node }));
	}
	get parent(): DebugElement | null {
		const node = this.nativeElement.parentElement;
		return node ? new DebugElement(node, this.fixture) : null;
	}
	get classes(): Record<string, boolean> {
		return Object.fromEntries([...this.nativeElement.classList].map((name: string) => [name, true]));
	}
	get styles(): Record<string, string> {
		const { style } = this.nativeElement;
		return Object.fromEntries([...style].map((name: string) => [name, style.getPropertyValue(name)]));
	}
	get attributes(): Record<string, string> {
		return Object.fromEntries([...this.nativeElement.attributes].map((one: Attr) => [one.name, one.value]));
	}
	get properties(): any {
		return this.nativeElement;
	}
	get context(): any {
		return this.componentInstance;
	}

	query(matches: (one: DebugElement) => boolean): DebugElement {
		const found = this.queryAll(matches)[0] ?? null;
		if (found || this.fixture.shown || !this.fixture.view) return found;
		const find = () => {
			if (!this.fixture.shown) this.fixture.detectChanges();
			return this.queryAll(matches)[0];
		};
		return later(find, { componentInstance: later(() => find().componentInstance) });
	}
	queryAll(matches: (one: DebugElement) => boolean): DebugElement[] {
		const { nativeElement } = this;
		const inside = [...everyOne(nativeElement), ...(nativeElement.shadowRoot ? everyOne(nativeElement.shadowRoot) : [])];
		const known = new Set(inside);
		/* A list or a menu that is open somewhere else on the page belongs to its component too. */
		const outside = everyOne(document).filter((one) => !known.has(one) && isPaintedFrom(one, nativeElement));
		return [...inside, ...outside].map((one) => new DebugElement(one, this.fixture)).filter(matches);
	}

	/** Tells an output of one of our components, or sends the event when it is one of the browser. */
	triggerEventHandler(name: string, payload?: any): void {
		const owner = this.#records().find((one) => Object.values(standInOf(one.type)?.info.outputs ?? {}).includes(name));
		if (owner) {
			owner.tell(name, payload);
			return;
		}
		if (payload instanceof Event) {
			this.nativeElement.dispatchEvent(payload);
			return;
		}
		/* With a target that is not on the page, React would not find whom to tell. */
		if (payload?.target && !(payload.target instanceof Node)) {
			const props = kept(this.nativeElement, '__reactProps$') ?? {};
			const listener = Object.keys(props).find((key) => key.toLowerCase() === `on${name}`);
			if (listener) {
				settle(() => props[listener]({ ...payload, nativeEvent: payload }));
				return;
			}
		}
		const event = new Event(name, {
			bubbles: !/^(focus|blur|mouseenter|mouseleave|load|scroll)$/.test(name),
			cancelable: true
		});
		for (const [key, value] of Object.entries(payload ?? {}))
			Object.defineProperty(event, key, { value, configurable: true });
		this.nativeElement.dispatchEvent(event);
	}
}

export const TestBed = {
	configureTestingModule({ imports = [], providers = [], declarations = [] }: Record<string, any> = {}) {
		bed.providers.push(...[providers].flat(Infinity));
		for (const one of flatten([imports, declarations])) {
			if (one?.[PROVIDER] || one?.provide) bed.providers.push(one);
			else bed.declared.push(one);
		}
		return TestBed;
	},
	createComponent<T>(type: new (...args: any[]) => T): ComponentFixture<T> {
		/* Angular adds the styles when it creates the component, before anything is painted. */
		publish();
		const fixture = new ComponentFixture<T>(type);
		bed.fixtures.add(fixture);
		return fixture;
	},
	inject: (token: any, fallback?: any, options?: any): any => bed.inject(token, options ?? fallback),
	runInInjectionContext: <T,>(work: () => T): T => work(),
	overrideProvider(token: any, provider: any) {
		bed.providers.push({ provide: token, ...provider });
		return TestBed;
	},
	/** Changes what a component of the test says of itself, until the end of the test. One of ours has nothing to change. */
	overrideComponent(type: any, { set = {}, add = {}, remove = {} }: Record<string, any>) {
		const meta = metadata.get(type);
		if (!meta) return TestBed;
		if (!bed.overridden.has(type)) bed.overridden.set(type, meta);
		const next: Record<string, any> = { ...meta, ...set };
		for (const [name, value] of Object.entries(add)) next[name] = [next[name] ?? [], value].flat();
		for (const [name, value] of Object.entries(remove))
			next[name] = [next[name] ?? []].flat().filter((one: any) => ![value].flat().includes(one));
		metadata.set(type, next);
		return TestBed;
	},
	compileComponents: () => Promise.resolve(),
	tick: (): void => bed.paint(),
	flushEffects: (): void => bed.paint(),
	resetTestingModule() {
		bed.destroy();
		return TestBed;
	}
};
export const inject = (tokens: any[], work: (...args: any[]) => any) => () => work(...tokens.map((one) => bed.inject(one)));
afterEach(() => void TestBed.resetTestingModule());
