import { isPromise } from 'ng-hub-ui-utils';

/**
 * The promise of a portal together with the two ways of settling it. A rejection nobody listens to
 * is silenced, because dismissing a portal is not an error.
 */
export function createPortalResult<R>() {
	let resolve!: (result: R | PromiseLike<R>) => void;
	let reject!: (reason?: any) => void;
	const result = new Promise<R>((onResolve, onReject) => {
		resolve = onResolve;
		reject = onReject;
	});
	result.then(null, () => {});
	return { result, resolve, reject };
}

/**
 * Dismisses unless `beforeDismiss` says no, by returning `false` or a promise of it, or by
 * returning a promise that is rejected.
 *
 * @param beforeDismiss - The guard of the portal.
 * @param dismiss - What dismisses it.
 * @param refused - Told when the guard says no.
 */
export function guardPortalDismiss(
	beforeDismiss: (() => boolean | Promise<boolean>) | undefined,
	dismiss: () => void,
	refused: () => void = () => {}
): void {
	if (!beforeDismiss) {
		dismiss();
		return;
	}
	const settle = (answer: unknown) => (answer !== false ? dismiss() : refused());
	const answer = beforeDismiss();
	if (isPromise<boolean>(answer)) {
		answer.then(settle, refused);
	} else {
		settle(answer);
	}
}
