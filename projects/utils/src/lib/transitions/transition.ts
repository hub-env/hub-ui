import { NgZone } from '@angular/core';
import { EMPTY, Observable, of, Subject } from 'rxjs';
import { runInZone } from '../util';
import { completeTransition, startTransition, type TransitionOptions, type TransitionStartFn } from './transition-core';

export type { TransitionEndFn, TransitionOptions, TransitionStartFn } from './transition-core';

export interface TransitionCtx<T> {
	transition$: Subject<any>;
	complete: () => void;
	context: T;
}

export const hubRunTransition = <T>(
	zone: NgZone,
	element: HTMLElement,
	startFn: TransitionStartFn<T>,
	options: TransitionOptions<T>
): Observable<void> => {
	const transition$ = new Subject<void>();

	const state = startTransition(element, startFn, options, {
		ended: () => {
			transition$.next();
			transition$.complete();
		},
		stopped: () => transition$.complete(),
		notify: (work) => zone.run(work),
		listen: (work) => zone.runOutsideAngular(work)
	});

	switch (state) {
		// One was already running and it goes on: nothing to emit, only to complete.
		case 'skipped':
			return EMPTY;
		// Nothing to wait for, so whoever subscribes hears about it straight away.
		case 'finished':
			return of(undefined).pipe(runInZone(zone));
		case 'running':
			return transition$.asObservable();
	}
};

export const hubCompleteTransition = (element: HTMLElement) => {
	completeTransition(element);
};
