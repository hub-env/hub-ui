import { forwardRef, useImperativeHandle, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, hubMergeRefs, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import type { HubNavDropdownRenderMode, HubNavOutOfViewHint } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import type { HubNavPanelState } from '../../../projects/nav/src/models/nav-panel-state.model';
import type {
	HubNavItemTemplateContext,
	HubNavPanelHeaderContext
} from '../../../projects/nav/src/models/nav-template-context.model';
import { onNavPanelKey } from '../../../projects/nav/src/components/nav-panel/nav-panel-logic';
import { HubNavActiveHint } from './active-hint';
import { HubNavItemList } from './item-list';
import { useNavRoute } from './route';
import { HubNavStateContext, useHubNavState } from './state';

/** What the `ref` of {@link HubNavPanel} holds. */
export interface HubNavPanelHandle {
	/** Root element of the panel. */
	readonly element: HTMLElement;
	/** Focuses the first control of the panel once it is painted. */
	focusFirstItem(): void;
}

export interface HubNavPanelProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Panel to paint. */
	panel: HubNavPanelState;
	/** Width of the panel, as CSS. @default '16rem' */
	panelWidth?: string;
	/** Whether it is the outermost panel of a vertical stack. @default false */
	isLast?: boolean;
	/** Paints the header instead of the title, also where `showHeader` is off. @default null */
	headerTemplate?: ((context: HubNavPanelHeaderContext) => ReactNode) | null;
	/** What `headerTemplate` is told about this panel. @default null */
	headerContext?: HubNavPanelHeaderContext | null;
	/** Paints the content of each entry instead of the built-in markup. @default null */
	itemTemplate?: ((context: HubNavItemTemplateContext) => ReactNode) | null;
	/** Where the submenus of the panel are painted. @default 'inline' */
	dropdownRenderMode?: HubNavDropdownRenderMode;
	/** Class that marks the overlays of one nav. @default '' */
	overlayOwnerClass?: string;
	/** Orientation class of the overlays. @default 'hub-nav--vertical' */
	overlayOrientationClass?: 'hub-nav--horizontal' | 'hub-nav--vertical';
	/** Whether the header with the title shows. @default true */
	showHeader?: boolean;
	/** When the pill that points to the active entry shows. @default 'off' */
	outOfViewHint?: HubNavOutOfViewHint;
	/** Path the pill resolves the active entry against. That of the nav or the page by default. */
	url?: string;
	/** Called with the panel id when the panel has to close. */
	onClosePanel?: (panelId: string) => void;
	/** Called with the panel id when it has to go back one level. */
	onBackClick?: (panelId: string) => void;
	/** Called when an entry is pressed. */
	onItemClick?: (payload: { item: HubNavItem; event: Event }) => void;
	/** Called when a dropdown of the panel opens or closes. */
	onDropdownToggle?: (item: HubNavItem) => void;
	/** Called when an entry asks for another panel. */
	onPanelOpen?: (item: HubNavItem) => void;
}

/** A side panel: a header with back and close, and the entries of one level. */
export const HubNavPanel = forwardRef<HubNavPanelHandle, HubNavPanelProps>(function HubNavPanel(
	{
		panel,
		panelWidth = '16rem',
		isLast = false,
		headerTemplate = null,
		headerContext = null,
		itemTemplate = null,
		dropdownRenderMode = 'inline',
		overlayOwnerClass = '',
		overlayOrientationClass = 'hub-nav--vertical',
		showHeader = true,
		outOfViewHint = 'off',
		url,
		onClosePanel,
		onBackClick,
		onItemClick,
		onDropdownToggle,
		onPanelOpen,
		className,
		style,
		...rest
	},
	ref
) {
	const state = useHubNavState();
	const route = useNavRoute(url);
	const labels = state.labels;
	const host = useRef<HTMLElement | null>(null);
	const [body, setBody] = useState<HTMLDivElement | null>(null);

	const onKey = useHubEvent((event: KeyboardEvent) =>
		onNavPanelKey(event, host.current!, panel.isDrillDown, {
			close: () => onClosePanel?.(panel.id),
			back: () => onBackClick?.(panel.id)
		})
	);
	/* A listener of the element, so it hears the keys its list lets through. */
	useHubLayoutEffect(() => {
		const element = host.current;
		element?.addEventListener('keydown', onKey);
		return () => element?.removeEventListener('keydown', onKey);
	}, [onKey]);

	useImperativeHandle(ref, () => ({
		get element() {
			return host.current!;
		},
		focusFirstItem: () => {
			requestAnimationFrame(() => {
				host.current
					?.querySelector<HTMLElement>(
						'.hub-nav-item__link, .hub-nav-item__caret-button, .hub-nav-item__dropdown-toggle'
					)
					?.focus();
			});
		}
	}));

	const back = panel.isDrillDown && (
		<button
			type="button"
			className="hub-nav-panel__back"
			aria-label={labels.goBack}
			onClick={() => onBackClick?.(panel.id)}
		>
			<span aria-hidden="true">&#8592;</span>
		</button>
	);
	/* A drill-down panel replaced the one before it, so its way out is Back. */
	const close = !panel.isDrillDown && (
		<button
			type="button"
			className="hub-nav-panel__close"
			aria-label={labels.closePanel}
			onClick={() => onClosePanel?.(panel.id)}
		>
			<span aria-hidden="true">&times;</span>
		</button>
	);

	return (
		<HubNavStateContext.Provider value={state}>
			<HubHost
				role="navigation"
				aria-label={labels.panelNavigation.replace('{label}', panel.parentItem.label)}
				tabIndex={-1}
				{...rest}
				as="hub-nav-panel"
				ref={hubMergeRefs(host)}
				className={hubClassNames(
					'hub-nav-panel',
					panel.isDrillDown && 'hub-nav-panel--drill-down',
					isLast && 'hub-nav-panel--last',
					className
				)}
				style={{ ...style, width: panelWidth }}
			>
				{headerTemplate ? (
					<div className="hub-nav-panel__header hub-nav-panel__header--custom">
						{back}
						{headerContext && headerTemplate(headerContext)}
						{showHeader && close}
					</div>
				) : (
					showHeader && (
						<div className="hub-nav-panel__header">
							{back}
							<span className="hub-nav-panel__title">{panel.parentItem.label}</span>
							{close}
						</div>
					)
				)}
				<div ref={setBody} className="hub-nav-panel__body">
					<HubNavItemList
						items={panel.items}
						depth={0}
						itemTemplate={itemTemplate}
						dropdownRenderMode={dropdownRenderMode}
						overlayOwnerClass={overlayOwnerClass}
						overlayOrientationClass={overlayOrientationClass}
						onItemClick={onItemClick}
						onDropdownToggle={onDropdownToggle}
						onPanelOpen={onPanelOpen}
					/>
				</div>
				{outOfViewHint !== 'off' && (
					<HubNavActiveHint
						container={body}
						items={panel.items}
						url={route.url}
						mode={outOfViewHint}
						descend={false}
					/>
				)}
			</HubHost>
		</HubNavStateContext.Provider>
	);
});
