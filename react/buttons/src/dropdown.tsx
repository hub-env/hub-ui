import { useCallback, useMemo, useRef, useState, type MouseEvent, type ReactNode, type RefCallback } from 'react';
import { createPortal } from 'react-dom';
import { useHubEvent, useHubLayoutEffect, useHubOverlay, type OverlayRef } from 'react-hub-ui-utils';
import {
	DropdownInteractions,
	claimOpenDropdown,
	releaseOpenDropdown
} from '../../../projects/buttons/src/lib/directives/dropdown-interactions';
import { hubDropdownPositions } from '../../../projects/buttons/src/lib/directives/dropdown-positions';
import type { HubDropdownPlacement } from '../../../projects/buttons/src/lib/models/button.types';
import { useHubElementEvents, useHubEscape } from './dom';

/** Options of {@link useHubDropdown}. */
export interface HubDropdownOptions {
	/** Where the panel goes when it fits there; otherwise it flips. @default 'bottom-start' */
	placement?: HubDropdownPlacement;
	/** What opens the panel. @default 'click' */
	trigger?: 'click' | 'hover';
	/** Whether a click inside the panel closes it. @default true */
	closeOnSelect?: boolean;
	/** Keeps the dropdown from opening. @default false */
	disabled?: boolean;
	/** Pixels between the trigger and the panel. @default 4 */
	offsetY?: number;
	/** Extra class of the overlay that holds the panel. @default '' */
	panelClass?: string;
	/** State of the dropdown, when you follow it. Changing it does not open or remove the panel. */
	isOpen?: boolean;
	/** State the dropdown starts with. @default false */
	defaultIsOpen?: boolean;
	/** Called when the dropdown opens or closes. */
	onIsOpenChange?: (isOpen: boolean) => void;
	/** Called after the panel opens. */
	onOpened?: () => void;
	/** Called after the panel closes. */
	onClosed?: () => void;
}

/** What {@link useHubDropdown} gives. */
export interface HubDropdown<T extends HTMLElement = HTMLElement> {
	/** Props of the element that opens the panel. Join them to others with `hubMergeProps`. */
	props: {
		/** Attaches the dropdown to the element. */
		ref: RefCallback<T>;
		/** Opens and closes the panel under the `click` trigger. */
		onClick: (event: MouseEvent) => void;
	};
	/** The panel while it is open. Paint it anywhere in your component, outside the trigger. */
	panel: ReactNode;
	/** Whether the dropdown is open. */
	isOpen: boolean;
	/** Opens the panel, closing whichever dropdown was open. */
	open(): void;
	/** Closes the panel. */
	close(): void;
	/** Opens or closes. */
	toggle(): void;
}

/** Tells when the content of a panel is on the page, which is when it can be measured and listened to. */
function Painted({ children, onPainted }: { children: ReactNode; onPainted: () => void }) {
	useHubLayoutEffect(() => onPainted(), []);
	return <>{children}</>;
}

/**
 * Turns any element into the trigger of a dropdown. The panel is placed over the page from the
 * body, with no backdrop, and closes on Escape and on a click outside. Only one dropdown is open
 * at a time, however it was opened.
 *
 * ```tsx
 * const menu = useHubDropdown(<HubDropdownPanel>…</HubDropdownPanel>);
 *
 * return (
 *   <>
 *     <button type="button" {...menu.props}>Actions</button>
 *     {menu.panel}
 *   </>
 * );
 * ```
 *
 * @param content What the panel holds, or a function that paints it.
 * @param options Placement, trigger and callbacks.
 */
export function useHubDropdown<T extends HTMLElement = HTMLElement>(
	content: ReactNode | ((dropdown: { close(): void }) => ReactNode),
	options: HubDropdownOptions = {}
): HubDropdown<T> {
	const {
		placement = 'bottom-start',
		trigger = 'click',
		closeOnSelect = true,
		disabled = false,
		offsetY = 4,
		panelClass = '',
		isOpen: controlled,
		defaultIsOpen = false
	} = options;
	const overlays = useHubOverlay();
	const latest = useRef({ ...options, placement, trigger, closeOnSelect, disabled, offsetY, panelClass });
	useHubLayoutEffect(() => {
		latest.current = { ...options, placement, trigger, closeOnSelect, disabled, offsetY, panelClass };
	});

	const [isOpen, setIsOpen] = useState(controlled ?? defaultIsOpen);
	/* Several calls may arrive before the next render. */
	const openRef = useRef(isOpen);
	useHubLayoutEffect(() => {
		if (controlled === undefined) return;
		openRef.current = controlled;
		setIsOpen(controlled);
	}, [controlled]);

	const [box, setBox] = useState<{ element: HTMLElement; key: number } | null>(null);
	const overlay = useRef<OverlayRef | null>(null);
	const openings = useRef(0);
	const element = useRef<T | null>(null);
	const self = useRef<{ close(): void }>({ close: () => undefined });
	const [interactions] = useState(() => new DropdownInteractions(() => self.current.close()));

	const set = (value: boolean) => {
		openRef.current = value;
		setIsOpen(value);
		latest.current.onIsOpenChange?.(value);
	};

	const open = useHubEvent(() => {
		const now = latest.current;
		if (now.disabled || openRef.current || !element.current) return;

		claimOpenDropdown(self.current);

		const position = overlays
			.position()
			.flexibleConnectedTo(element.current)
			.withPositions(hubDropdownPositions(now.placement, now.offsetY));
		const panelClasses = ['hub-dropdown-overlay', ...(now.panelClass ? [now.panelClass] : [])];
		overlay.current = overlays.create({ positionStrategy: position, panelClass: panelClasses });
		const container = overlay.current.attach();
		setBox({ element: container, key: ++openings.current });

		interactions.closeOnOutsideClick(document, element.current, container, () => !!overlay.current?.hasAttached());

		set(true);
		latest.current.onOpened?.();
	});

	const dispose = () => {
		overlay.current?.dispose();
		overlay.current = null;
	};

	const close = useHubEvent(() => {
		/* Before the guard: a pending countdown would otherwise fire into the next opening. */
		interactions.stop();
		if (!openRef.current) return;

		releaseOpenDropdown(self.current);
		dispose();
		setBox(null);
		set(false);
		latest.current.onClosed?.();
	});
	self.current.close = close as () => void;

	const toggle = useHubEvent(() => (openRef.current ? close() : open()));

	useHubEscape(
		() => openRef.current,
		() => close()
	);

	/* Silent: a component that is gone has nobody to tell. One that Suspense has hidden comes back closed, and tells. */
	const lost = useRef(false);
	useHubLayoutEffect(() => {
		if (lost.current) {
			lost.current = false;
			setBox(null);
			set(false);
			latest.current.onClosed?.();
		}
		return () => {
			releaseOpenDropdown(self.current);
			interactions.stop();
			if (overlay.current) {
				openRef.current = false;
				lost.current = true;
			}
			dispose();
		};
	}, [interactions]);

	const hover = useHubElementEvents<T>({
		mouseenter: () => {
			if (latest.current.trigger !== 'hover') return;
			interactions.cancelScheduledClose();
			open();
		},
		mouseleave: () => {
			if (latest.current.trigger === 'hover') interactions.scheduleClose();
		}
	});
	const ref = useCallback(
		(node: T | null) => {
			element.current = node;
			hover(node);
		},
		[hover]
	);
	const onClick = useCallback((event: MouseEvent) => {
		/* A panel painted inside the trigger would send its clicks here through React. */
		if (!event.currentTarget.contains(event.target as Node)) return;
		if (latest.current.trigger === 'click') toggle();
	}, []);
	const props = useMemo(() => ({ ref, onClick }), [ref, onClick]);

	const panel =
		box &&
		createPortal(
			<Painted
				onPainted={() => {
					overlay.current?.updatePosition();
					/*
					 * The pointer is followed on the content itself. The click is heard on the container, after
					 * React has run the handlers inside: closing before them could take the panel away first.
					 */
					const root = (box.element.firstElementChild as HTMLElement | null) ?? box.element;
					if (latest.current.trigger === 'hover') interactions.followPointer(root);
					if (latest.current.closeOnSelect) interactions.closeOnSelect(box.element);
				}}
			>
				{typeof content === 'function' ? content({ close: close as () => void }) : content}
			</Painted>,
			box.element,
			String(box.key)
		);

	return {
		props,
		panel,
		isOpen,
		open: open as () => void,
		close: close as () => void,
		toggle: toggle as () => void
	};
}
