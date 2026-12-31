import {
	forwardRef,
	useContext,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import { HubHost, hubMergeRefs, resolveHubAccent, useHubControlled, useHubId, useHubLayoutEffect } from 'react-hub-ui-utils';
import { classes } from './classes';
import { panelQueryString, panelRoute } from '../../../projects/panels/src/lib/utils/panel-route';
import { PanelsContext } from './context';
import type { PanelRecord } from './controller';
import { goTo } from './location';
import type { HubPanelAppearance, HubPanelVariant } from './types';

/** Props of {@link HubPanel}. */
export interface HubPanelProps extends Omit<HTMLAttributes<HTMLElement>, 'id' | 'children'> {
	/** Tag of the root element. With any other than `hub-panel` it also gets a `hub-panel` attribute. @default 'hub-panel' */
	as?: string;
	/** Header of the panel: the tab label or the accordion row. */
	heading?: ReactNode;
	/** Controls placed beside the accordion header button, reachable while the row is collapsed. */
	headingActions?: ReactNode;
	/** Content of the header band. Give the element the props of `useHubPanelHeader()`. */
	header?: ReactNode;
	/** Content of the footer band. Give the element the props of `useHubPanelFooter()`. */
	footer?: ReactNode;
	/** Body of the panel. */
	children?: ReactNode;
	/** Makes it a card of its own even inside a container. @default false */
	standalone?: boolean;
	/** Look of a card panel. Ignored by tabs, pills and accordion. @default 'card' */
	appearance?: HubPanelAppearance;
	/** Accent of a card or alert: a semantic name, a registered accent or any CSS colour. */
	variant?: HubPanelVariant | (string & {});
	/** Card view: fills the height of the parent and lets the body scroll. @default false */
	fill?: boolean;
	/** Card view: removes the padding of the body. @default false */
	flush?: boolean;
	/** Id that pairs the header with the content for assistive technology. Generated when omitted. */
	id?: string;
	/** The panel cannot be activated. @default false */
	disabled?: boolean;
	/** Shows a remove button and lets the Delete key remove the panel. @default false */
	removable?: boolean;
	/** Accessible name of the remove button. @default 'Remove panel' */
	removeLabel?: string;
	/** How a routed panel is compared with the address: the path, or the path and the query. @default 'route' */
	pathMatch?: 'route' | 'full';
	/** Route that turns this into a routed panel. */
	routerLink?: string | string[] | null;
	/** Query params added when going to `routerLink`. */
	queryParams?: Record<string, unknown> | null;
	/** Extra classes for both the header in the strip and the panel. */
	customClass?: string;
	/** Value the panel contributes to the container as a form field. Its `id` when omitted. */
	value?: unknown;
	/** Whether the panel is active (expanded, in an accordion). */
	active?: boolean;
	/** Initial state while nobody controls `active`. @default false */
	defaultActive?: boolean;
	/** Called when the panel wants to change `active`. */
	onActiveChange?: (active: boolean) => void;
	/** Called when the panel becomes active. */
	onSelectPanel?: (panel: HubPanelHandle) => void;
	/** Called when the panel stops being active. */
	onDeselectPanel?: (panel: HubPanelHandle) => void;
	/** Called when the user removes the panel. */
	onRemoved?: (panel: HubPanelHandle) => void;
}

/** What the `ref` of a {@link HubPanel} gives. */
export interface HubPanelHandle {
	readonly element: HTMLElement;
	readonly id: string;
	readonly heading: ReactNode;
	readonly disabled: boolean;
	readonly removable: boolean;
	readonly value: unknown;
	readonly active: boolean;
	/** Goes to the route of the panel. Does nothing without `routerLink`. */
	navigate: () => void;
}

let keys = 0;

/** A record that answers for one mounted panel. The component keeps it up to date. */
function createRecord(): PanelRecord {
	const record = { key: keys++, props: {}, id: '', active: false } as PanelRecord;
	record.navigate = () => {
		const route = panelRoute(record.props.routerLink);
		if (!route) return;
		const query = panelQueryString(record.props.queryParams);
		goTo(query ? `${route}?${query}` : route);
	};
	record.handle = {
		get element() {
			return record.element;
		},
		get id() {
			return record.id;
		},
		get heading() {
			return record.props.heading;
		},
		get disabled() {
			return Boolean(record.props.disabled);
		},
		get removable() {
			return Boolean(record.props.removable);
		},
		get value() {
			return record.props.value !== undefined ? record.props.value : record.id;
		},
		get active() {
			return record.active;
		},
		navigate: () => record.navigate()
	};
	return record;
}

const sameProps = (a: object, b: object) =>
	Object.keys(a).length === Object.keys(b).length &&
	Object.entries(a).every(([name, value]) => Object.is(value, (b as Record<string, unknown>)[name]));

/** One content panel: a tab pane, an accordion row, or a card of its own. */
export const HubPanel = forwardRef<HubPanelHandle, HubPanelProps>(function HubPanel(props, ref) {
	const {
		as = 'hub-panel',
		heading,
		headingActions,
		header,
		footer,
		children,
		standalone,
		appearance = 'card',
		variant,
		fill,
		flush,
		id: ownId,
		disabled = false,
		removable = false,
		removeLabel = 'Remove panel',
		pathMatch: _pathMatch,
		routerLink: _routerLink,
		queryParams: _queryParams,
		customClass,
		value: _value,
		active: activeProp,
		defaultActive = false,
		onActiveChange,
		onSelectPanel,
		onDeselectPanel,
		onRemoved: _onRemoved,
		className,
		style,
		...rest
	} = props;
	const tabset = useContext(PanelsContext);
	const group = standalone ? null : tabset;
	const accordion = group?.type === 'accordion';
	const card = !group || group.type === 'card';
	const alert = appearance === 'alert' && card;
	const tabless = group?.tabless ?? false;

	const generated = useHubId('hub-panel');
	const id = ownId ?? generated;
	const [active, changeActive] = useHubControlled(activeProp, defaultActive, onActiveChange);
	const [record] = useState(createRecord);
	const element = useRef<HTMLElement | null>(null);
	const collapse = useRef<HTMLDivElement | null>(null);
	const registered = useRef(false);
	const wasActive = useRef(false);
	const controller = group?.controller;

	useHubLayoutEffect(() => {
		const changed = !sameProps(record.props, props) || record.active !== active || record.id !== id;
		record.element = element.current!;
		record.props = props;
		record.id = id;
		record.active = active;
		record.setActive = (next) => {
			if (record.active === next) return;
			record.active = next;
			changeActive(next);
			controller?.changed();
		};
		if (changed && registered.current) controller?.refresh();
	});

	useHubLayoutEffect(() => {
		if (!controller) return;
		registered.current = true;
		controller.add(record);
		return () => {
			registered.current = false;
			controller.drop(record);
		};
	}, [controller, record]);

	useHubLayoutEffect(() => {
		collapse.current?.toggleAttribute('inert', accordion && !active);
	}, [accordion, active]);

	useEffect(() => {
		if (active && disabled) {
			record.setActive(false);
			return;
		}
		if (active === wasActive.current) return;
		wasActive.current = active;
		if (!active) {
			onDeselectPanel?.(record.handle);
			return;
		}
		onSelectPanel?.(record.handle);
		if (controller && !controller.settings.allowsMultiple) {
			for (const other of controller.panels()) {
				if (other !== record) other.setActive(false);
			}
		}
		// Reacts to the state alone: a new callback is not a new activation.
	}, [active, disabled]);

	useImperativeHandle(ref, () => record.handle, [record]);

	/* A custom element that loses its `id` is left with the word "undefined" in it by React 19. */
	useHubLayoutEffect(() => {
		if (accordion || card) element.current?.removeAttribute('id');
	}, [accordion, card]);

	const accent = resolveHubAccent(variant) ?? undefined;
	const locked = disabled || (group?.disabled ?? false);
	const rootClass = classes(
		'hub-panels__panel',
		{
			'hub-panels__panel--active': active,
			'hub-panels__panel--accordion': accordion,
			'hub-panels__panel--toggle-start': accordion && group?.togglePosition === 'start',
			'hub-panels__panel--card': card && !alert,
			'hub-glass-surface': card && !alert,
			'hub-panels__panel--alert': alert,
			'hub-panels__panel--fill': Boolean(fill),
			'hub-panels__panel--flush': Boolean(flush)
		},
		customClass,
		className
	);
	const role = alert
		? variant === 'danger' || variant === 'warning'
			? 'alert'
			: 'status'
		: accordion || card || tabless
			? undefined
			: 'tabpanel';

	return (
		<HubHost
			{...rest}
			{...(as === 'hub-panel' ? {} : { 'hub-panel': '' })}
			{...(standalone ? { standalone: '' } : {})}
			as={as}
			ref={hubMergeRefs(element)}
			className={rootClass}
			style={
				{
					'--hub-panels-alert-accent': alert ? accent : undefined,
					'--hub-panels-card-accent': card && !alert ? accent : undefined,
					...style
				} as CSSProperties
			}
			id={accordion || card ? undefined : id}
			role={role}
			aria-labelledby={accordion || card || tabless ? undefined : `${id}-link`}
			data-variant={card ? variant : undefined}
		>
			<PanelsContext.Provider value={null}>
				{accordion && (
					<h2
						className={classes('hub-panels__accordion-header', {
							'hub-panels__accordion-header--expanded': active
						})}
						aria-level={group.headingLevel}
					>
						<button
							type="button"
							className={classes('hub-panels__accordion-btn', {
								'hub-panels__accordion-btn--collapsed': !active
							})}
							id={`${id}-link`}
							disabled={locked}
							aria-expanded={active}
							aria-controls={id}
							onClick={() => controller?.toggle(record)}
							onKeyDown={(event) => group.onHeaderKeyDown(event, record.key)}
						>
							{typeof heading === 'string' ? ` ${heading} ` : heading}
						</button>
						{(removable || headingActions) && (
							<span className="hub-panels__accordion-actions">
								{headingActions}
								{removable && (
									<button
										type="button"
										className="hub-panels__remove-btn"
										disabled={locked}
										aria-label={removeLabel}
										onClick={() => controller?.removeAndRefocus(record)}
									>
										{' × '}
									</button>
								)}
							</span>
						)}
					</h2>
				)}
				<div
					ref={collapse}
					className={classes('hub-panels__panel-collapse', {
						'hub-panels__accordion-collapse': accordion,
						'hub-panels__accordion-collapse--collapsed': accordion && !active
					})}
					role={accordion ? 'region' : undefined}
					id={accordion ? id : undefined}
					aria-labelledby={accordion ? `${id}-link` : undefined}
					aria-hidden={accordion ? !active : undefined}
				>
					<div className={classes('hub-panels__panel-region', { 'hub-panels__accordion-body': accordion })}>
						{header}
						<div className="hub-panels__panel-body">{children}</div>
						{footer}
					</div>
				</div>
			</PanelsContext.Provider>
		</HubHost>
	);
});
