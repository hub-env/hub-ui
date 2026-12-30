/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { ReactNode } from 'react';
import { HubAvatarProvider, type HubAvatarServiceOverride } from './src/index';
import type { Glue } from '../bench/stand-in';

const configured: Glue['provider'] = ([config], children: ReactNode) => (
	<HubAvatarProvider {...config}>{children}</HubAvatarProvider>
);

/* One service for each class a test puts in its place: a new one on every paint would start over each time. */
const services = new WeakMap<Function, HubAvatarServiceOverride>();
const stable = (service: HubAvatarServiceOverride) =>
	services.get(service.constructor) ?? (services.set(service.constructor, service), service);

const glue: Record<string, Glue> = {
	AVATAR_CONFIG: { provider: configured },
	provideAvatar: { provider: configured },
	HubAvatarService: {
		provider: ([service], children) => <HubAvatarProvider service={stable(service)}>{children}</HubAvatarProvider>
	}
};
export default glue;
