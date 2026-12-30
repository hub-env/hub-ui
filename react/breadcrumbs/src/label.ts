import { useCallback, useContext, useRef, type RefCallback } from 'react';
import { useHubLayoutEffect } from '../../utils/src/hooks';
import { BreadcrumbLabelTracker } from '../../../projects/breadcrumbs/src/lib/directives/breadcrumb-label-tracker';
import { HUB_BREADCRUMB_TOOLTIP_ADAPTER } from './tooltip';

/**
 * Gives a label a tooltip with its full text while it is cut. `HubBreadcrumb` already does it for
 * its own labels; use it to say something else, such as a full path.
 *
 * ```tsx
 * <span {...useHubBreadcrumbLabel(fullPath)}>{name}</span>
 * ```
 *
 * @param text Text of the tooltip. With an empty one it is the content, and only while it is cut.
 * @returns The props of the element.
 */
export function useHubBreadcrumbLabel<T extends HTMLElement = HTMLElement>(text = ''): { ref: RefCallback<T> } {
	const adapter = useContext(HUB_BREADCRUMB_TOOLTIP_ADAPTER);
	const tracker = useRef<BreadcrumbLabelTracker | null>(null);
	const latest = useRef(text);

	useHubLayoutEffect(() => {
		latest.current = text;
		tracker.current?.setText(text);
	}, [text]);

	const ref = useCallback(
		(element: T | null) => {
			tracker.current?.destroy();
			tracker.current = element && new BreadcrumbLabelTracker(element, adapter);
			tracker.current?.setText(latest.current);
			tracker.current?.start();
		},
		[adapter]
	);

	return { ref };
}
