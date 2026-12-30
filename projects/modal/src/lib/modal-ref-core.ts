import { isPromise } from 'ng-hub-ui-utils';

/** Options of a modal that its window reads, and that can be given again while it is open. */
export const MODAL_WINDOW_OPTIONS = [
	'animation',
	'ariaLabelledBy',
	'ariaDescribedBy',
	'closeAriaLabel',
	'closeButton',
	'backdrop',
	'centered',
	'placement',
	'offcanvas',
	'fullscreen',
	'keyboard',
	'scrollable',
	'size',
	'variant',
	'windowClass',
	'modalDialogClass'
];

/** Options of a modal that its backdrop reads. */
export const MODAL_BACKDROP_OPTIONS = ['animation', 'backdropClass'];

/** The promise of a modal and the two ways of settling it. */
export function createModalResult<R>() {
	let resolve!: (result: R | PromiseLike<R>) => void;
	let reject!: (reason?: any) => void;
	const result = new Promise<R>((ok, ko) => {
		resolve = ok;
		reject = ko;
	});
	// A dismissal nobody listens to is not an error of the application.
	result.then(null, () => {});

	return { result, resolve, reject };
}

/** Dismisses unless `beforeDismiss` answers `false`, or a promise of it or a rejected one. */
export function guardModalDismiss(beforeDismiss: (() => boolean | Promise<boolean>) | undefined, dismiss: () => void): void {
	if (!beforeDismiss) {
		dismiss();
		return;
	}

	const answer = beforeDismiss();
	if (isPromise(answer as any)) {
		(answer as Promise<boolean>).then(
			(result) => {
				if (result !== false) {
					dismiss();
				}
			},
			() => {}
		);
	} else if (answer !== false) {
		dismiss();
	}
}
