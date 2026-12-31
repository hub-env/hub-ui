import type { HubMilestonesConfig, HubMilestoneState } from './milestones.types';

/**
 * Built-in wording announced for each state.
 *
 * `active` is deliberately empty: the host already carries `aria-current="step"`, which every
 * screen reader renders as "current step", and a second word beside it only repeats it. The
 * other three have no such attribute, colour was their only carrier, so each gets a word.
 */
const DEFAULT_STATE_LABELS: Record<HubMilestoneState, string> = {
	complete: 'Completed',
	active: '',
	pending: 'Pending',
	error: 'Error'
};

/** The word of a state: the one of the node, then the application's, then the built-in one. */
export function milestoneStateText(
	explicit: string | undefined,
	state: HubMilestoneState,
	config: HubMilestonesConfig | null
): string {
	if (explicit !== undefined) {
		return explicit;
	}
	return config?.stateLabels?.[state] ?? DEFAULT_STATE_LABELS[state];
}

/** Whether the browser can say when the trail comes into view. Without it, an emptied trail would never fill in. */
export function canWatchMilestonesReveal(): boolean {
	return typeof IntersectionObserver !== 'undefined';
}

/**
 * Calls `onReveal` once, the first time a quarter of the element is in the viewport.
 * Returns the function that stops watching.
 */
export function watchMilestonesReveal(element: Element, onReveal: () => void): () => void {
	const observer = new IntersectionObserver(
		(entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				onReveal();
				observer.disconnect();
			}
		},
		{ threshold: 0.25 }
	);
	observer.observe(element);
	return () => observer.disconnect();
}
