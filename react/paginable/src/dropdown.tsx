import { forwardRef, useContext, useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { HubHost, hubClassNames, useHubEvent, useHubHandle, useHubOverlay, type OverlayRef } from 'react-hub-ui-utils';
import { generateUniqueId } from '../../../projects/utils/src/lib/util-core';
import { HUB_TABLE_LOCK } from './table-lock';

/** What a dropdown says about itself when it opens or closes. */
export interface DropdownEvent {
	id: string;
}

/** Props of {@link HubDropdown}. */
export interface HubDropdownProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onToggle' | 'content'> {
	/** Identifier of the element. By default, a random one. */
	id?: string;
	/** Accessible name of the button, when what it shows is not enough. @default null */
	toggleLabel?: string | null;
	/** What the button that opens the menu shows. */
	button?: ReactNode;
	/** Items of the menu, as `li` elements. */
	content?: ReactNode;
	/** Called when the menu opens. */
	onOpen?: (event: DropdownEvent) => void;
	/** Called when the menu closes. */
	onClose?: (event: DropdownEvent) => void;
}

/** What the `ref` of a dropdown gives. */
export interface HubDropdownHandle {
	element: HTMLElement | null;
	toggle(): void;
	openDropdown(): void;
	closeDropdown(): void;
}

/* Below and aligned to the start, then above, then the same two aligned to the end. */
const POSITIONS = (['start', 'end'] as const).flatMap((side) => [
	{ originX: side, originY: 'bottom' as const, overlayX: side, overlayY: 'top' as const, offsetY: 4 },
	{ originX: side, originY: 'top' as const, overlayX: side, overlayY: 'bottom' as const, offsetY: -4 }
]);

/** A button that opens a menu on top of the page. A click outside or a scroll closes it. */
export const HubDropdown = forwardRef(function HubDropdown(
	{ id, toggleLabel = null, button, content, onOpen, onClose, className, ...rest }: HubDropdownProps,
	ref: Ref<HubDropdownHandle>
) {
	const [generated] = useState(() => generateUniqueId(16));
	const identifier = id ?? generated;
	const element = useRef<HTMLElement>(null);
	const overlays = useHubOverlay();
	const overlay = useRef<OverlayRef | null>(null);
	const [panel, setPanel] = useState<HTMLElement | null>(null);
	const [isOpened, setOpened] = useState(false);
	const locked = useContext(HUB_TABLE_LOCK);
	const opened = useRef(false);

	const dispose = () => {
		overlay.current?.dispose();
		overlay.current = null;
	};

	const closeDropdown = useHubEvent(() => {
		dispose();
		opened.current = false;
		setPanel(null);
		setOpened(false);
		onClose?.({ id: identifier });
	});

	const openDropdown = useHubEvent(() => {
		if (!element.current) return;
		dispose();
		opened.current = true;
		setOpened(true);
		onOpen?.({ id: identifier });

		const position = overlays.position().flexibleConnectedTo(element.current).withPositions(POSITIONS);
		overlay.current = overlays.create({
			positionStrategy: position,
			hasBackdrop: true,
			backdropClass: 'hub-overlay-transparent-backdrop'
		});
		overlay.current.onBackdropClick(() => closeDropdown());
		setPanel(overlay.current.attach());
	});

	const toggle = useHubEvent(() => (opened.current ? closeDropdown() : openDropdown()));

	useEffect(() => {
		if (!panel) return;
		overlay.current?.updatePosition();
		const close = () => closeDropdown();
		window.addEventListener('scroll', close, true);
		return () => window.removeEventListener('scroll', close, true);
	}, [panel, closeDropdown]);

	useEffect(() => dispose, []);

	/* A menu left open would still act on the records of a table that has just been disabled. */
	useEffect(() => {
		if (locked && opened.current) closeDropdown();
	}, [locked, closeDropdown]);

	useHubHandle(ref, {
		get element() {
			return element.current;
		},
		toggle,
		openDropdown,
		closeDropdown
	});

	return (
		<HubHost as="hub-dropdown" {...rest} ref={element} id={identifier} className={hubClassNames('hub-dropdown', className)}>
			<button
				className={hubClassNames('hub-dropdown__toggle', isOpened && 'hub-dropdown__toggle--open')}
				type="button"
				aria-expanded={isOpened}
				aria-label={toggleLabel ?? undefined}
				onClick={() => toggle()}
				disabled={locked}
			>
				{button}
			</button>
			{panel &&
				createPortal(
					<ul className="hub-dropdown__menu hub-glass-surface hub-dropdown__menu--open" aria-hidden={false}>
						{content}
					</ul>,
					panel
				)}
		</HubHost>
	);
});
