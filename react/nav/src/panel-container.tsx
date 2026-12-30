import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, hubMergeRefs } from 'react-hub-ui-utils';
import type {
	HubNavDropdownRenderMode,
	HubNavOutOfViewHint,
	HubNavSidebarSide
} from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import type { HubNavPanelState } from '../../../projects/nav/src/models/nav-panel-state.model';
import type {
	HubNavItemTemplateContext,
	HubNavPanelHeaderContext
} from '../../../projects/nav/src/models/nav-template-context.model';
import { navPanelHeaderContexts } from '../../../projects/nav/src/components/nav-panel/nav-panel-logic';
import { HubNavPanel } from './panel';
import { HubNavStateContext, useHubNavState } from './state';

/** What the `ref` of {@link HubNavPanelContainer} holds. */
export interface HubNavPanelContainerHandle {
	/** Root element of the container. */
	readonly element: HTMLElement;
	/** Whether the panel at an index shows its header. */
	shouldShowHeader(index: number, panel: HubNavPanelState): boolean;
}

export interface HubNavPanelContainerProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Panels to paint, outermost first. */
	panels: HubNavPanelState[];
	/** Side of the page the sidebar is on. @default 'left' */
	sidebarSide?: HubNavSidebarSide;
	/** Width of each panel, as CSS. @default '16rem' */
	panelWidth?: string;
	/** Paints the content of each entry instead of the built-in markup. @default null */
	itemTemplate?: ((context: HubNavItemTemplateContext) => ReactNode) | null;
	/** Paints the header of every panel. @default null */
	headerTemplate?: ((context: HubNavPanelHeaderContext) => ReactNode) | null;
	/** Where the submenus of the panels are painted. @default 'inline' */
	dropdownRenderMode?: HubNavDropdownRenderMode;
	/** Class that marks the overlays of one nav. @default '' */
	overlayOwnerClass?: string;
	/** Orientation class of the overlays. @default 'hub-nav--vertical' */
	overlayOrientationClass?: 'hub-nav--horizontal' | 'hub-nav--vertical';
	/** Shows headers only on the panels that replaced their parent. @default false */
	hideFirstPanelHeader?: boolean;
	/** When the pill that points to the active entry shows in each panel. @default 'off' */
	outOfViewHint?: HubNavOutOfViewHint;
	/** Path the pills resolve their entry against. That of the nav or the page by default. */
	url?: string;
	/** Called with the panel id when a panel has to close. */
	onPanelClose?: (panelId: string) => void;
	/** Called with the panel id when a panel has to go back one level. */
	onPanelBack?: (panelId: string) => void;
	/** Called when an entry of a panel is pressed. */
	onItemClick?: (payload: { item: HubNavItem; event: Event }) => void;
	/** Called when a dropdown inside a panel opens or closes. */
	onDropdownToggle?: (item: HubNavItem) => void;
	/** Called when an entry asks for another panel. */
	onPanelOpen?: (item: HubNavItem) => void;
}

/** The stack of side panels of a nav. */
export const HubNavPanelContainer = forwardRef<HubNavPanelContainerHandle, HubNavPanelContainerProps>(
	function HubNavPanelContainer(
		{
			panels,
			sidebarSide = 'left',
			panelWidth = '16rem',
			itemTemplate = null,
			headerTemplate = null,
			dropdownRenderMode = 'inline',
			overlayOwnerClass = '',
			overlayOrientationClass = 'hub-nav--vertical',
			hideFirstPanelHeader = false,
			outOfViewHint = 'off',
			url,
			onPanelClose,
			onPanelBack,
			onItemClick,
			onDropdownToggle,
			onPanelOpen,
			className,
			...rest
		},
		ref
	) {
		const state = useHubNavState();
		const host = useRef<HTMLElement | null>(null);
		const contexts = navPanelHeaderContexts(panels);
		/* A header is only missing its parent context once a drill-down has replaced it. */
		const shouldShowHeader = (_: number, panel: HubNavPanelState) => !hideFirstPanelHeader || panel.isDrillDown;

		useImperativeHandle(ref, () => ({
			get element() {
				return host.current!;
			},
			shouldShowHeader
		}));

		return (
			<HubNavStateContext.Provider value={state}>
				<HubHost
					{...rest}
					as="hub-nav-panel-container"
					ref={hubMergeRefs(host)}
					className={hubClassNames('hub-nav-panel-container', `hub-nav-panel-container--${sidebarSide}`, className)}
				>
					{panels.map((panel, index) => (
						<HubNavPanel
							key={panel.id}
							panel={panel}
							panelWidth={panelWidth}
							headerTemplate={headerTemplate}
							headerContext={contexts[index]}
							itemTemplate={itemTemplate}
							dropdownRenderMode={dropdownRenderMode}
							overlayOwnerClass={overlayOwnerClass}
							overlayOrientationClass={overlayOrientationClass}
							showHeader={shouldShowHeader(index, panel)}
							isLast={index === panels.length - 1}
							outOfViewHint={outOfViewHint}
							url={url}
							onClosePanel={onPanelClose}
							onBackClick={onPanelBack}
							onItemClick={onItemClick}
							onDropdownToggle={onDropdownToggle}
							onPanelOpen={onPanelOpen}
						/>
					))}
				</HubHost>
			</HubNavStateContext.Provider>
		);
	}
);
