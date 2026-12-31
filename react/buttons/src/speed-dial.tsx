import { forwardRef, useReducer, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, hubMergeRefs, resolveHubAccent, useHubControlled, useHubHandle } from 'react-hub-ui-utils';
import type { HubFabPosition, HubFabSize, HubSemanticColor } from '../../../projects/buttons/src/lib/models/button.types';
import { useHubButtonColor } from './config';
import { useHubElementEvents, useHubEscape } from './dom';

export interface HubSpeedDialProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** The actions, usually {@link HubSpeedDialItem} elements. */
	children?: ReactNode;
	/** Content of the trigger button, usually an icon. */
	triggerContent?: ReactNode;
	/** Accent. Defaults to the one of {@link HubButtonsProvider}, or `primary`. */
	color?: HubSemanticColor;
	/** Size of the trigger. @default 'standard' */
	size?: HubFabSize;
	/** Fixed place in the window. @default 'bottom-end' */
	position?: HubFabPosition;
	/** Side the actions open towards. @default 'up' */
	direction?: 'up' | 'down' | 'left' | 'right';
	/** What opens the actions. @default 'click' */
	trigger?: 'click' | 'hover';
	/** Whether the actions are shown, when you control it. */
	isOpen?: boolean;
	/** Whether the actions start shown, when you do not. @default false */
	defaultIsOpen?: boolean;
	/** Called each time the dial opens or closes by itself or from its methods. */
	onIsOpenChange?: (isOpen: boolean) => void;
	/** Called on each request to open. */
	onOpened?: () => void;
	/** Called on each request to close. */
	onClosed?: () => void;
}

/** What the `ref` of a {@link HubSpeedDial} holds. */
export interface HubSpeedDialHandle {
	/** Root element. */
	element: HTMLElement | null;
	/** Opens or closes. */
	toggle(): void;
	/** Shows the actions. */
	open(): void;
	/** Hides the actions. */
	close(): void;
}

/**
 * A floating button that opens a stack of actions, on click or on hover. Escape closes it.
 *
 * Hover is watched on the whole control, which holds the trigger, the actions and the gap
 * between them, so the pointer can travel from one to the other.
 */
export const HubSpeedDial = forwardRef<HubSpeedDialHandle, HubSpeedDialProps>(function HubSpeedDial(
	{
		children,
		triggerContent,
		color: colorProp,
		size = 'standard',
		position = 'bottom-end',
		direction = 'up',
		trigger = 'click',
		isOpen: isOpenProp,
		defaultIsOpen = false,
		onIsOpenChange,
		onOpened,
		onClosed,
		className,
		...rest
	},
	ref
) {
	const color = useHubButtonColor(colorProp);
	const [isOpen, setOpen] = useHubControlled(isOpenProp, defaultIsOpen, onIsOpenChange);
	/* Several calls may arrive before the next render. */
	const current = useRef(isOpen);
	current.current = isOpen;
	/* Whoever controls the dial may refuse a change, and only a new render says what it really is. */
	const [, resync] = useReducer((count: number) => count + 1, 0);
	const change = (value: boolean) => {
		if (current.current === value) return;
		current.current = value;
		setOpen(value);
		resync();
	};
	const open = () => {
		change(true);
		onOpened?.();
	};
	const close = () => {
		change(false);
		onClosed?.();
	};
	const toggle = () => (current.current ? close() : open());

	const host = useRef<HTMLElement>(null);
	useHubHandle(ref, {
		get element() {
			return host.current;
		},
		toggle,
		open,
		close
	});
	const events = useHubElementEvents<HTMLElement>({
		mouseenter: () => {
			if (trigger === 'hover') open();
		},
		mouseleave: () => {
			if (trigger === 'hover') close();
		}
	});
	useHubEscape(() => current.current, close);

	return (
		<HubHost
			as="hub-speed-dial"
			{...rest}
			ref={hubMergeRefs<HTMLElement>(host, events)}
			className={hubClassNames(
				'hub-speed-dial',
				`hub-speed-dial-${color}`,
				`hub-speed-dial-${position}`,
				`hub-speed-dial-${direction}`,
				isOpen && 'hub-speed-dial-open',
				className
			)}
		>
			<button
				className={`hub-fab hub-fab-${color} hub-fab-${size}`}
				style={{ '--hub-fab-accent': resolveHubAccent(color) } as CSSProperties}
				onClick={() => trigger === 'click' && toggle()}
				type="button"
				aria-expanded={isOpen}
				aria-haspopup="true"
			>
				{triggerContent}
			</button>
			{isOpen && (
				<div className="hub-speed-dial__actions" data-direction={direction}>
					{children}
				</div>
			)}
		</HubHost>
	);
});

export interface HubSpeedDialItemProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
	/** Class of the icon in the button, such as `'bi bi-pencil'`. */
	icon: string;
	/** Text shown next to the button, and its accessible name. @default '' */
	label?: string;
	/** Accent. @default 'default' */
	color?: HubSemanticColor | 'default';
	/** Disables the action. @default false */
	disabled?: boolean;
	/** Called when the action is chosen. */
	onItemClick?: () => void;
}

/** One action of a {@link HubSpeedDial}. */
export const HubSpeedDialItem = forwardRef<HTMLElement, HubSpeedDialItemProps>(function HubSpeedDialItem(
	{ icon, label = '', color = 'default', disabled = false, onItemClick, ...rest },
	ref
) {
	const accent = color === 'default' ? undefined : resolveHubAccent(color);
	return (
		<HubHost as="hub-speed-dial-item" {...rest} ref={ref}>
			{label && <span className="hub-speed-dial-item__label">{label}</span>}
			<button
				className={`hub-speed-dial-item__btn hub-speed-dial-item__btn--${color}`}
				style={{ '--hub-speed-dial-item-accent': accent } as CSSProperties}
				disabled={disabled}
				onClick={() => onItemClick?.()}
				type="button"
				aria-label={label || icon}
			>
				<i className={icon} aria-hidden="true" />
			</button>
		</HubHost>
	);
});
