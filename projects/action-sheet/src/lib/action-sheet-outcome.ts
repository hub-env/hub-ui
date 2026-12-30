/**
 * The one answer of a sheet, apart from how each framework announces it.
 *
 * @param announce Called once with the answer, after the teardown has run.
 */
export function createActionSheetOutcome<T>(announce: (value: T) => void) {
	let teardown: (() => void) | null = null;
	let settled = false;
	let resolve!: (value: T) => void;
	const result = new Promise<T>((done) => (resolve = done));

	return {
		result,
		get settled(): boolean {
			return settled;
		},
		/** Takes what tears the overlay down once there is an answer. */
		registerTeardown(run: () => void): void {
			teardown = run;
		},
		/** Idempotent: a sheet that has already answered ignores further attempts. */
		settle(value: T): void {
			if (settled) {
				return;
			}
			settled = true;
			teardown?.();
			teardown = null;
			resolve(value);
			announce(value);
		}
	};
}
