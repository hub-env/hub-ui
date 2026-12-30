import { Directive, ElementRef, inject, input } from '@angular/core';
import { ErrorWalk } from './error-walk';

/**
 * Takes the person to what is wrong, on the button that found it.
 *
 * Put it on a submit or «Next» button. It answers for the button's own form (the one it sits in,
 * or the one its `form` attribute names), or for the element you give it. Each press that leaves errors on screen scrolls to the next one and focuses its
 * control, so a long form with three mistakes is walked in three presses instead of hunted by
 * eye; after the last one it starts again from the first.
 *
 * It reads the page and not a form model, because errors come from several places: reactive
 * controls, fields drawn from a schema, the cells of a sheet. What counts as an error is the
 * hub fields' own invalid state plus whatever `hubScrollToErrorSelector` adds, so a product can
 * teach it its own error marks without forking it.
 *
 * It runs after the button's own handler has had a frame to paint the errors, and does nothing
 * when there are none, so it never stands in the way of a valid submit. Scrolling is instant
 * when the reader asks for reduced motion.
 *
 * @example
 * ```html
 * <form id="customer" hubForm [formGroup]="group" (submit)="save()">…</form>
 * <button hubButton type="submit" form="customer" hubScrollToError>Save</button>
 *
 * <!-- Another block of the page, with a product's own error marks as well -->
 * <section #sheet>…</section>
 * <button [hubScrollToError]="sheet" hubScrollToErrorSelector=".my-error, .hub-spreadsheet__cell--invalid">
 * ```
 */
@Directive({
	selector: '[hubScrollToError]',
	host: { '(click)': 'onClick()' }
})
export class HubScrollToErrorDirective {
	/**
	 * The block of the page whose errors this button walks. Left empty, the button's own form:
	 * a template reference on `<form hubForm>` names the component, not the element, so the
	 * form is reached through the button instead.
	 */
	readonly hubScrollToError = input<HTMLElement | ElementRef<HTMLElement> | ''>('');

	/** More CSS selectors that read as an error, added to the hub fields' own. */
	readonly hubScrollToErrorSelector = input<string>('');

	readonly #host: HTMLElement = inject(ElementRef).nativeElement;

	readonly #walk = new ErrorWalk();

	protected onClick(): void {
		// Two frames: the handler sets the errors, the next frame paints them.
		requestAnimationFrame(() => requestAnimationFrame(() => this.goToNextError()));
	}

	/** Scrolls to the next error on screen and focuses it; a no-op when there is none. */
	goToNextError(): void {
		const scope = this.hubScrollToError();
		const root =
			scope instanceof ElementRef
				? scope.nativeElement
				: scope || ((this.#host as HTMLButtonElement).form ?? this.#host.closest('form'));

		if (!root) {
			return;
		}

		this.#walk.next(root, this.hubScrollToErrorSelector());
	}
}
