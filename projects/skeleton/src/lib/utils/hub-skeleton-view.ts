import {
	HubSkeletonBreakpoint,
	HubSkeletonParams,
	HubSkeletonPreset,
	HubSkeletonRenderNode,
	HubSkeletonTemplateInput
} from '../models/hub-skeleton.types';
import { HUB_SKELETON_DEFAULT_PRESETS } from '../presets/hub-skeleton-default-presets';
import {
	interpolateHubSkeletonParams,
	parseHubSkeletonDsl,
	resolveHubSkeletonNodes,
	resolveTemplateDsl
} from './hub-skeleton-dsl';

/** What the renderer asks of a preset catalogue. */
export interface HubSkeletonPresetSource {
	getPreset(name: string): HubSkeletonPreset | undefined;
}

/** What a skeleton was asked to show. */
export interface HubSkeletonRequest {
	readonly preset: string | null;
	readonly template: HubSkeletonTemplateInput | null;
	readonly params: HubSkeletonParams;
	readonly variant: string | null;
}

/**
 * Puts the custom preset groups on top of the bundled catalogue.
 *
 * @param groups Custom presets; a later one replaces an earlier one with the same name.
 * @returns All presets by name.
 */
export function mergeHubSkeletonPresets(groups: readonly (readonly HubSkeletonPreset[])[]): Map<string, HubSkeletonPreset> {
	const merged = new Map<string, HubSkeletonPreset>();

	for (const presetGroup of [HUB_SKELETON_DEFAULT_PRESETS, ...groups]) {
		for (const preset of presetGroup) {
			merged.set(preset.name, preset);
		}
	}

	return merged;
}

/**
 * Turns a request into the tree of nodes to paint.
 *
 * @param request Preset or inline template, with its params and variant.
 * @param registry Catalogue the preset names are looked up in.
 * @param breakpoint Active breakpoint.
 * @returns Render nodes.
 * @throws When there is neither preset nor template, or the preset does not exist.
 */
export function resolveHubSkeletonView(
	request: HubSkeletonRequest,
	registry: HubSkeletonPresetSource,
	breakpoint: HubSkeletonBreakpoint
): readonly HubSkeletonRenderNode[] {
	const { template, params, variant } = resolveRequest(request, registry);
	const dsl = interpolateHubSkeletonParams(resolveTemplateDsl(template, breakpoint), params);

	return resolveHubSkeletonNodes(parseHubSkeletonDsl(dsl, { allowNone: true }), {
		breakpoint,
		params,
		registry,
		fallbackVariant: variant ?? undefined
	});
}

/**
 * Converts node props into the CSS custom properties the stylesheet reads.
 *
 * @param node Render node.
 * @returns Style object; `null` leaves the property out.
 */
export function hubSkeletonNodeStyles(node: HubSkeletonRenderNode): Record<string, string | null> {
	const props = node.props;
	return {
		'--hub-skeleton-node-width': toCssSize(props['width']),
		'--hub-skeleton-node-height': toCssSize(props['height']),
		'--hub-skeleton-node-size': toCssSize(props['size']),
		'--hub-skeleton-node-radius': toCssSize(props['radius']),
		'--hub-skeleton-node-gap': toCssSize(props['gap']),
		'--hub-skeleton-node-columns': props['columns'] ?? null,
		'--hub-skeleton-node-align': props['align'] ?? null,
		'--hub-skeleton-node-justify': props['justify'] ?? null
	};
}

function resolveRequest(
	{ preset: presetName, template: inlineTemplate, params, variant }: HubSkeletonRequest,
	registry: HubSkeletonPresetSource
): {
	readonly template: HubSkeletonTemplateInput;
	readonly params: HubSkeletonParams;
	readonly variant: string | null;
} {
	if (presetName) {
		const preset = registry.getPreset(presetName);
		if (!preset) {
			throw new Error(`Unknown skeleton preset "${presetName}".`);
		}

		const activeVariant = variant ? preset.variants?.[variant] : undefined;
		return {
			template: activeVariant?.template ?? preset.template,
			params: {
				...preset.defaults,
				...activeVariant?.defaults,
				...params
			},
			variant
		};
	}

	if (!inlineTemplate) {
		throw new Error('hub-skeleton requires either `preset` or `template`.');
	}

	return { template: inlineTemplate, params, variant };
}

function toCssSize(value: string | undefined): string | null {
	if (!value) {
		return null;
	}

	if (/^-?\d+(\.\d+)?$/.test(value)) {
		return `${value}px`;
	}

	return value;
}
