import { forwardRef, useMemo, useRef, useSyncExternalStore, type CSSProperties, type HTMLAttributes } from 'react';
import type {
	HubSkeletonAppearance,
	HubSkeletonParams,
	HubSkeletonRenderNode,
	HubSkeletonTemplateInput
} from '../../../projects/skeleton/src/lib/models/hub-skeleton.types';
import { resolveBreakpointFromWidth } from '../../../projects/skeleton/src/lib/utils/hub-skeleton-dsl';
import { hubSkeletonNodeStyles, resolveHubSkeletonView } from '../../../projects/skeleton/src/lib/utils/hub-skeleton-view';
import { HubHost } from '../../utils/src/host';
import { useHubSkeletonPresetRegistry } from './presets';

export interface HubSkeletonProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Name of a bundled or registered preset. @default null */
	preset?: string | null;
	/** Inline template in the compact DSL, or a definition with breakpoint overrides. @default null */
	template?: HubSkeletonTemplateInput | null;
	/** Values written into the `{{param}}` placeholders. @default {} */
	params?: HubSkeletonParams;
	/** Named variant of the preset. @default null */
	variant?: string | null;
	/** Turns the shimmer on. @default true */
	animated?: boolean;
	/** Tone of the surfaces. @default 'default' */
	appearance?: HubSkeletonAppearance;
	/** Accessible name of the loading region, the only thing a screen reader gets. @default 'Loading placeholder' */
	ariaLabel?: string;
}

const NO_PARAMS: HubSkeletonParams = {};

/* The width assumed where there is no window, so a server paints the desktop layout. */
const SERVER_WIDTH = 1200;

function watchWidth(changed: () => void): () => void {
	window.addEventListener('resize', changed, { passive: true });
	return () => window.removeEventListener('resize', changed);
}

const nodeClass = ({ type, props, isSurface }: HubSkeletonRenderNode): string =>
	[
		'hub-skeleton__node',
		isSurface && 'hub-skeleton__node--surface',
		`hub-skeleton__node--${type}`,
		type === 'stack' && props['direction'] === 'row' && 'hub-skeleton__node--row',
		props['grow'] === 'true' && 'hub-skeleton__node--grow'
	]
		.filter(Boolean)
		.join(' ');

const paint = (nodes: readonly HubSkeletonRenderNode[]) =>
	nodes.map((node, index) => (
		// Repeated nodes can share an id, so the position is part of the key.
		<div
			key={`${node.id} ${index}`}
			className={nodeClass(node)}
			style={hubSkeletonNodeStyles(node) as CSSProperties}
			aria-hidden="true"
		>
			{node.children.length > 0 && paint(node.children)}
		</div>
	));

/** Loading placeholder drawn from a preset or from a template of its own. */
export const HubSkeleton = forwardRef<HTMLElement, HubSkeletonProps>(function HubSkeleton(
	{
		preset = null,
		template = null,
		params = NO_PARAMS,
		variant = null,
		animated = true,
		appearance = 'default',
		ariaLabel = 'Loading placeholder',
		...rest
	},
	ref
) {
	const registry = useHubSkeletonPresetRegistry();
	const width = useSyncExternalStore(
		watchWidth,
		() => window.innerWidth,
		() => SERVER_WIDTH
	);
	const breakpoint = resolveBreakpointFromWidth(width);
	const drawn = useRef<readonly HubSkeletonRenderNode[]>([]);
	/* A template that cannot be parsed, such as one repeated zero times, is logged and the last good
	 * drawing stays: a loading placeholder must not take the whole application down with it. */
	const nodes = useMemo(() => {
		try {
			drawn.current = resolveHubSkeletonView({ preset, template, params, variant }, registry, breakpoint);
		} catch (error) {
			console.error(error);
		}
		return drawn.current;
	}, [preset, template, params, variant, registry, breakpoint]);
	const modifiers = [
		'hub-skeleton',
		animated && 'hub-skeleton--animated',
		appearance !== 'default' && `hub-skeleton--${appearance}`
	];

	return (
		<HubHost as="hub-skeleton" {...rest} ref={ref}>
			<div
				className={modifiers.filter(Boolean).join(' ')}
				aria-label={ariaLabel}
				role="status"
				aria-live="polite"
				aria-busy="true"
			>
				{paint(nodes)}
			</div>
		</HubHost>
	);
});
