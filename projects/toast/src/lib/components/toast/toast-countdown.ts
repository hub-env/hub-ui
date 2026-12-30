import type { HubToastConfig } from '../../models/toast-config.types';

/**
 * The auto-dismiss countdown of one toast: the first timeout, the pause while the pointer is on it,
 * the extension when it leaves, and the figure of the progress bar.
 */
export class HubToastCountdown {
	private _timerId: ReturnType<typeof setTimeout> | null = null;
	private _intervalId: ReturnType<typeof setInterval> | null = null;

	/**
	 * @param _progress - Receives the percentage that is left, from 100 down to 0.
	 * @param _expired - Called when the time is over.
	 */
	constructor(
		private readonly _progress: (percentage: number) => void,
		private readonly _expired: () => void
	) {}

	/** Counts the whole `timeOut` from zero, unless the toast is persistent. */
	restart(config: HubToastConfig): void {
		this.stop();
		if (config.disableTimeOut === true || config.disableTimeOut === 'timeOut') {
			return;
		}
		if (config.timeOut > 0) {
			this._start(config.timeOut, config.progressBar);
		}
	}

	/** Holds the toast while the pointer is on it. */
	pause(config: HubToastConfig): void {
		if (config.disableTimeOut !== 'extendedTimeOut') {
			this.stop();
		}
	}

	/** Counts `extendedTimeOut` once the pointer has left. */
	resume(config: HubToastConfig): void {
		if (config.extendedTimeOut > 0 && config.disableTimeOut !== 'extendedTimeOut') {
			this._start(config.extendedTimeOut, config.progressBar);
		}
	}

	/** Cancels whatever is running and fills the bar again. */
	stop(): void {
		if (this._timerId !== null) {
			clearTimeout(this._timerId);
			this._timerId = null;
		}
		if (this._intervalId !== null) {
			clearInterval(this._intervalId);
			this._intervalId = null;
		}
		this._progress(100);
	}

	private _start(duration: number, progressBar: boolean): void {
		const start = Date.now();
		if (progressBar) {
			this._intervalId = setInterval(() => {
				const elapsed = Date.now() - start;
				this._progress(Math.max(0, 100 - (elapsed / duration) * 100));
			}, 50);
		}
		this._timerId = setTimeout(() => this._expired(), duration);
	}
}
