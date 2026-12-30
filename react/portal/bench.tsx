/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { createElement, forwardRef, useImperativeHandle, useLayoutEffect, useState } from 'react';
import { createHubPortal, createHubPortalStack, type HubPortal, type HubPortalContent } from './src/index';
import { portalStackApi } from './src/stack';
import { dressPortalWindow, PortalWindow } from './src/window';
import { metadata } from '../bench/core';
import type { Glue } from '../bench/stand-in';
import { HostView } from '../bench/template';
import { useHubOutlet } from 'react-hub-ui-utils';

/** A component the test wrote, as content: its template, and its instance for whoever holds the `ref`. */
function contentFrom(type: any): HubPortalContent {
	return forwardRef(function TestContent(_, ref) {
		const [view] = useState(() => new HostView(type, () => new type()));
		useImperativeHandle(ref, () => view.instance, [view]);
		useLayoutEffect(() => view.settle(), [view]);
		return <>{view.render()}</>;
	});
}

const adapt = (content: any) => (metadata.has(content) ? contentFrom(content) : content);

/** Each test has a stack of its own, as each Angular test has its own injector. */
function useBenchPortal(): HubPortal {
	const outlet = useHubOutlet();
	const [portal] = useState(() => createHubPortal(undefined, portalStackApi(createHubPortalStack(), outlet)));
	return portal;
}

/** The window on its own, with the element the stack would give it. */
const StandaloneWindow = forwardRef<HTMLElement | null, Record<string, any>>(function StandaloneWindow(props, ref) {
	const [host, setHost] = useState<HTMLElement | null>(null);
	useImperativeHandle<HTMLElement | null, HTMLElement | null>(ref, () => host, [host]);
	useLayoutEffect(() => {
		if (host) dressPortalWindow(host, props);
	});
	const nothing = () => undefined;
	const inside = host && (
		<PortalWindow
			{...(props as object)}
			host={host}
			returnFocus={null}
			onDismiss={nothing}
			portal={{ close: nothing, dismiss: nothing }}
		/>
	);
	return createElement('hub-portal-window', { ref: setHost }, inside);
});

const glue: Record<string, Glue> = {
	HubPortal: {
		react: useBenchPortal,
		instance: (portal: HubPortal | undefined) =>
			portal
				? {
						open: (content: any, options?: object) => portal.open(adapt(content), options),
						toggle: (content: any, options?: object) => portal.toggle(adapt(content), options)
					}
				: {}
	},
	HubPortalWindow: { react: StandaloneWindow }
};
export default glue;
