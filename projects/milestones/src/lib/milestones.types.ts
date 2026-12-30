/** Layout direction of the timeline. */
export type HubMilestonesOrientation = 'vertical' | 'horizontal';

/** Visual state of a milestone node. */
export type HubMilestoneState = 'complete' | 'active' | 'pending' | 'error';

/**
 * Global options for the milestones library, supplied once at the application root.
 * Every option can still be overridden per instance.
 */
export interface HubMilestonesConfig {
	/**
	 * When `true` (the default), a timeline plays a one-shot "completing" animation, the accent
	 * trail filling from the first node up to the active node, the first time it scrolls into the
	 * viewport. Set to `false` to disable it globally. Always disabled under
	 * `prefers-reduced-motion`.
	 */
	reveal?: boolean;

	/**
	 * The word each state is announced with, clipped out of the page and read with the step. This
	 * is where the wording gets translated; an entry set to `''` silences that state. Anything
	 * omitted keeps the built-in English default (`Completed`, `Pending`, `Error`, and nothing for
	 * `active`, which `aria-current` already names).
	 */
	stateLabels?: Partial<Record<HubMilestoneState, string>>;
}
