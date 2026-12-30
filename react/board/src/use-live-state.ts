import { useCallback, useRef, useState, type MutableRefObject } from 'react';

/**
 * State that event handlers can read as soon as it is written. A `drop` may arrive before the
 * board has painted the last `dragover`, so what the handlers see cannot wait for a render.
 */
export function useLiveState<T>(initial: T): [T, MutableRefObject<T>, (value: T) => void] {
	const [value, setValue] = useState(initial);
	const live = useRef(value);
	const set = useCallback((next: T) => {
		live.current = next;
		setValue(next);
	}, []);
	return [value, live, set];
}
