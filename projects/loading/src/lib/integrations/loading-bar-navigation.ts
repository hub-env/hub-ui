/**
 * Turns the events of a router into one `start()` and one `complete()` per navigation, whatever
 * order they arrive in: a flag, rather than pairing events one to one, so a missed start cannot
 * leave a `complete()` that retires somebody else's caller.
 */
export function createHubLoadingNavigation(bar: { start(): void; complete(): void }): {
	started(): void;
	settled(): void;
} {
	let navigating = false;
	return {
		started: () => {
			if (!navigating) {
				navigating = true;
				bar.start();
			}
		},
		settled: () => {
			if (navigating) {
				navigating = false;
				bar.complete();
			}
		}
	};
}
