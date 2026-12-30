import type { HubNavConfig } from '../models/nav-config.model';

/**
 * Default configuration values for the `hub-nav` component.
 */
export const DEFAULT_NAV_CONFIG: HubNavConfig = {
	orientation: 'horizontal',
	verticalExpandMode: 'accordion',
	dropdownTrigger: 'click',
	position: 'static',
	stickyTop: '0px',
	collapseMode: 'offcanvas',
	collapseBreakpoint: 992,
	offcanvasPosition: 'start',
	ariaLabel: 'Navigation',
	panelMaxVisible: 3,
	sidebarSide: 'left',
	panelWidth: '16rem',
	panelCloseOnReclick: true,
	dropdownRenderMode: 'inline',
	railToggle: true,
	activeIndicator: false,
	followReplacedUrls: true,
	outOfViewHint: 'off'
};
