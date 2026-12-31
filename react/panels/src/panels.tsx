import {
	forwardRef,
	useImperativeHandle,
	useReducer,
	useRef,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { HubHost, hubMergeRefs, resolveHubAccent, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { classes } from './classes';
import { fromPanelSelection, panelHeaderGroups } from '../../../projects/panels/src/lib/utils/panel-selection';
import { headerKeyTarget } from '../../../projects/panels/src/lib/utils/roving-index';
import {
	headerStackHeight,
	ownHeaders,
	revealStripTab,
	scrollStrip,
	stripScrollEdges
} from '../../../projects/panels/src/lib/utils/strip-scroll';
import { useHubPanelsConfig } from './config';
import { PanelsContext } from './context';
import { PanelsController, type PanelRecord } from './controller';
import { showPanelIn } from './dom';
import { watchAddress } from './location';
import type { HubPanelHandle } from './panel';
import type { HubPanelsHeadingLevel, HubPanelsTogglePosition, HubPanelVariant, PanelChangeEvent, PanelsType } from './types';

/** Props of {@link HubPanels}. */
export interface HubPanelsProps extends Omit<HTMLAttributes<HTMLElement>, 'defaultValue'> {
	/** The panels: `HubPanel` elements. */
	children?: ReactNode;
	/** View of the panels. @default 'tabs' */
	type?: PanelsType;
	/** Stacks the tabs beside the content. @default false */
	vertical?: boolean;
	/** Stretches the headers to share the width. @default false */
	justified?: boolean;
	/** Whether arrows, Home, End and Delete work on the headers. @default true */
	isKeysAllowed?: boolean;
	/** Adds scroll buttons when the headers overflow. @default false */
	scrollable?: boolean;
	/** Lets several panels be open at once. @default false */
	multiple?: boolean;
	/** Accordion: removes the outer borders and radius. @default false */
	flush?: boolean;
	/** Accordion: side of the chevron. @default 'end' */
	togglePosition?: HubPanelsTogglePosition;
	/** Accordion: heading level announced for every row. */
	headingLevel?: HubPanelsHeadingLevel;
	/** Accent of the strip and the headers: a semantic name, a registered accent or any CSS colour. */
	variant?: HubPanelVariant | (string & {});
	/** Dot path applied to the value of each panel to get the form value. */
	bindValue?: string;
	/** Equality between form values and panel values. `===` by default. */
	compareWith?: (a: unknown, b: unknown) => boolean;
	/** Content shown instead of the panels while the active one is routed: the outlet of your router. */
	outlet?: ReactNode;
	/** Called when the user opens a panel. */
	onPanelChange?: (event: PanelChangeEvent) => void;
	/** Value of the active panel, or an array of them with `multiple`. */
	value?: unknown;
	/** Initial value while nobody controls `value`. */
	defaultValue?: unknown;
	/** Called with the new value when the user changes the selection. */
	onValueChange?: (value: unknown) => void;
	/** Name of the hidden inputs that carry the value in a `<form>`. */
	name?: string;
	/** Disables every header. @default false */
	disabled?: boolean;
}

/** What the `ref` of a {@link HubPanels} gives. */
export interface HubPanelsHandle {
	readonly element: HTMLElement;
	/** @deprecated Does nothing: panels join their container by themselves. */
	registerPanel: (panel: HubPanelHandle) => void;
	removePanel: (panel: HubPanelHandle, options?: { reselect?: boolean; emit?: boolean; track?: boolean }) => void;
	removePanelAndRefocus: (panel: HubPanelHandle) => void;
	selectPanel: (panel: HubPanelHandle) => void;
	togglePanel: (panel: HubPanelHandle) => void;
	setActivePanel: () => void;
}

const strictEquality = (a: unknown, b: unknown) => a === b;

/** A container of panels shown as tabs, pills, an accordion or cards. */
export const HubPanels = forwardRef<HubPanelsHandle, HubPanelsProps>(function HubPanels(props, ref) {
	const config = useHubPanelsConfig();
	const {
		children,
		type = config.type,
		vertical = false,
		justified = false,
		isKeysAllowed = config.isKeysAllowed,
		scrollable = false,
		multiple = false,
		flush = false,
		togglePosition = config.togglePosition,
		headingLevel = config.headingLevel,
		variant,
		bindValue,
		compareWith = strictEquality,
		outlet,
		onPanelChange,
		value,
		defaultValue,
		onValueChange,
		name,
		disabled = false,
		className,
		style,
		...rest
	} = props;
	const accordion = type === 'accordion';
	const card = type === 'card';
	const allowsMultiple = multiple || card;

	const [, changed] = useReducer((count: number) => count + 1, 0);
	const [controller] = useState(() => new PanelsController(changed));
	const panels = controller.panels();
	const active = controller.activePanel();
	const single = !accordion && !card && !multiple && panels.length === 1 && !panels[0].props.removable;
	const strip = !accordion && !card && !single;
	const routed = !accordion && !allowsMultiple && Boolean(active?.props.routerLink);

	const host = useRef<HTMLElement | null>(null);
	const scroller = useRef<HTMLDivElement | null>(null);
	const previous = useRef<HTMLButtonElement | null>(null);
	const next = useRef<HTMLButtonElement | null>(null);
	const [edges, setEdges] = useState({ atStart: true, atEnd: true });
	const revealed = useRef<number | null>(null);
	const reveal = useRef<number | null>(null);

	const updateScrollButtons = useHubEvent(() => {
		if (!scrollable || accordion || !scroller.current) return;
		const found = stripScrollEdges(scroller.current);
		// Compared here: an update asked for on every render, even an idle one, can draw again forever.
		if (found.atStart !== edges.atStart || found.atEnd !== edges.atEnd) setEdges(found);
	});

	const revealTab = (index: number) => {
		if (revealStripTab(scroller.current, index)) revealed.current = index;
	};

	const headerAt = (index: number) => {
		const selector = accordion ? '.hub-panels__accordion-btn' : '.hub-panels__nav-link';
		return host.current ? ownHeaders(host.current, selector)[index] : undefined;
	};

	controller.settings = {
		accordion,
		multiple,
		allowsMultiple,
		disabled,
		controlled: value !== undefined,
		bindValue,
		compareWith,
		onPanelChange,
		onValueChange,
		headerAt
	};

	const sizeBlocks = () => {
		for (const block of host.current?.querySelectorAll<HTMLElement>('.hub-panels__multiple-block') ?? []) {
			block.style.removeProperty('--hub-panels-multiple-vertical-panel-min-width');
			const height = vertical && allowsMultiple && !accordion ? headerStackHeight(block) : null;
			if (height !== null) block.style.setProperty('--hub-panels-multiple-vertical-panel-min-width', `${height}px`);
		}
	};

	useHubLayoutEffect(() => {
		controller.mounted = true;
		if (value !== undefined) controller.write(value);
		else if (defaultValue !== undefined) controller.write(defaultValue);
		controller.activateFromAddress();
		controller.ensureActive();
		updateScrollButtons();
		return () => {
			controller.mounted = false;
		};
	}, [controller]);

	useHubLayoutEffect(() => {
		if (value !== undefined) controller.write(value);
	});

	const inBlocks = strip && multiple;
	const showedSeveral = useRef(allowsMultiple);
	useHubLayoutEffect(() => {
		if (showedSeveral.current && !allowsMultiple) controller.keepOne();
		showedSeveral.current = allowsMultiple;
	}, [controller, allowsMultiple]);

	/* Puts every panel element where the current view shows it. */
	useHubLayoutEffect(() => {
		for (const record of controller.removed()) showPanelIn(record.element, null);
		const hosts = new Map(
			Array.from(host.current?.querySelectorAll<HTMLElement>('.hub-panels__multiple-pane-host') ?? []).map(
				(box) => [box.dataset['panelId'], box] as const
			)
		);
		for (const record of controller.panels()) {
			/* A panel whose block closed goes to the end; every other view shows it where it was written. */
			showPanelIn(record.element, routed ? null : inBlocks ? (hosts.get(record.id) ?? 'last') : 'home');
		}
		sizeBlocks();
	});

	useHubLayoutEffect(() => {
		if (reveal.current !== null) {
			revealTab(reveal.current);
			reveal.current = null;
		}
	});

	const activeIndex = active ? panels.indexOf(active) : -1;
	useHubLayoutEffect(() => {
		if (activeIndex >= 0 && !accordion) revealTab(activeIndex);
	}, [active, activeIndex, panels.length]);

	/* `scrollable`, the view or the headers can change on a strip that is already painted. */
	useHubLayoutEffect(() => {
		updateScrollButtons();
	});

	/* A removal the user asked for: the header of its neighbour is only in place now. */
	useHubLayoutEffect(() => {
		const target = controller.focusNext;
		if (!target) return;
		controller.focusNext = undefined;
		const index = controller.panels().indexOf(target);
		if (!accordion) revealTab(index);
		headerAt(index)?.focus({ preventScroll: true });
	});

	useHubLayoutEffect(() => {
		const resize = () => {
			updateScrollButtons();
			sizeBlocks();
		};
		window.addEventListener('resize', resize);
		const stop = watchAddress(() => controller.activateFromAddress());
		return () => {
			window.removeEventListener('resize', resize);
			stop();
		};
	}, [controller, vertical, allowsMultiple, accordion]);

	useImperativeHandle(ref, () => {
		const withRecord = (panel: HubPanelHandle, act: (record: PanelRecord) => void) => {
			const record = controller.find(panel);
			if (record) act(record);
		};
		return {
			get element() {
				return host.current!;
			},
			registerPanel: () => undefined,
			removePanel: (panel, options) => withRecord(panel, (record) => controller.remove(record, options)),
			removePanelAndRefocus: (panel) => withRecord(panel, (record) => controller.removeAndRefocus(record)),
			selectPanel: (panel) => withRecord(panel, (record) => controller.select(record)),
			togglePanel: (panel) => withRecord(panel, (record) => controller.toggle(record)),
			setActivePanel: () => controller.activateFromAddress()
		};
	}, [controller]);

	/* Keys on a header: Delete removes, the arrows that follow the layout move the focus. */
	const onHeaderKey = (event: KeyboardEvent, key: number, along: { horizontal: boolean; vertical: boolean }) => {
		if (!isKeysAllowed) return;
		const index = panels.findIndex((record) => record.key === key);
		if (event.key === 'Delete') {
			if (panels[index]?.props.removable) controller.removeAndRefocus(panels[index]);
			return;
		}
		const target = headerKeyTarget(event.key, index, panels.length, (at) => !panels[at].props.disabled, along);
		if (target !== null) {
			event.preventDefault();
			headerAt(target)?.focus();
		}
	};

	const onScroll = () => {
		const seen = revealed.current;
		const atStart = edges.atStart;
		revealed.current = null;
		updateScrollButtons();
		// The backward button that just appeared takes width from the frame the tab was fitted to.
		if (seen !== null && scroller.current && atStart !== stripScrollEdges(scroller.current).atStart) reveal.current = seen;
	};

	const tab = (record: PanelRecord, index: number) => {
		const own = record.props;
		const off = Boolean(own.disabled) || disabled;
		return (
			<li
				key={record.key}
				className={classes('hub-panels__nav-item', own.customClass, {
					'hub-panels__nav-item--active': record.active,
					'hub-panels__nav-item--disabled': Boolean(own.disabled)
				})}
				role="presentation"
			>
				<button
					type="button"
					className={classes('hub-panels__nav-link', {
						'hub-panels__nav-link--active': record.active,
						'hub-panels__nav-link--disabled': Boolean(own.disabled)
					})}
					role="tab"
					id={`${record.id}-link`}
					disabled={off}
					aria-controls={record.id}
					aria-selected={record.active}
					tabIndex={record.active || (!active && index === 0) ? undefined : -1}
					onClick={() => controller.select(record)}
					onKeyDown={(event) => onHeaderKey(event, record.key, { horizontal: true, vertical })}
				>
					{typeof own.heading === 'string' ? ` ${own.heading} ` : own.heading}
				</button>
				{own.removable && (
					<button
						type="button"
						className="hub-panels__remove-btn"
						disabled={off}
						aria-label={own.removeLabel ?? 'Remove panel'}
						onClick={() => controller.removeAndRefocus(record)}
					>
						{' × '}
					</button>
				)}
			</li>
		);
	};

	const tablist = (items: PanelRecord[]) => (
		<ul
			className={classes('hub-panels__nav', {
				'hub-panels__nav--tabs': type === 'tabs',
				'hub-panels__nav--pills': type === 'pills',
				'hub-panels__nav--vertical': vertical,
				'hub-panels__nav--justified': justified
			})}
			role="tablist"
			aria-label={config.ariaLabel}
			aria-orientation={vertical ? 'vertical' : undefined}
		>
			{items.map((record) => tab(record, panels.indexOf(record)))}
		</ul>
	);

	const spacer = !justified && type !== 'pills' && <div className="hub-panels__spacer" />;
	const contentClass = { 'hub-panels__content--pills': type === 'pills' };
	const selected = fromPanelSelection(controller.values(), true, compareWith) as unknown[];

	return (
		<HubHost
			{...rest}
			as="hub-panels"
			ref={hubMergeRefs(host)}
			className={classes(
				'hub-panels',
				{
					'hub-panels--tabs': type === 'tabs',
					'hub-panels--pills': type === 'pills',
					'hub-panels--card': card,
					'hub-panels--single-tab': single,
					'hub-panels--vertical': vertical && !accordion && !card,
					'hub-panels--accordion': accordion,
					'hub-panels--toggle-start': accordion && togglePosition === 'start',
					'hub-panels--flush': accordion && flush,
					'hub-panels--multiple': multiple
				},
				className
			)}
			style={{ '--hub-panels-accent': resolveHubAccent(variant) ?? undefined, ...style } as CSSProperties}
			data-variant={variant}
		>
			<PanelsContext.Provider value={null}>
				{strip &&
					(multiple ? (
						<div className="hub-panels__multiple-layout">
							{panelHeaderGroups(panels, (record) => record.active).map((group) => (
								<div
									key={(group.activePanel ?? group.headers[0]).key}
									className={classes('hub-panels hub-panels__multiple-block', {
										'hub-panels--tabs': type === 'tabs',
										'hub-panels--pills': type === 'pills',
										'hub-panels--vertical': vertical
									})}
								>
									<div className="hub-panels__header">
										{tablist(group.headers)}
										{!vertical && spacer}
									</div>
									{group.activePanel && (
										<div className={classes('hub-panels__content', contentClass)}>
											<div
												className="hub-panels__multiple-pane-host"
												data-panel-id={group.activePanel.id}
											/>
										</div>
									)}
								</div>
							))}
						</div>
					) : (
						<div className="hub-panels__header">
							{scrollable && !edges.atStart && (
								<button
									ref={previous}
									type="button"
									className="hub-panels__scroll-btn hub-panels__scroll-btn--backward"
									aria-label={config.scrollBackwardAriaLabel}
									onClick={() =>
										scroller.current &&
										scrollStrip(
											scroller.current,
											[previous.current ?? undefined, next.current ?? undefined],
											-1
										)
									}
								/>
							)}
							<div ref={scroller} className="hub-panels__nav-scroller" onScroll={onScroll}>
								{tablist(panels)}
								{spacer}
							</div>
							{scrollable && !edges.atEnd && (
								<button
									ref={next}
									type="button"
									className="hub-panels__scroll-btn hub-panels__scroll-btn--forward"
									aria-label={config.scrollForwardAriaLabel}
									onClick={() =>
										scroller.current &&
										scrollStrip(
											scroller.current,
											[previous.current ?? undefined, next.current ?? undefined],
											1
										)
									}
								/>
							)}
						</div>
					))}
			</PanelsContext.Provider>
			<div
				className={classes('hub-panels__content', contentClass, {
					'hub-panels__content--accordion': accordion,
					'hub-panels__content--multiple-parking': !accordion && multiple
				})}
			>
				<PanelsContext.Provider
					value={{
						controller,
						type,
						togglePosition,
						headingLevel,
						disabled,
						tabless: single,
						onHeaderKeyDown: (event, key) => onHeaderKey(event, key, { horizontal: false, vertical: true })
					}}
				>
					{children}
				</PanelsContext.Provider>
				{routed && outlet}
			</div>
			{name &&
				selected.map((own, index) => (
					<input key={index} type="hidden" name={name} value={String(own)} disabled={disabled} />
				))}
		</HubHost>
	);
});
