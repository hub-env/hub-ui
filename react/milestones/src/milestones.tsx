import {
	Children,
	Fragment,
	forwardRef,
	isValidElement,
	useContext,
	useRef,
	useState,
	type HTMLAttributes,
	type ReactElement,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, hubMergeRefs, useHubLayoutEffect } from 'react-hub-ui-utils';
import { watchMilestonesReveal } from '../../../projects/milestones/src/lib/milestones.logic';
import type { HubMilestonesOrientation } from '../../../projects/milestones/src/lib/milestones.types';
import { HUB_MILESTONES_CONFIG } from './config';
import { HubMilestoneIndexContext } from './index-context';

export interface HubMilestonesProps extends HTMLAttributes<HTMLElement> {
	/** The `HubMilestone` steps, in order. Text outside them is not shown. */
	children?: ReactNode;
	/** Direction of the timeline. @default 'vertical' */
	orientation?: HubMilestonesOrientation;
	/** Pulses the node of the active step. @default false */
	pulse?: boolean;
	/**
	 * Fills the trail up to the active step the first time the timeline is seen. It is read when the
	 * timeline mounts and wins over the provider, whose default is `true`.
	 */
	reveal?: boolean;
}

/** The elements of the list, with those inside fragments, each with a key of its own. */
function stepsOf(children: ReactNode, prefix = ''): Array<[string, ReactElement]> {
	return Children.toArray(children)
		.filter(isValidElement)
		.flatMap((child): Array<[string, ReactElement]> => {
			const key = `${prefix}${child.key}`;
			return child.type === Fragment ? stepsOf((child.props as { children?: ReactNode }).children, key) : [[key, child]];
		});
}

/**
 * Timeline or progress steps. It lays out its `HubMilestone` children, draws the rail between them
 * and numbers them by their order.
 */
export const HubMilestones = forwardRef<HTMLElement, HubMilestonesProps>(function HubMilestones(
	{ children, orientation = 'vertical', pulse = false, reveal, className, ...rest },
	ref
) {
	const host = useRef<HTMLElement>(null);
	const config = useContext(HUB_MILESTONES_CONFIG);
	const [revealing] = useState(() => reveal ?? config?.reveal ?? true);
	const [armed, setArmed] = useState(false);
	const [revealed, setRevealed] = useState(false);

	// Before paint, so the full trail of the server render is never seen emptying.
	useHubLayoutEffect(() => {
		// Without the observer the timeline could never fill again, so it is left full.
		if (!revealing || typeof IntersectionObserver === 'undefined') return;
		setArmed(true);
		return watchMilestonesReveal(host.current!, () => setRevealed(true));
	}, [revealing]);

	return (
		<HubHost
			as="hub-milestones"
			role="list"
			{...rest}
			ref={hubMergeRefs(host, ref)}
			className={hubClassNames(
				'hub-milestones',
				`hub-milestones--${orientation}`,
				pulse && 'hub-milestones--pulse',
				armed && 'hub-milestones--reveal',
				revealed && 'hub-milestones--revealed',
				className
			)}
		>
			{stepsOf(children).map(([key, step], index) => (
				<HubMilestoneIndexContext.Provider key={key} value={index}>
					{step}
				</HubMilestoneIndexContext.Provider>
			))}
		</HubHost>
	);
});
