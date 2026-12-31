import {
	Children,
	createContext,
	forwardRef,
	isValidElement,
	useContext,
	useImperativeHandle,
	useRef,
	useState,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { HubHost, hubMergeRefs, useHubControlled, useHubEvent, useHubHandle, useHubLayoutEffect } from 'react-hub-ui-utils';
import { classes } from './classes';
import {
	focusSidePanel,
	observeInlineSize,
	restoreSidePanelFocus,
	sidePanelMode,
	sidePanelReturnTarget
} from '../../../projects/panels/src/lib/components/side-panel/side-panel-core';
import { showPanelIn } from './dom';
import type { HubSidePanelMode, HubSidePanelPosition, HubSidePanelRole } from './types';

/* The measured width of the container, or `null` before it is known. */
const InlineSizeContext = createContext<number | null>(null);

/** Props of {@link HubSidePanel}. */
export interface HubSidePanelProps extends Omit<HTMLAttributes<HTMLElement>, 'role'> {
	/** Docked beside the content, or floating over its edge. @default 'side' */
	mode?: HubSidePanelMode;
	/** Inline edge of the container. Logical, so `'end'` is the left edge in RTL. @default 'end' */
	position?: HubSidePanelPosition;
	/** Whether the panel is open. */
	open?: boolean;
	/** Initial state while nobody controls `open`. @default false */
	defaultOpen?: boolean;
	/** Called when the panel opens or closes. */
	onOpenChange?: (open: boolean) => void;
	/** Called with the mode on screen, on mount and whenever it changes. */
	onEffectiveModeChange?: (mode: HubSidePanelMode) => void;
	/** Whether Escape pressed inside the panel closes it. @default true */
	closeOnEscape?: boolean;
	/** Width of the container below which a `side` panel floats. `0` keeps it docked. @default 768 */
	breakpoint?: number;
	/** Whether opening moves focus into the panel. @default false */
	autoFocus?: boolean;
	/** Landmark role. @default 'complementary' */
	role?: HubSidePanelRole;
	/** Accessible name of the landmark. */
	ariaLabel?: string;
	/** Id of the element that names the landmark. */
	ariaLabelledBy?: string;
	/** Content of the header band. */
	header?: ReactNode;
	/** Content of the footer band. */
	footer?: ReactNode;
	/** Content of the panel. It stays mounted while the panel is closed. */
	children?: ReactNode;
}

/** What the `ref` of a {@link HubSidePanel} gives. */
export interface HubSidePanelHandle {
	readonly element: HTMLElement;
	/** The mode on screen: a `side` panel floats in a narrow container. */
	readonly effectiveMode: HubSidePanelMode;
	/** Opens with `true`, closes with `false`, and flips without an argument. */
	toggle: (force?: boolean) => void;
	close: () => void;
}

/** A panel docked to one side of a {@link HubSidePanelContainer} that leaves the page usable. */
export const HubSidePanel = forwardRef<HubSidePanelHandle, HubSidePanelProps>(function HubSidePanel(
	{
		mode = 'side',
		position = 'end',
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		onEffectiveModeChange,
		closeOnEscape = true,
		breakpoint = 768,
		autoFocus = false,
		role = 'complementary',
		ariaLabel,
		ariaLabelledBy,
		header,
		footer,
		children,
		className,
		onKeyDown,
		...rest
	},
	ref
) {
	const [open, setOpen] = useHubControlled(openProp, defaultOpen, onOpenChange);
	const effectiveMode = sidePanelMode(mode, useContext(InlineSizeContext), breakpoint);
	const host = useRef<HTMLElement | null>(null);
	const returnTo = useRef<HTMLElement | null>(null);
	const before = useRef(open);

	/* A `ref` says the mode when asked; this is what lets a component paint it. */
	const announceMode = useHubEvent((now: HubSidePanelMode) => onEffectiveModeChange?.(now));
	useHubLayoutEffect(() => {
		announceMode(effectiveMode);
	}, [effectiveMode]);

	/*
	 * A panel inside a component of yours is rendered with the page content, and has to sit beside
	 * it in the row. Those written directly in the container are already there.
	 */
	useHubLayoutEffect(() => {
		const element = host.current!;
		const box = element.parentElement;
		if (!box?.classList.contains('hub-side-panel-container__content')) return;
		showPanelIn(element, box.parentElement!, position === 'start' ? box : null);
		// Only where it starts: a later `position` is placed by CSS, which keeps the panel still.
	}, []);

	useHubLayoutEffect(() => {
		const element = host.current!;
		if (before.current !== open) {
			before.current = open;
			if (open) returnTo.current = sidePanelReturnTarget(element);
			else restoreSidePanelFocus(element, returnTo.current);
		}
		// After the focus moves: the browser blurs what is inside an inert element.
		element.toggleAttribute('inert', !open);
	}, [open]);

	/* Opening takes the focus only when asked to, once the panel is no longer inert. */
	const wasOpen = useRef(open);
	useHubLayoutEffect(() => {
		if (wasOpen.current === open) return;
		wasOpen.current = open;
		if (open && autoFocus) focusSidePanel(host.current!, '[autofocus], [data-autofocus]');
	}, [open]);

	/* One handle for the life of the panel, which reads the state of the moment. */
	const latest = useRef({ open, effectiveMode, setOpen });
	useHubLayoutEffect(() => {
		latest.current = { open, effectiveMode, setOpen };
	});
	useImperativeHandle(
		ref,
		() => ({
			get element() {
				return host.current!;
			},
			get effectiveMode() {
				return latest.current.effectiveMode;
			},
			toggle: (force) => latest.current.setOpen(force ?? !latest.current.open),
			close: () => latest.current.setOpen(false)
		}),
		[]
	);

	const escape = (event: KeyboardEvent<HTMLElement>) => {
		onKeyDown?.(event);
		const { key, altKey, ctrlKey, metaKey, shiftKey, nativeEvent, currentTarget } = event;
		if (key !== 'Escape' || altKey || ctrlKey || metaKey || shiftKey) return;
		/* A layer rendered in a portal bubbles its keys here though it is not inside the panel. */
		if (!open || !closeOnEscape || nativeEvent.defaultPrevented || !currentTarget.contains(event.target as Node)) return;
		event.preventDefault();
		setOpen(false);
	};

	return (
		<HubHost
			tabIndex={-1}
			{...rest}
			as="hub-side-panel"
			ref={hubMergeRefs(host)}
			className={classes(
				'hub-side-panel',
				{
					'hub-side-panel--open': open,
					'hub-side-panel--side': effectiveMode === 'side',
					'hub-side-panel--over': effectiveMode === 'over',
					'hub-glass-surface': effectiveMode === 'over',
					'hub-side-panel--start': position === 'start',
					'hub-side-panel--end': position === 'end'
				},
				className
			)}
			role={role}
			aria-label={ariaLabel || undefined}
			aria-labelledby={ariaLabelledBy || undefined}
			onKeyDown={escape}
		>
			<div className="hub-side-panel__header">{header}</div>
			<div className="hub-side-panel__body">{children}</div>
			<div className="hub-side-panel__footer">{footer}</div>
		</HubHost>
	);
});

/** Props of {@link HubSidePanelContainer}. */
export interface HubSidePanelContainerProps extends HTMLAttributes<HTMLElement> {
	/** The page content and one or more `HubSidePanel` elements, written as direct children. */
	children?: ReactNode;
}

/** What the `ref` of a {@link HubSidePanelContainer} gives. */
export interface HubSidePanelContainerHandle {
	readonly element: HTMLElement;
	/** Measured width in pixels, or `null` before the first measurement. */
	readonly inlineSize: number | null;
}

/** Lays the page content and the side panels out in a row, and measures the width they share. */
export const HubSidePanelContainer = forwardRef<HubSidePanelContainerHandle, HubSidePanelContainerProps>(
	function HubSidePanelContainer({ children, className, ...rest }, ref) {
		const [inlineSize, setInlineSize] = useState<number | null>(null);
		const host = useRef<HTMLElement | null>(null);
		/* A panel declared at the start stays before the content; a later change only moves it by CSS. */
		const [first] = useState(() => new Map<unknown, boolean>());

		useHubLayoutEffect(() => observeInlineSize(host.current!, setInlineSize), []);
		useHubHandle(ref, {
			get element() {
				return host.current!;
			},
			inlineSize
		});

		const leading: ReactNode[] = [];
		const content: ReactNode[] = [];
		const trailing: ReactNode[] = [];
		for (const child of Children.toArray(children)) {
			if (!isValidElement<HubSidePanelProps>(child) || child.type !== HubSidePanel) {
				content.push(child);
				continue;
			}
			if (!first.has(child.key)) first.set(child.key, child.props.position === 'start');
			(first.get(child.key) ? leading : trailing).push(child);
		}

		return (
			<HubHost
				{...rest}
				as="hub-side-panel-container"
				ref={hubMergeRefs(host)}
				className={classes('hub-side-panel-container', className)}
			>
				<InlineSizeContext.Provider value={inlineSize}>
					{leading}
					<div key="hub-content" className="hub-side-panel-container__content">
						{content}
					</div>
					{trailing}
				</InlineSizeContext.Provider>
			</HubHost>
		);
	}
);
