import type { HubLoadingBarMode, HubLoadingBarPlacement } from '../../models/loading-bar.types';

/** Modifier classes of the bar. The placement only means something when the bar is not inline. */
export function hubLoadingBarModifiers(
	mode: HubLoadingBarMode,
	placement: HubLoadingBarPlacement,
	indeterminate: boolean,
	glow: boolean
): string {
	return [
		`hub-loading-bar--${mode}`,
		mode !== 'inline' && `hub-loading-bar--${placement}`,
		indeterminate && 'hub-loading-bar--indeterminate',
		glow && 'hub-loading-bar--glow'
	]
		.filter(Boolean)
		.join(' ');
}
