/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { HubSkeletonPresetsProvider } from './src/index';
import type { Glue } from '../bench/stand-in';

const provider: Glue['provider'] = ([presets], children) => (
	<HubSkeletonPresetsProvider presets={presets}>{children}</HubSkeletonPresetsProvider>
);

const glue: Record<string, Glue> = {
	HUB_SKELETON_PRESETS: { provider },
	provideHubSkeletonPresets: { provider }
};
export default glue;
