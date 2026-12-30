/** Work that waits for the next frame, and the way to forget it. */
export interface FrameWork<T> {
	run(value: T): void;
	cancel(): void;
}

/**
 * Joins the calls made during a frame into one, with the last value. Without frames, as in a server,
 * it waits for the current task to end.
 *
 * @param work - What to do.
 * @returns The joined version of the work.
 */
export function oncePerFrame<T>(work: (value: T) => void): FrameWork<T> {
	let last: T;
	let waiting = false;
	let frame = 0;

	const flush = () => {
		if (waiting) {
			waiting = false;
			work(last);
		}
	};

	return {
		run(value) {
			last = value;
			if (waiting) {
				return;
			}
			waiting = true;
			if (typeof requestAnimationFrame === 'undefined') {
				queueMicrotask(flush);
			} else {
				frame = requestAnimationFrame(flush);
			}
		},
		cancel() {
			waiting = false;
			if (frame) {
				cancelAnimationFrame(frame);
			}
		}
	};
}
