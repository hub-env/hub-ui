/** Attributes of an element that is the header or the footer band of a panel. */
export interface HubPanelBandProps {
	/** Class that makes the element the band of the panel. */
	className: string;
}

const HEADER = { className: 'hub-panels__panel-header' };
const FOOTER = { className: 'hub-panels__panel-footer' };

/**
 * Attributes for the element given to the `header` prop of a panel:
 * `header={<div {...useHubPanelHeader()}>…</div>}`.
 */
export function useHubPanelHeader(): HubPanelBandProps {
	return HEADER;
}

/** Attributes for the element given to the `footer` prop of a panel. */
export function useHubPanelFooter(): HubPanelBandProps {
	return FOOTER;
}
