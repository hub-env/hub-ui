import { forwardRef, useContext, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, resolveHubAccent, useHubHandle } from 'react-hub-ui-utils';
import { milestoneStateText } from '../../../projects/milestones/src/lib/milestones.logic';
import type { HubMilestoneState } from '../../../projects/milestones/src/lib/milestones.types';
import { HUB_MILESTONES_CONFIG } from './config';
import { HubMilestoneIndexContext } from './index-context';

export interface HubMilestoneProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Body of the step, next to its node. */
	children?: ReactNode;
	/** Visual state of the node and its connector. @default 'pending' */
	state?: HubMilestoneState;
	/** Accent of this node: a semantic name or any CSS colour. It wins over the state. @default '' */
	color?: string;
	/**
	 * The state in words, read out with the step and clipped out of the page. It wins over the
	 * `stateLabels` of the provider, and `''` silences this step.
	 */
	stateLabel?: string;
	/** Text inside the node when there is no `node`. @default '' */
	label?: string;
	/** Content of the node, such as an icon or an avatar, in place of the label or the number. */
	node?: ReactNode;
}

/** What the `ref` of a milestone holds. */
export interface HubMilestoneHandle {
	/** The root element. */
	element: HTMLElement;
	/** Numbers the node by hand, from zero, in place of its position in the timeline. */
	setAutoIndex(index: number): void;
}

/**
 * One step of a `HubMilestones` timeline: a node, numbered by its position unless it has its own
 * content, and the body next to it.
 */
export const HubMilestone = forwardRef<HubMilestoneHandle, HubMilestoneProps>(function HubMilestone(
	{ children, state = 'pending', color = '', stateLabel, label = '', node, className, style, ...rest },
	ref
) {
	const host = useRef<HTMLElement>(null);
	const position = useContext(HubMilestoneIndexContext);
	const [forced, setForced] = useState<number>();
	const config = useContext(HUB_MILESTONES_CONFIG);
	const index = forced ?? position;
	const stateText = milestoneStateText(stateLabel, state, config);

	useHubHandle(ref, {
		get element() {
			return host.current!;
		},
		setAutoIndex: setForced
	});
	/* `node={done && <Check />}` leaves `false` behind, which is no content of its own. */
	const content = typeof node === 'boolean' ? undefined : node;

	return (
		<HubHost
			as="hub-milestone"
			role="listitem"
			{...rest}
			ref={host}
			className={hubClassNames('hub-milestone', `hub-milestone--${state}`, className)}
			data-state={state}
			aria-current={state === 'active' ? 'step' : rest['aria-current']}
			style={
				{
					'--hub-milestone-node-color': resolveHubAccent(color) ?? undefined,
					'--hub-milestone-index': index,
					...style
				} as CSSProperties
			}
		>
			<div className="hub-milestone__rail" aria-hidden="true">
				<span className="hub-milestone__node">{content ?? (label || index + 1)}</span>
				{state === 'error' && <span className="hub-milestone__marker">!</span>}
				<span className="hub-milestone__connector" />
			</div>
			<div className="hub-milestone__body">
				{stateText && <span className="hub-milestone__state">{stateText}</span>}
				{children}
			</div>
		</HubHost>
	);
});
