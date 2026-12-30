import {
	forwardRef,
	useCallback,
	useImperativeHandle,
	useMemo,
	useRef,
	useState,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import { flushSync } from 'react-dom';
import {
	HubHost,
	hubClassNames,
	hubMergeProps,
	hubTooltipTextOf,
	useHubEvent,
	useHubLayoutEffect,
	useHubTooltip
} from 'react-hub-ui-utils';
import {
	ButtonBarFlip,
	barButtonIcon,
	barButtonLabel,
	canAnimateFold
} from '../../../projects/buttons/src/lib/components/button-bar/button-bar-dom';
import { HubButton } from './button';
import { ButtonBarContext, type HubButtonBarEntry } from './button-bar-context';
import { useHubDropdown } from './dropdown';
import { HubDropdownItem, HubDropdownPanel } from './dropdown-panel';
import { MoreIcon } from './icons';

export interface HubButtonBarProps extends HTMLAttributes<HTMLElement> {
	/** The buttons, as direct {@link HubButton} children. Conditions and lists are fine. */
	children?: ReactNode;
	/**
	 * Options of the main button, as {@link HubDropdownItem} elements. Wide, they open from a
	 * caret joined to it; narrow, they head the `⋮` menu.
	 */
	options?: ReactNode;
	/** Entries that always live in the `⋮` menu, after the buttons that did not fit. */
	menu?: ReactNode;
	/** Width in pixels the content beside the bar keeps before the buttons may take the row. @default 240 */
	minContentWidth?: number;
	/** Accessible name and tooltip of the `⋮` trigger and of the split caret. @default 'More actions' */
	moreLabel?: string;
}

interface MenuEntry {
	id: string;
	label: string;
	icon: string | undefined;
}

const inDocumentOrder = (a: HubButtonBarEntry, b: HubButtonBarEntry) =>
	a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * The button group of a page header. The buttons keep their variant, colour, handlers and links.
 * The first `solid` one is the main one and never folds; when the parent row cannot hold the whole
 * group plus `minContentWidth`, every other button folds into the `⋮` menu.
 *
 * A folded button stays in place, hidden, and its menu entry clicks it, so a handler or a link
 * works the same way, and a disabled or loading button is inert from the menu too.
 */
export const HubButtonBar = forwardRef<HTMLElement, HubButtonBarProps>(function HubButtonBar(
	{ children, options, menu, minContentWidth = 240, moreLabel = 'More actions', className, ...rest },
	ref
) {
	const host = useRef<HTMLElement>(null);
	const group = useRef<HTMLDivElement>(null);
	useImperativeHandle(ref, () => host.current!, []);

	const [registered, setRegistered] = useState<ReadonlyMap<string, HubButtonBarEntry>>(new Map());
	const [narrow, setNarrowState] = useState(false);
	const [measureRequest, setMeasureRequest] = useState(0);
	const narrowRef = useRef(narrow);
	const fullWidth = useRef(0);
	const [flip] = useState(() => new ButtonBarFlip(() => host.current!));

	const register = useCallback((entry: HubButtonBarEntry) => {
		setRegistered((all) => new Map(all).set(entry.id, entry));
		return () =>
			setRegistered((all) => {
				const next = new Map(all);
				next.delete(entry.id);
				return next;
			});
	}, []);

	/* Only the buttons of the group itself: one wrapped in other elements is left alone. */
	const buttons = [...registered.values()]
		.filter((entry) => entry.element.parentElement === group.current)
		.sort(inDocumentOrder);
	const main = buttons.find((entry) => entry.variant === 'solid') ?? null;
	const folded = narrow ? buttons.filter((entry) => entry !== main) : [];
	const split = !narrow && !!main && !!options;
	const optionsInMenu = !!options && !split;
	const hasMenu = optionsInMenu || folded.length > 0 || !!menu;

	const context = {
		register,
		slot: (id: string) => {
			const index = buttons.findIndex((entry) => entry.id === id);
			if (index < 0) return undefined;
			const entry = buttons[index];
			return { folded: folded.includes(entry), splitMain: entry === main && split, order: index * 2 };
		}
	};

	const setNarrow = (value: boolean) => {
		narrowRef.current = value;
		setNarrowState(value);
	};
	const measure = (fromResize: boolean) => {
		const bar = host.current!;
		const parent = bar.parentElement ?? bar;
		if (!narrowRef.current && group.current) fullWidth.current = group.current.offsetWidth;
		if (!fullWidth.current) return;
		const value = parent.clientWidth < fullWidth.current + minContentWidth;
		if (value === narrowRef.current) return;
		/* A fresh render has no earlier layout to animate from. */
		if (!fromResize) return setNarrow(value);
		/* The new positions are read right after, so the change cannot wait. */
		const apply = () => flushSync(() => setNarrow(value));
		if (canAnimateFold()) flip.play(value, apply);
		else apply();
	};
	const onResize = useHubEvent(() => measure(true));

	/* A change that alters the width of the group makes the measure old: draw it whole and measure again. */
	const signature = buttons.map((entry) => `${entry.id}:${entry.variant}:${entry.size}:${entry.loading}`).join();
	useHubLayoutEffect(() => {
		fullWidth.current = 0;
		setNarrow(false);
		setMeasureRequest((request) => request + 1);
	}, [signature, !!options, !!menu]);
	useHubLayoutEffect(() => {
		if (measureRequest) measure(false);
	}, [measureRequest]);

	useHubLayoutEffect(() => {
		const bar = host.current!;
		const observer = new ResizeObserver(() => onResize());
		observer.observe(bar.parentElement ?? bar);
		observer.observe(bar);
		return () => {
			observer.disconnect();
			flip.cancel();
		};
	}, [flip, onResize]);

	const optionsDropdown = useHubDropdown(
		<ButtonBarContext.Provider value={null}>
			<HubDropdownPanel>{options}</HubDropdownPanel>
		</ButtonBarContext.Provider>,
		{ placement: 'bottom-end', disabled: main?.disabled }
	);

	const [entries, setEntries] = useState<ReadonlyArray<MenuEntry>>([]);
	const menuDropdown = useHubDropdown(
		<ButtonBarContext.Provider value={null}>
			<HubDropdownPanel>
				{optionsInMenu && options}
				{folded.map((entry) => {
					const shown = entries.find((one) => one.id === entry.id);
					return (
						<HubDropdownItem
							key={entry.id}
							color={entry.color === 'danger' ? 'danger' : 'default'}
							icon={shown?.icon}
							disabled={entry.disabled || entry.loading || entry.holdToConfirm}
							onItemClick={() => entry.element.click()}
						>
							{shown?.label}
						</HubDropdownItem>
					);
				})}
				{menu}
			</HubDropdownPanel>
		</ButtonBarContext.Provider>,
		{ placement: 'bottom-end' }
	);
	/* Read from the page once the menu is open, so the entries say what the buttons say now. */
	useHubLayoutEffect(() => {
		if (!menuDropdown.isOpen) return;
		const next = folded.map((entry) => ({
			id: entry.id,
			label: barButtonLabel(entry.element, () => hubTooltipTextOf(entry.element)),
			icon: barButtonIcon(entry.element)
		}));
		if (JSON.stringify(next) !== JSON.stringify(entries)) setEntries(next);
	});

	const moreTooltip = useHubTooltip(moreLabel);
	const moreProps = useMemo(() => hubMergeProps(menuDropdown.props, moreTooltip), [menuDropdown.props, moreTooltip]);

	return (
		<HubHost as="hub-button-bar" {...rest} ref={host} className={hubClassNames('hub-button-bar', className)}>
			<div ref={group} className="hub-button-bar__group">
				<ButtonBarContext.Provider value={context}>{children}</ButtonBarContext.Provider>
				<ButtonBarContext.Provider value={null}>
					{split && (
						<HubButton
							as="button"
							variant="solid"
							color={main!.color}
							size={main!.size}
							type="button"
							className="hub-button-bar__caret hub-button-bar__icon-button"
							style={{ order: buttons.indexOf(main!) * 2 + 1 }}
							disabled={main!.disabled}
							aria-label={moreLabel}
							{...optionsDropdown.props}
						>
							<svg className="hub-button-bar__icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
								<path d="M3.2 5.5 8 10.3l4.8-4.8-.9-.9L8 8.5 4.1 4.6z" />
							</svg>
						</HubButton>
					)}
					{hasMenu && (
						<HubButton
							as="button"
							variant="soft"
							color="neutral"
							type="button"
							className="hub-button-bar__more hub-button-bar__icon-button"
							data-hub-button-bar-more=""
							aria-label={moreLabel}
							{...moreProps}
						>
							<MoreIcon className="hub-button-bar__icon" />
						</HubButton>
					)}
				</ButtonBarContext.Provider>
			</div>
			{optionsDropdown.panel}
			{menuDropdown.panel}
		</HubHost>
	);
});
