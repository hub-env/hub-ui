import { forwardRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { HubHost, hubClassNames, useHubLink, useHubOverflowTooltip, useHubTooltip } from 'react-hub-ui-utils';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import type { HubNavItemTemplateContext } from '../../../projects/nav/src/models/nav-template-context.model';
import { pressNavCaret, pressNavItem, pressNavRoute } from '../../../projects/nav/src/components/nav-item/nav-item-logic';
import { navHref } from './route';
import { useHubNavState } from './state';

export interface HubNavItemComponentProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Entry to paint. */
	item: HubNavItem;
	/** Nesting depth, 0 at the root. @default 0 */
	depth?: number;
	/** Whether the entry is marked as active. @default false */
	isActive?: boolean;
	/** Whether its children are showing. @default false */
	isExpanded?: boolean;
	/** Paints the content of the entry instead of the built-in markup. @default null */
	itemTemplate?: ((context: HubNavItemTemplateContext) => ReactNode) | null;
	/** Behaves as an entry of the mobile accordion, with its caret. @default false */
	forceAccordionMode?: boolean;
	/** Called when the entry is pressed. */
	onClicked?: (payload: { item: HubNavItem; event: Event }) => void;
	/** Called when its children have to open or close. */
	onToggleDropdown?: (item: HubNavItem) => void;
}

/** One entry of a nav: link, dropdown trigger, header or custom content. */
export const HubNavItemComponent = forwardRef<HTMLElement, HubNavItemComponentProps>(function HubNavItemComponent(
	{
		item,
		depth = 0,
		isActive = false,
		isExpanded = false,
		itemTemplate = null,
		forceAccordionMode = false,
		onClicked,
		onToggleDropdown,
		className,
		...rest
	},
	ref
) {
	const state = useHubNavState();
	const Link = useHubLink();
	const rail = state.railActive;
	const hasChildren = !!item.children?.length;
	const isParent = item.type === 'dropdown' || hasChildren;
	const routed = !!item.route;
	/* The rail has no room for a split caret: the whole entry is the trigger, as in panel mode. */
	const caret = isParent && (forceAccordionMode || (!rail && state.getEffectiveExpandMode(item) !== 'panel'));
	const current = !isActive ? undefined : state.explicitMark(item) === true ? 'location' : 'page';
	const tooltip = useHubTooltip(rail ? item.label : '', {
		placement: state.config.sidebarSide === 'right' ? 'left' : 'right'
	});
	const overflow = useHubOverflowTooltip<HTMLSpanElement>(item.label, { showDelay: 1500 });

	const actions = {
		toggle: (entry: HubNavItem) => onToggleDropdown?.(entry),
		clicked: (entry: HubNavItem, event: Event) => onClicked?.({ item: entry, event })
	};
	/* React has to know that the press was cancelled, or a router link would still navigate. */
	const press = (work: (event: Event) => void) => (event: MouseEvent) => {
		work(event.nativeEvent);
		if (event.nativeEvent.defaultPrevented) event.preventDefault();
	};
	const onPress = press((event) => pressNavItem(item, event, actions));

	const glyph = () => {
		if (item.icon) {
			return state.iconTemplate ? (
				<span className="hub-nav-item__icon" aria-hidden="true">
					{state.iconTemplate({ $implicit: item, rail })}
				</span>
			) : (
				<span className={hubClassNames('hub-nav-item__icon', item.icon)} aria-hidden="true" />
			);
		}
		/* A rail hides the labels, and an entry without an icon would be an invisible target. */
		return rail && item.label ? (
			<span className="hub-nav-item__initial" aria-hidden="true">
				{item.label.charAt(0)}
			</span>
		) : null;
	};

	const body = (
		<>
			{glyph()}
			<span className="hub-nav-item__label" {...overflow}>
				{item.label}
			</span>
			{item.badge ? <span className={hubClassNames('hub-nav-item__badge', item.badgeClass)}>{item.badge}</span> : null}
		</>
	);

	const linkClass = (...more: Array<string | false>) =>
		hubClassNames(
			'hub-nav-item__link',
			...more,
			isActive && 'hub-nav-item__link--active',
			item.disabled && 'hub-nav-item__link--disabled'
		);
	const shared = {
		role: 'menuitem',
		tabIndex: item.disabled ? -1 : 0,
		'aria-disabled': item.disabled || undefined,
		'aria-current': current,
		...tooltip
	} as const;

	let content: ReactNode;
	if (itemTemplate) {
		content = itemTemplate({ $implicit: item, active: isActive, expanded: isExpanded, depth, rail });
	} else if (item.type === 'header') {
		content = (
			<span className="hub-nav-item__header" role="presentation">
				{item.label}
			</span>
		);
	} else if (item.type === 'link' && routed) {
		content = (
			<Link {...shared} href={navHref(item)} className={linkClass()} onClick={onPress}>
				{body}
			</Link>
		);
	} else if (isParent && routed) {
		content = (
			<div className="hub-nav-item__compound">
				<Link
					{...shared}
					href={navHref(item)}
					className={linkClass(caret && 'hub-nav-item__link--split')}
					aria-expanded={caret ? undefined : isExpanded}
					aria-haspopup={caret ? undefined : true}
					onClick={press((event) => pressNavRoute(item, event, caret, actions))}
				>
					{body}
				</Link>
				{caret && (
					<button
						type="button"
						className={hubClassNames(
							'hub-nav-item__caret-button',
							isActive && 'hub-nav-item__caret-button--active',
							isExpanded && 'hub-nav-item__caret-button--expanded',
							item.disabled && 'hub-nav-item__caret-button--disabled'
						)}
						tabIndex={item.disabled ? -1 : 0}
						aria-label={state.toggleSectionLabel(item.label)}
						aria-expanded={isExpanded}
						aria-haspopup={true}
						aria-disabled={item.disabled || undefined}
						onClick={press((event) => pressNavCaret(item, event, actions))}
					>
						<span className="hub-nav-item__caret" aria-hidden="true" />
					</button>
				)}
			</div>
		);
	} else {
		content = (
			<button
				type="button"
				{...shared}
				className={linkClass(isParent && 'hub-nav-item__dropdown-toggle')}
				aria-expanded={isParent ? isExpanded : undefined}
				aria-haspopup={isParent ? true : undefined}
				onClick={onPress}
			>
				{body}
				{isParent && caret && <span className="hub-nav-item__caret" aria-hidden="true" />}
			</button>
		);
	}

	return (
		<HubHost
			role="none"
			data-item-id={item.id}
			{...rest}
			as="hub-nav-item"
			ref={ref}
			className={hubClassNames(
				'hub-nav-item',
				isActive && 'hub-nav-item--active',
				item.disabled && 'hub-nav-item--disabled',
				hasChildren && 'hub-nav-item--has-children',
				isExpanded && 'hub-nav-item--expanded',
				item.type === 'header' && 'hub-nav-item--header',
				item.cssClass,
				className
			)}
		>
			{content}
		</HubHost>
	);
});
