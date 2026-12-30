/** What the tests get for `@angular/platform-browser` and its animations. */
import '@angular/compiler';
import type { DebugElement } from './testing';

export * from '@angular/platform-browser';

export const By = {
	all: () => () => true,
	css: (selector: string) => (one: DebugElement) => one.nativeElement?.matches?.(selector) ?? false,
	directive: (type: any) => (one: DebugElement) => one.has(type)
};
export const BrowserAnimationsModule = class {};
export const NoopAnimationsModule = class {};
export const provideAnimations = (): unknown[] => [];
export const provideNoopAnimations = (): unknown[] => [];
export const provideAnimationsAsync = (): unknown[] => [];
