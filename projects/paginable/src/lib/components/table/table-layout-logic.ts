/**
 * When a table is drawn as cards and its row actions fold, from the width of its own box.
 */
import { HUB_TABLE_LAYOUT_BREAKPOINTS, HubTableLayoutBreakpoint, HubTableLayoutTrigger } from '../../constants/table-layout';

/** The three things that depend on the width. */
export type TableLayoutName = 'list' | 'grid' | 'actionsMenu';

/** Triggers resolved to pixels: `Infinity` for `true`, `null` while off or not a length. */
export type TableThresholds = Record<TableLayoutName, number | null>;

/** Every trigger off. */
export const NO_THRESHOLDS: TableThresholds = { list: null, grid: null, actionsMenu: null };

/** Whether a resolved trigger applies at a width. `Infinity` applies before any measurement. */
export function appliesAt(threshold: number | null, width: number | null): threshold is number {
	if (threshold === null) {
		return false;
	}
	return threshold === Infinity || (width !== null && width < threshold);
}

/**
 * How the records are drawn. Among the active triggers the narrowest one wins, because it is the
 * most specific: with `grid="lg" list="sm"` the list only takes over below `sm`. A tie goes to the
 * list.
 */
export function tableLayout({ list, grid }: TableThresholds, width: number | null): 'table' | 'list' | 'grid' {
	let winner: 'table' | 'list' | 'grid' = 'table';
	let narrowest = Infinity;
	for (const [mode, threshold] of [
		['list', list],
		['grid', grid]
	] as const) {
		if (appliesAt(threshold, width) && (winner === 'table' || threshold < narrowest)) {
			winner = mode;
			narrowest = threshold;
		}
	}
	return winner;
}

/**
 * Resolves a CSS length to pixels. A plain pixel value is read directly; anything else (`rem`,
 * `em`, `calc()`) is laid out on a throwaway probe inside the host, so the browser does the unit
 * arithmetic against the host's own font size.
 *
 * @returns The length in pixels, or `null` when the browser does not accept it as a width.
 */
function toPixels(value: string, host: HTMLElement): number | null {
	const pixels = /^\s*(\d+(?:\.\d+)?)px\s*$/.exec(value);
	if (pixels) {
		return Number(pixels[1]);
	}

	const probe = document.createElement('div');
	probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;block-size:0;overflow:hidden';
	probe.style.inlineSize = value;
	if (!probe.style.inlineSize) {
		return null;
	}
	host.appendChild(probe);
	const width = probe.getBoundingClientRect().width;
	probe.remove();
	return width;
}

/** What {@link watchTableLayout} needs to know. */
export interface TableLayoutWatch {
	/** The element whose width counts. */
	host: HTMLElement;
	/** The triggers as written. One that is not given stays off. */
	triggers: Partial<Record<TableLayoutName, HubTableLayoutTrigger>>;
	/** Whether there is a page to measure. */
	browser: boolean;
	/** Whether to explain a trigger that is not a length. */
	explain: boolean;
	/** Triggers already explained, so a new pass does not repeat the warning. */
	warned: Set<string>;
	/** Called with the resolved triggers. */
	thresholds(thresholds: TableThresholds): void;
	/** Called with each width, and with `null` when nothing depends on it. */
	width(width: number | null): void;
}

/**
 * Resolves the triggers and follows the width of the host while one of them depends on it.
 *
 * @returns Stops following it, when it started.
 */
export function watchTableLayout(watch: TableLayoutWatch): (() => void) | undefined {
	const { host, browser, warned } = watch;
	const resolve = (name: TableLayoutName): number | null => {
		const value = watch.triggers[name];
		if (value === true) {
			return Infinity;
		}
		if (typeof value !== 'string') {
			return null;
		}
		if (Object.hasOwn(HUB_TABLE_LAYOUT_BREAKPOINTS, value)) {
			return HUB_TABLE_LAYOUT_BREAKPOINTS[value as HubTableLayoutBreakpoint];
		}
		const pixels = browser ? toPixels(value, host) : null;
		if (pixels === null && browser && watch.explain && !warned.has(`${name}:${value}`)) {
			warned.add(`${name}:${value}`);
			console.warn(
				`hub-table: "${value}" is not a breakpoint name or a CSS length, so [${name}] stays off. ` +
					`Use true, one of ${Object.keys(HUB_TABLE_LAYOUT_BREAKPOINTS).join(', ')} or a length such as "36rem".`
			);
		}
		return pixels;
	};

	const thresholds = { list: resolve('list'), grid: resolve('grid'), actionsMenu: resolve('actionsMenu') };
	watch.thresholds(thresholds);

	const measured = Object.values(thresholds).some((threshold) => threshold !== null && threshold !== Infinity);
	if (!measured || !browser || typeof ResizeObserver === 'undefined') {
		watch.width(null);
		return undefined;
	}

	const observer = new ResizeObserver((entries) => {
		const entry = entries[entries.length - 1];
		if (entry) {
			watch.width(entry.contentRect.width);
		}
	});
	observer.observe(host);
	return () => observer.disconnect();
}
