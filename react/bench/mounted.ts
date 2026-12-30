import { isSignal } from '@angular/core';
import { settle } from './act';
import { ElementRef } from './core';
import { standInOf, type InputInfo, type StandIn } from './stand-in';

/** The prop of an output: `removed` is `onRemoved`, and one that already starts with `on` keeps its name. */
const outputProp = (output: string) => (/^on[A-Z]/.test(output) ? output : `on${output[0].toUpperCase()}${output.slice(1)}`);
const UNKNOWN = Symbol('unknown');

/**
 * One of our components on the page, seen as the Angular tests see it: an instance with inputs,
 * outputs and methods. All of it comes from what somebody using React can reach (props, handlers and
 * `ref`), and asking for anything else is an error.
 */
export class Mounted {
	order = 0;
	#handle: any = null;
	/** The element a hook is on. */
	at: HTMLElement | null = null;
	/** Last value each two-way input told, and the value it had been given then. */
	readonly #own = new Map<string, { given: any; value: any }>();
	readonly #assigned = new Map<string, any>();
	readonly #listeners = new Map<string, Set<(value: any) => void>>();
	#given: Record<string, any> = {};
	#handlers: Record<string, (value: any) => void> = {};
	instance: any;

	constructor(
		readonly type: any,
		private readonly repaint: () => void
	) {
		this.instance = standInOf(type) ? this.#createInstance() : null;
	}

	/** What its `ref` holds, or what its hook returned. A test may go on using a class that is gone, so that one stays. */
	get handle(): any {
		return this.#handle;
	}
	set handle(handle: any) {
		if (handle || !standInOf(this.type)?.glue.holds) this.#handle = handle;
	}

	/** Root element of the component. */
	get element(): HTMLElement | null {
		if (this.at) return this.at;
		const { handle } = this;
		return handle instanceof Node ? (handle as HTMLElement) : (handle?.element ?? null);
	}

	/** The props for these inputs and outputs, with what the test did to the instance on top. */
	props(inputs: Record<string, any>, handlers: Record<string, (value: any) => void>): Record<string, any> {
		const { info } = standInOf(this.type)!;
		const props: Record<string, any> = {};
		this.#given = { ...inputs, ...Object.fromEntries(this.#assigned) };
		for (const { alias, model, linked } of Object.values(info.inputs)) {
			const own = this.#own.get(alias);
			if (alias in this.#given) {
				if ((model || linked) && own && Object.is(own.given, this.#given[alias])) props[alias] = own.value;
				else {
					this.#own.delete(alias);
					props[alias] = this.#given[alias];
				}
			}
		}
		for (const alias of Object.values(info.outputs)) {
			const input = alias.endsWith('Change') ? alias.slice(0, -6) : '';
			const isModel = Object.values(info.inputs).some((one) => one.alias === input);
			if (!isModel && !handlers[alias] && !this.#listeners.get(alias)?.size) continue;
			props[outputProp(alias)] = (value: any) => {
				if (isModel) {
					this.#own.set(input, { given: this.#given[input], value });
					if (input in this.#given) this.repaint();
				}
				handlers[alias]?.(value);
				this.#emit(alias, value);
			};
		}
		this.#handlers = props;
		return props;
	}

	/** Does what the component would when something happens inside it. */
	tell(alias: string, value: any): void {
		settle(() => (this.#handlers[outputProp(alias)] ?? ((one: any) => this.#emit(alias, one)))(value));
	}

	#emit(alias: string, value: any): void {
		[...(this.#listeners.get(alias) ?? [])].forEach((listener) => listener(value));
	}

	#listen(alias: string, listener: (value: any) => void): { unsubscribe(): void } {
		const all = this.#listeners.get(alias) ?? new Set();
		this.#listeners.set(alias, all.add(listener));
		settle(() => this.repaint());
		return { unsubscribe: () => void all.delete(listener) };
	}

	/** Gives an input a value, as if the template had it. */
	assign(alias: string, value: any): void {
		this.#own.delete(alias);
		this.#assigned.set(alias, value);
		this.repaint();
	}

	/** What the `ref` has under this name, for a component that keeps the members of the class there. */
	#held(name: string): any {
		return standInOf(this.type)!.glue.holds ? this.handle?.[name] : undefined;
	}

	#read(input: InputInfo, name: string): any {
		const held = this.#held(name);
		if (typeof held === 'function') return held.call(this.handle);
		const own = this.#own.get(input.alias);
		if (own && Object.is(own.given, this.#given[input.alias])) return own.value;
		if (input.alias in this.#given) return this.#given[input.alias];
		if (this.#assigned.has(input.alias)) return this.#assigned.get(input.alias);
		if (input.model) return input.initial;
		throw new Error(`${standInOf(this.type)!.info.name}.${name}: its default value can only be seen in what React paints`);
	}

	#createInstance(): any {
		const { info, glue } = standInOf(this.type)!;
		const read = (name: string): any => {
			const extra = glue.instance?.(this.handle, this.#given, (input, value) => settle(() => this.assign(input, value)));
			if (extra && name in extra) return callable(extra[name], this.handle);
			const input = info.inputs[name];
			if (input) {
				if (input.plain) return this.#read(input, name);
				return Object.assign(() => this.#read(input, name), {
					set: (value: any) => {
						settle(() => {
							if (input.alias in this.#given)
								this.#own.set(input.alias, { given: this.#given[input.alias], value });
							else this.#assigned.set(input.alias, value);
							this.repaint();
						});
						this.#emit(`${input.alias}Change`, value);
					},
					update(change: (value: any) => any) {
						this.set(change((this as any)()));
					},
					subscribe: (listener: (value: any) => void) => this.#listen(`${input.alias}Change`, listener)
				});
			}
			const output = info.outputs[name];
			const held = output && this.#held(name);
			if (held)
				return Object.assign(held, { subscribe: (listener: (value: any) => void) => this.#listen(output, listener) });
			if (output)
				return {
					subscribe: (listener: (value: any) => void) => this.#listen(output, listener),
					emit: (value: any) => this.#emit(output, value)
				};
			if (this.handle && typeof this.handle === 'object' && !(this.handle instanceof Node) && name in this.handle) {
				const value = this.handle[name];
				if (typeof value === 'function') return callable(value, this.handle);
				return info.signals.includes(name) ? () => this.handle[name] : value;
			}
			return UNKNOWN;
		};
		return new Proxy(Object.create(this.type.prototype), {
			get: (target, name) => {
				if (typeof name === 'symbol' || name in Object.prototype) return Reflect.get(target, name);
				if (['then', 'toJSON', 'asymmetricMatch', 'nodeType', '$$typeof'].includes(name)) return undefined;
				if (/^(elementRef|_?el|host|hostRef|hostElement|_elementRef)$/.test(name) && this.element)
					return new ElementRef(this.element);
				const value = read(name);
				if (value === UNKNOWN) throw new Error(`${info.name}.${name} is not something the React component offers`);
				return value;
			},
			set: (_, name, value) => {
				const input = info.inputs[String(name)];
				if (!input && glue.holds && this.handle) return Reflect.set(this.handle, name, value);
				if (!input) throw new Error(`${info.name}.${String(name)} cannot be changed from outside in React`);
				settle(() => this.assign(input.alias, value));
				return true;
			},
			has: (_, name) => typeof name === 'string' && read(name) !== UNKNOWN,
			/* What a test spies on is what the component uses. */
			getOwnPropertyDescriptor: (_, name) =>
				glue.holds && this.handle ? Reflect.getOwnPropertyDescriptor(this.handle, name) : undefined,
			defineProperty: (target, name, given) =>
				Reflect.defineProperty(glue.holds && this.handle ? this.handle : target, name, given),
			deleteProperty: (target, name) => Reflect.deleteProperty(glue.holds && this.handle ? this.handle : target, name)
		});
	}
}

/** A method that lets React paint before it returns. Signals and values are left alone. */
export function callable(value: any, owner: any): any {
	if (typeof value !== 'function' || isSignal(value) || /^class\b/.test(Function.prototype.toString.call(value)))
		return value;
	return new Proxy(value, { apply: (target, _, args) => settle(() => target.apply(owner, args)) });
}

/** What a hook gives, seen as the service it stands for. */
export const asService = ({ info, glue }: StandIn, prototype: object, current: () => any): any =>
	new Proxy(Object.create(prototype), {
		get: (target, name) => {
			if (typeof name === 'symbol' || name in Object.prototype || name === 'then') return Reflect.get(target, name);
			const extra = glue.instance?.(current(), {}, () => undefined);
			const from = extra && name in extra ? extra : current();
			if (!(name in from)) throw new Error(`${info.name}.${name} is not something React gives`);
			const value = from[name];
			if (typeof value === 'function') return callable(value, from);
			return info.signals.includes(name) ? () => current()[name] : value;
		},
		set: (_, name, value) => {
			current()[name] = value;
			return true;
		},
		has: (_, name) => name in current()
	});
