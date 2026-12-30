import { forwardRef, type ForwardedRef, type ReactNode } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import type { HubNavCollapseMode, HubNavOffcanvasPosition } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import type {
	HubNavItemTemplateContext,
	HubNavStartTemplateContext
} from '../../../projects/nav/src/models/nav-template-context.model';
import { HubNavItemList } from './item-list';
import { useHubNavState } from './state';

/** The drawer is always the collapsed presentation; `inDrawer` tells it from the top bar. */
const SLOT_CONTEXT = { collapsed: true, inDrawer: true } as const;

/** The menu of a collapsed nav: a drawer, a panel under the toggler or a full screen. */
export const HubNavMobilePanel = forwardRef(function HubNavMobilePanel(
	{
		items,
		isOpen = false,
		mode = 'offcanvas',
		offcanvasPosition = 'start',
		itemTemplate = null,
		renderStart,
		renderEnd,
		onClosePanel,
		onItemClick,
		onDropdownToggle
	}: {
		/** Entries of the menu. */
		items: HubNavItem[];
		/** Whether the menu is open. */
		isOpen?: boolean;
		/** How it shows. */
		mode?: HubNavCollapseMode;
		/** Side the drawer comes from. */
		offcanvasPosition?: HubNavOffcanvasPosition;
		/** Paints the content of each entry. */
		itemTemplate?: ((context: HubNavItemTemplateContext) => ReactNode) | null;
		/** Block above the entries. */
		renderStart?: (context: HubNavStartTemplateContext) => ReactNode;
		/** Block under the entries. */
		renderEnd?: (context: HubNavStartTemplateContext) => ReactNode;
		/** Called when the menu has to close. */
		onClosePanel?: () => void;
		/** Called when an entry is pressed. */
		onItemClick?: (payload: { item: HubNavItem; event: Event }) => void;
		/** Called when a dropdown opens or closes. */
		onDropdownToggle?: (item: HubNavItem) => void;
	},
	ref: ForwardedRef<HTMLElement>
) {
	const { labels } = useHubNavState();

	return (
		<HubHost
			ref={ref}
			as="hub-nav-mobile-panel"
			className={hubClassNames(
				'hub-nav-mobile-panel',
				isOpen && 'hub-nav-mobile-panel--open',
				`hub-nav-mobile-panel--${mode}`,
				`hub-nav-mobile-panel--${offcanvasPosition}`
			)}
		>
			{isOpen && (
				<>
					{mode !== 'dropdown' && <div className="hub-nav-mobile-panel__backdrop" onClick={onClosePanel} />}
					<div className="hub-nav-mobile-panel__content">
						<div className="hub-nav-mobile-panel__header">
							<button
								type="button"
								className="hub-nav-mobile-panel__close"
								aria-label={labels.closeNavigation}
								onClick={onClosePanel}
							>
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						{renderStart && (
							<div className="hub-nav-slot hub-nav-slot--start hub-nav-mobile-panel__start">
								{renderStart(SLOT_CONTEXT)}
							</div>
						)}
						<div className="hub-nav-mobile-panel__body">
							<HubNavItemList
								items={items}
								depth={0}
								forceAccordionMode
								itemTemplate={itemTemplate}
								onItemClick={(payload) => {
									onItemClick?.(payload);
									/* A press that navigates closes the menu; a caret does not get here. */
									if (payload.item.route) onClosePanel?.();
								}}
								onDropdownToggle={onDropdownToggle}
							/>
						</div>
						{renderEnd && (
							<div className="hub-nav-slot hub-nav-slot--end hub-nav-mobile-panel__end">
								{renderEnd(SLOT_CONTEXT)}
							</div>
						)}
					</div>
				</>
			)}
		</HubHost>
	);
});
