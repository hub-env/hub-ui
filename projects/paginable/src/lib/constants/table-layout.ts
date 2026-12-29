/** Named widths a table layout trigger can use, matching the usual grid breakpoints. */
export type HubTableLayoutBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

/**
 * When a layout of `<hub-table>` (`list`, `grid`, `actionsMenu`) applies: `false` never, `true`
 * always, a breakpoint name or any CSS length while the table's own box is narrower than it.
 */
export type HubTableLayoutTrigger = boolean | HubTableLayoutBreakpoint | (string & {});

/** Pixel width behind every {@link HubTableLayoutBreakpoint}. */
export const HUB_TABLE_LAYOUT_BREAKPOINTS: Readonly<Record<HubTableLayoutBreakpoint, number>> = {
	sm: 576,
	md: 768,
	lg: 992,
	xl: 1200,
	xxl: 1400
};
