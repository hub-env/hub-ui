import type { ComponentType, Context, ReactNode } from 'react';

/** An input as the Angular class declares it. */
export interface InputInfo {
	alias: string;
	required?: boolean;
	model?: boolean;
	/** Read through a `linkedSignal`, which the component itself or a test can write until the input changes. */
	linked?: boolean;
	/** Declared with `@Input()`, so an instance gives its value and not a signal. */
	plain?: boolean;
	transform?: string;
	initial?: unknown;
}

/** What the plugin reads from the source of an Angular class. */
export interface ClassInfo {
	lib: string;
	name: string;
	kind: 'component' | 'directive' | 'pipe' | 'service' | 'module';
	selector?: string;
	exportAs?: string;
	pipe?: string;
	inputs: Record<string, InputInfo>;
	outputs: Record<string, string>;
	signals: string[];
	methods: string[];
	fields: string[];
	/** `HubBoard.renderCard`, from the `parity.json` of the package. */
	coveredBy?: string;
}

/** What a package says in its `bench.tsx` about one Angular name, when the name alone is not enough. */
export interface Glue {
	/** What to mount, or the hook to call, when it is not the one with the same name. */
	react?: any;
	/** For a field with a control: whether it also shows its errors, and so takes them and `touched`. */
	states?: boolean | 'own';
	/** Slots of a component: the selector Angular projects by, and the prop React has for it. */
	slots?: Record<string, string>;
	/** Changes the props before they reach React. `group` is the closest `[formGroup]` around the element. */
	props?: (props: Record<string, any>, inputs: Record<string, any>, group?: any) => Record<string, any>;
	/** For a directive that ends up in a prop of another component: writes it there. */
	fill?: (props: Record<string, any>, content: any, inputs: Record<string, any>) => void;
	/**
	 * Whether its `ref` has the members of the class: its inputs as functions and its outputs as
	 * emitters. The tests then read there what the component has decided, and not what it was given.
	 */
	holds?: boolean;
	/** Members an instance has in Angular and React gives in another way. */
	instance?: (
		handle: any,
		props: Record<string, any>,
		/** Gives an input a value, for a member that does so in Angular. */
		assign: (input: string, value: any) => void
	) => Record<string, any>;
	/** For a hook: how it is called. By default, with the main input and an object with the rest. */
	call?: (hook: any, inputs: Record<string, any>) => Record<string, any>;
	/**
	 * The element that does the same around the application: for a `provideX()`, which gives its
	 * arguments, or for a token or a service that the test provides, which gives its value.
	 */
	provider?: (args: any[], children: ReactNode, react: Record<string, any>) => ReactNode;
	/** For a service: how to create one outside a component. */
	create?: (react: Record<string, any>) => any;
	/** For anything else: the value itself. */
	value?: unknown;
}

export const STAND_IN = Symbol('stand-in');

export interface StandIn {
	info: ClassInfo;
	/** Component of React, if there is one with its name. */
	component?: ComponentType<any>;
	/** Hook or function of React, if there is one. */
	hook?: (...args: any[]) => any;
	glue: Glue;
	react: Record<string, any>;
	/** For a module: everything the library exports. */
	all?: () => Record<string, any>;
}

/** What a test makes with `new`. The test bed fills them in, because they need a tree. */
export const makers: { pipe: (hook: any) => any; service: (standIn: StandIn) => any } = {
	pipe: () => undefined,
	service: () => undefined
};
export const isHook = (value: any): boolean => /^use[A-Z]/.test(value?.name ?? '');

/** What to put around the tree when a test provides a token or a service, by the token. */
export const providedAs = new Map<any, (value: any, children: ReactNode) => ReactNode>();

/** The stand-ins of the components whose `ref` has the members of the class, by the component of React. */
export const holders = new Map<any, any>();

const byName = new Map<string, any>();
/** The stand-in of a class. One declared in the same file as a constant is found by its name. */
export const standInOf = (type: any): StandIn | undefined => type?.[STAND_IN] ?? byName.get(type?.name)?.[STAND_IN];

const isComponent = (value: any): boolean =>
	typeof value === 'object' && value !== null && '$$typeof' in value && !('Provider' in value);

export function standIn(
	info: ClassInfo,
	matches: Array<[string, any]>,
	glue: Glue = {},
	react: Record<string, any> = {},
	all?: () => Record<string, any>
): any {
	const found = glue.react ? [['', glue.react] as [string, any]] : matches.filter(([, value]) => value !== undefined);
	const hook = found.find(
		([name, value]) => typeof value === 'function' && (/^use[A-Z]/.test(name || value.name) || info.kind === 'pipe')
	)?.[1];
	const component = found.find(([, value]) => value !== hook && (isComponent(value) || typeof value === 'function'))?.[1];
	const self: StandIn = { info, component, hook, glue, react, all };
	const type = class {
		static [STAND_IN] = self;
		transform?: any;
		constructor() {
			if (info.kind === 'pipe') {
				if (!hook) throw new Error(`${info.name} has no function in React`);
				if (isHook(hook)) return makers.pipe(hook);
				this.transform = hook;
			} else if (info.kind === 'service') return makers.service(self);
			else throw new Error(`${info.name} can only be created by the bench`);
		}
	};
	Object.defineProperty(type, 'name', { value: info.name });
	byName.set(info.name, type);
	if (glue.holds) holders.set(component, type);
	if (glue.provider) providedAs.set(type, (given, children) => glue.provider!([given], children, react));
	return type;
}

/**
 * Gives the components what Angular leaves in their compiled definition, for the tests that read the
 * styles from there. A React package has one sheet, so every component has it whole.
 */
export function compileWith(sheet: string): void {
	for (const type of byName.values())
		if (type[STAND_IN].info.kind === 'component') Object.assign(type, { ɵcmp: { styles: [sheet] } });
}

export const PROVIDER = Symbol('provider');
/** A provider as `configureTestingModule` receives it: it wraps the tree in the one of React. */
export interface BenchProvider {
	[PROVIDER]: (children: ReactNode) => ReactNode;
}

export function providerOf(
	name: string,
	Provider: ComponentType<any> | undefined,
	glue: Glue | undefined,
	react: Record<string, any>
) {
	/* What it gives may be no more than a list of providers that React has no use for. */
	if (glue && 'value' in glue) return glue.value;
	return (...args: any[]): BenchProvider => ({
		[PROVIDER]: (children) => {
			if (glue?.provider) return glue.provider(args, children, react);
			if (!Provider) throw new Error(`${name} has no match in React`);
			const [first] = args;
			return <Provider {...(typeof first === 'object' ? first : {})}>{children}</Provider>;
		}
	});
}

export const isContext = (value: any): value is Context<any> =>
	typeof value === 'object' && value !== null && 'Provider' in value && 'Consumer' in value;

/** A value of a file that also has Angular classes: the one of React when it offers it. */
export function choose(name: string, react: Record<string, any>, glue: Record<string, Glue>, real: Record<string, any>): any {
	const value = glue[name]?.value ?? react[name] ?? real[name];
	const provider = glue[name]?.provider;
	if (provider) providedAs.set(value, (given, children) => provider([given], children, react));
	return value;
}
