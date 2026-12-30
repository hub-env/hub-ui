import { useContext, useEffect, useState, type ReactNode } from 'react';
import { createHubLoadingNavigation } from '../../../projects/loading/src/lib/integrations/loading-bar-navigation';
import { LoadingBarContext } from './bar-service';

export interface HubLoadingBarRouterProviderProps {
	/** Your application. */
	children?: ReactNode;
	/**
	 * Whether a navigation is in progress, for routers that expose it as state. With React Router:
	 * `useNavigation().state !== 'idle'`.
	 */
	navigating?: boolean;
	/**
	 * For routers that report events. It is given a function to call when a navigation starts and one
	 * for when it settles, cancelled and failed ones included, and returns how to stop listening. Keep
	 * it the same between renders, or it subscribes again.
	 */
	subscribe?: (started: () => void, settled: () => void) => () => void;
}

/**
 * Runs the loading bar while your router navigates. It depends on no router: tell it with
 * `navigating` or with `subscribe`.
 */
export function HubLoadingBarRouterProvider({ children, navigating, subscribe }: HubLoadingBarRouterProviderProps) {
	const { engine } = useContext(LoadingBarContext);
	const [navigation] = useState(() => createHubLoadingNavigation(engine));

	/* First, so that in StrictMode the bar is released before the effects below claim it again. */
	useEffect(() => () => navigation.settled(), [navigation]);
	useEffect(() => {
		if (navigating) navigation.started();
		else if (navigating === false) navigation.settled();
	}, [navigation, navigating]);
	useEffect(() => subscribe?.(navigation.started, navigation.settled), [navigation, subscribe]);

	return children;
}
