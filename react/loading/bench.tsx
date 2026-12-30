/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { useState, type ReactNode } from 'react';
import { HubLoadingBarProvider, HubLoadingProvider } from './src/index';
import { LoadingBarContext, LoadingBarState } from './src/bar-service';
import { LoadingOverlay, LoadingOverlayContext } from './src/loading-service';
import type { Glue } from '../bench/stand-in';

/** Each configured test has a bar and an overlay of its own, as each Angular injector has. */
function OwnState({ children }: { children: ReactNode }) {
	const [bar] = useState(() => new LoadingBarState());
	const [overlay] = useState(() => new LoadingOverlay());
	return (
		<LoadingBarContext.Provider value={bar}>
			<LoadingOverlayContext.Provider value={overlay}>{children}</LoadingOverlayContext.Provider>
		</LoadingBarContext.Provider>
	);
}

/* The bench merges the `ref` into the props with a helper that drops `null`, which these two tell apart. */
const keepNull =
	(name: string): Glue['props'] =>
	(props, written) =>
		written[name] === null ? { ...props, [name]: null } : props;

const glue: Record<string, Glue> = {
	HubLoadingComponent: { props: keepNull('appendTo') },
	HubLoadingBarComponent: { props: keepNull('progress') },
	provideHubLoading: {
		provider: ([config], children) => (
			<OwnState>
				<HubLoadingProvider {...config}>{children}</HubLoadingProvider>
			</OwnState>
		)
	},
	provideHubLoadingBar: {
		provider: ([config], children) => (
			<OwnState>
				<HubLoadingBarProvider {...config}>{children}</HubLoadingBarProvider>
			</OwnState>
		)
	}
};
export default glue;
