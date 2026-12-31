import {
	forwardRef,
	useContext,
	useEffect,
	useImperativeHandle,
	useRef,
	type CSSProperties,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import {
	HubHost,
	hubClassNames,
	resolveHubAccent,
	useHubControlled,
	useHubEvent,
	useHubLayoutEffect
} from 'react-hub-ui-utils';
import type { HubBadgeColor } from '../../../projects/badges/src/lib/models/badge.types';
import { isChipSelected } from '../../../projects/badges/src/lib/models/chip-selection';
import { HUB_CHIP_SET, HubChipSelectionContext } from './chip-context';

export interface HubChipProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Label of the chip. */
	children?: ReactNode;
	/** Icon or avatar shown before the label. */
	leading?: ReactNode;
	/** Pressed state. Give it together with `onSelectedChange`. Inside a set, the set decides. */
	selected?: boolean;
	/** Pressed state to start with when `selected` is not given. @default false */
	defaultSelected?: boolean;
	/** Called each time the pressed state changes, also when the set changes it. */
	onSelectedChange?: (selected: boolean) => void;
	/** What identifies the chip inside a `HubChipSet`. */
	value?: unknown;
	/** Semantic name, registered accent or any CSS colour. @default 'primary' */
	color?: HubBadgeColor;
	/** Stops the toggle and the dismiss button. @default false */
	disabled?: boolean;
	/** Adds a dismiss button. @default false */
	removable?: boolean;
	/** Accessible name of the dismiss button. @default 'Remove chip' */
	removeLabel?: string;
	/** Called when the dismiss button is activated. */
	onRemoved?: () => void;
	/** Called on every activation of the toggle, before the state changes. */
	onChipClick?: () => void;
}

/** What the `ref` of a chip gives. */
export interface HubChipHandle {
	/** Root element of the chip. */
	readonly element: HTMLElement;
	/** Changes the pressed state without telling the set. */
	setSelected(selected: boolean): void;
}

/**
 * A filter that can be pressed and, optionally, removed. The toggle is a button and the dismiss
 * button is its sibling, so each one is reached and announced on its own.
 */
export const HubChip = forwardRef<HubChipHandle, HubChipProps>(function HubChip(
	{
		children,
		leading,
		selected,
		defaultSelected = false,
		onSelectedChange,
		value,
		color = 'primary',
		disabled = false,
		removable = false,
		removeLabel = 'Remove chip',
		onRemoved,
		onChipClick,
		className,
		style,
		...rest
	},
	ref
) {
	const set = useContext(HUB_CHIP_SET);
	const selection = useContext(HubChipSelectionContext);
	/* Read from the set from the first render, so the server paints it too. */
	const [pressed, change] = useHubControlled(
		selected,
		() => (selection ? isChipSelected(value, selection.value, selection.mode) : defaultSelected),
		onSelectedChange
	);
	const host = useRef<HTMLElement>(null);
	/* Kept up to date between renders, so that two changes in a row do not report the same one twice. */
	const current = useRef(pressed);
	current.current = pressed;
	const setSelected = useHubEvent((next: boolean) => {
		if (next === current.current) return;
		current.current = next;
		change(next);
	});

	useImperativeHandle(
		ref,
		() => ({
			get element() {
				return host.current!;
			},
			setSelected: (next: boolean) => setSelected(next)
		}),
		[setSelected]
	);

	useHubLayoutEffect(() => {
		if (selection) setSelected(isChipSelected(value, selection.value, selection.mode));
	}, [selection, value]);

	/*
	 * Angular's set changes the chips that start out of step with it, and each one says so like after
	 * any other change. This one is already painted as the set wants, so only the telling is left.
	 */
	const untold = useRef(selection && selected === undefined && pressed !== defaultSelected ? pressed : null);
	useEffect(() => {
		const atStart = untold.current;
		untold.current = null;
		if (atStart !== null) onSelectedChange?.(atStart);
	}, []);

	const toggle = () => {
		onChipClick?.();
		const next = !pressed;
		setSelected(next);
		set?.notifyToggle(value, next);
	};

	return (
		<HubHost
			as="hub-chip"
			{...rest}
			ref={host}
			className={hubClassNames('hub-chip', pressed && 'hub-chip--selected', disabled && 'hub-chip--disabled', className)}
			style={{ '--hub-badge-accent': resolveHubAccent(color), ...style } as CSSProperties}
		>
			<button type="button" className="hub-chip__action" disabled={disabled} aria-pressed={pressed} onClick={toggle}>
				<span className="hub-chip__leading">{leading}</span>
				<span className="hub-chip__content">{children}</span>
			</button>
			{removable && (
				<button
					type="button"
					className="hub-chip__remove"
					aria-label={removeLabel}
					disabled={disabled}
					onClick={() => onRemoved?.()}
				>
					<span aria-hidden="true">&times;</span>
				</button>
			)}
		</HubHost>
	);
});
