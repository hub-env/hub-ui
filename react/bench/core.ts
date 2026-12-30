/**
 * What the tests get for `@angular/core`: the real signals and tokens, and light versions of what
 * needs the Angular compiler. Decorators only write down what they are given.
 */
import '@angular/compiler';
import { isSignal, signal as makeSignal, type Signal } from '@angular/core';
import { createWatch, type Watch } from '@angular/core/primitives/signals';
import { currentView, injectFrom, pendingWatches } from './context';

export * from '@angular/core';

/** What a decorator said of each class. */
export const metadata = new WeakMap<object, Record<string, any>>();

const classDecorator =
	(kind: string) =>
	(meta: Record<string, any> = {}) =>
	(target: object): void =>
		void metadata.set(target, { ...meta, kind });

export const Component = classDecorator('component');
export const Directive = classDecorator('directive');
export const Pipe = classDecorator('pipe');
export const Injectable = classDecorator('service');
export const NgModule = classDecorator('module');

/** Members with a decorator, by class: `{ Input: { name: alias }, Output: …, HostListener: … }`. */
export const members = new WeakMap<object, Record<string, Record<string, any>>>();
const memberDecorator =
	(kind: string) =>
	(...args: any[]) =>
	(prototype: any, name: string): void => {
		const own = members.get(prototype.constructor) ?? {};
		members.set(prototype.constructor, own);
		(own[kind] ??= {})[name] = args;
	};

export const Input = memberDecorator('Input');
export const Output = memberDecorator('Output');
export const HostBinding = memberDecorator('HostBinding');
export const HostListener = memberDecorator('HostListener');
export const ViewChild = memberDecorator('ViewChild');
export const ViewChildren = memberDecorator('ViewChildren');
export const ContentChild = memberDecorator('ContentChild');
export const ContentChildren = memberDecorator('ContentChildren');
const parameterDecorator = () => (): void => undefined;
export const Inject = parameterDecorator;
export const Optional = parameterDecorator;
export const Self = parameterDecorator;
export const SkipSelf = parameterDecorator;
export const Host = parameterDecorator;
export const Attribute = parameterDecorator;

export class ElementRef<T = any> {
	constructor(public nativeElement: T) {}
}
/** Only names, to ask for them. */
export abstract class TemplateRef<C = any> {
	declare readonly context: C;
}
export abstract class ViewContainerRef {}
export abstract class ChangeDetectorRef {}
export abstract class Injector {}
export abstract class ApplicationRef {}
export abstract class NgZone {}
export abstract class DestroyRef {}
export abstract class Renderer2 {}

export const inject = (token: any, options?: { optional?: boolean }): any => injectFrom(token, options);
export const provideZonelessChangeDetection = (): unknown[] => [];
export const provideZoneChangeDetection = (): unknown[] => [];
export const assertInInjectionContext = (): void => undefined;
export const runInInjectionContext = <T>(_injector: unknown, work: () => T): T => work();
export const forwardRef = (type: () => unknown): unknown => type();

type Query = ((...args: any[]) => Signal<any>) & { required: (...args: any[]) => Signal<any> };
const query = (many: boolean): Query => {
	const make = (token: any, options: { read?: any } = {}): Signal<any> => {
		const view = currentView();
		const read = () => {
			view.watchQueries();
			const found = view.query(token, options.read);
			return many ? found : found[0];
		};
		return read as Signal<any>;
	};
	return Object.assign(make, {
		required: (...args: [any, any?]) => {
			const read = make(...args);
			return (() => {
				const found = read();
				if (found === undefined) throw new Error('NG0951: a required query has no result');
				return found;
			}) as Signal<any>;
		}
	}) as unknown as Query;
};
export const viewChild = query(false);
export const viewChildren = query(true);
export const contentChild = query(false);
export const contentChildren = query(true);

/** Inputs, models and outputs of the components that a test writes for itself. */
export const IN = Symbol('input');
export const OUT = Symbol('output');
const makeInput = (initial?: unknown, options: Record<string, any> = {}) => {
	const value = makeSignal(options['transform'] && initial !== undefined ? options['transform'](initial) : initial);
	return Object.assign(value, { [IN]: options });
};
export const input = Object.assign(makeInput, { required: (options?: Record<string, any>) => makeInput(undefined, options) });
export const output = (options: Record<string, any> = {}) => {
	const listeners = new Set<(value: any) => void>();
	return {
		[OUT]: options,
		emit: (value?: any) => [...listeners].forEach((listener) => listener(value)),
		subscribe: (listener: (value: any) => void) => {
			listeners.add(listener);
			return { unsubscribe: () => void listeners.delete(listener) };
		}
	};
};
const makeModel = (initial?: unknown, options: Record<string, any> = {}) => {
	const value = makeInput(initial, options);
	const changes = output();
	const set = value.set;
	return Object.assign(value, {
		[OUT]: options,
		write: set,
		subscribe: changes.subscribe,
		set: (next: any) => {
			set(next);
			changes.emit(next);
		}
	});
};
export const model = Object.assign(makeModel, { required: (options?: Record<string, any>) => makeModel(undefined, options) });

/** Runs when Angular would: on the next change detection. */
export const effect = (work: (onCleanup: (clean: () => void) => void) => void): { destroy(): void } => {
	const watch: Watch = createWatch(work as any, () => pendingWatches.add(watch), true);
	watch.notify();
	return { destroy: () => watch.destroy() };
};
export const afterNextRender = (work: any): void =>
	currentView().afterRender(typeof work === 'function' ? work : (work.read ?? work.write));
export const afterRenderEffect = effect;
export const read = (value: any): any => (isSignal(value) ? value() : value);
