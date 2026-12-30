import { HubEmitter, type HubStream } from '../../utils/src/stream';
import { createActionSheetOutcome } from '../../../projects/action-sheet/src/lib/action-sheet-outcome';
import type { HubActionSheetResult } from '../../../projects/action-sheet/src/lib/models/action-sheet.types';

/**
 * Handle to an open sheet, returned by `open()`. The sheet closes itself when an action is chosen,
 * so most callers only read {@link result}.
 */
export class HubActionSheetRef<D = unknown> {
	readonly #closed = new HubEmitter<HubActionSheetResult<D>>();
	readonly #answer = createActionSheetOutcome<HubActionSheetResult<D>>((value) => {
		this.#closed.next(value);
		this.#closed.complete();
	});

	/** Resolves once, with the chosen action's role and data, or with how it was dismissed. */
	readonly result: Promise<HubActionSheetResult<D>> = this.#answer.result;

	/** Gives the same value as {@link result}, to whoever prefers to subscribe. */
	get closed(): HubStream<HubActionSheetResult<D>> {
		return this.#closed.asStream();
	}

	/** Whether the sheet has already produced its result. */
	get settled(): boolean {
		return this.#answer.settled;
	}

	/** Closes the sheet from the outside, reporting `role`. */
	dismiss(role: HubActionSheetResult<D>['role'] = 'backdrop'): void {
		this.settle({ role });
	}

	/** @internal Answers and tears the sheet down. */
	settle(value: HubActionSheetResult<D>): void {
		this.#answer.settle(value);
	}

	/** @internal */
	registerTeardown(teardown: () => void): void {
		this.#answer.registerTeardown(teardown);
	}
}
