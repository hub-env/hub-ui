import type { HubLoadingConfig } from './models/loading.types';

/**
 * Neutral defaults applied when an application provides no configuration.
 *
 * These are the values documented as each input's default, so overriding the
 * token silently re-bases the whole application without touching a template.
 */
export const HUB_LOADING_DEFAULT_CONFIG: HubLoadingConfig = {
	message: null,
	variant: 'spinner',
	image: null,
	imageAnimation: 'none',
	size: 'md',
	color: null,
	backdrop: true,
	ariaLabel: 'Loading'
};
