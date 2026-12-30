import {
	forwardRef,
	useContext,
	useEffect,
	useRef,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, hubMergeRefs, resolveHubAccent } from 'react-hub-ui-utils';
import { badgeModifiers, badgeTooltip, watchBadgeContent } from '../../../projects/badges/src/lib/components/badge/badge-dom';
import type {
	HubBadgeColor,
	HubBadgeOverlayPlacement,
	HubBadgeShape,
	HubBadgeSize,
	HubBadgeVariant
} from '../../../projects/badges/src/lib/models/badge.types';
import { HUB_BADGE_TOOLTIP_ADAPTER } from './tooltip';

export interface HubBadgeProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Label of the badge, with any icon next to it. */
	children?: ReactNode;
	/** Visual treatment. @default 'solid' */
	variant?: HubBadgeVariant;
	/** Semantic name, registered accent or any CSS colour. @default 'primary' */
	color?: HubBadgeColor;
	/** Scale of the text and the spacing. @default 'md' */
	size?: HubBadgeSize;
	/** Corner treatment. @default 'pill' */
	shape?: HubBadgeShape;
	/** Shows a status dot before the label. @default false */
	dot?: boolean;
	/** Pins the status dot to a corner of the badge. @default false */
	dotOverlay?: boolean;
	/** Corner of the dot when `dotOverlay` is set. @default 'top-end' */
	dotPlacement?: HubBadgeOverlayPlacement;
	/** Adds a dismiss button. @default false */
	removable?: boolean;
	/** Accessible name of the dismiss button. @default 'Remove badge' */
	removeLabel?: string;
	/** Makes the label a toggle that answers to click, Enter and Space. @default false */
	interactive?: boolean;
	/** Pressed state of an interactive badge. @default false */
	active?: boolean;
	/** Stops the toggle and the dismiss button. The content stays readable. @default false */
	disabled?: boolean;
	/** Text of the tooltip. When empty, the content is shown only while it is cut. @default '' */
	tooltip?: string;
	/** Called when the dismiss button is activated. */
	onRemoved?: () => void;
	/** Called when an interactive badge is activated. */
	onSelected?: () => void;
}

/**
 * A status, a counter, a label or a removable tag.
 *
 * On an interactive badge the button role goes on the content, so the dismiss button stays next to
 * the toggle instead of inside it.
 */
export const HubBadge = forwardRef<HTMLElement, HubBadgeProps>(function HubBadge(
	{
		children,
		variant = 'solid',
		color = 'primary',
		size = 'md',
		shape = 'pill',
		dot = false,
		dotOverlay = false,
		dotPlacement = 'top-end',
		removable = false,
		removeLabel = 'Remove badge',
		interactive = false,
		active = false,
		disabled = false,
		tooltip = '',
		onRemoved,
		onSelected,
		className,
		style,
		...rest
	},
	ref
) {
	const host = useRef<HTMLElement>(null);
	const content = useRef<HTMLSpanElement>(null);
	const adapter = useContext(HUB_BADGE_TOOLTIP_ADAPTER);
	const painter = useRef<ReturnType<typeof badgeTooltip> | null>(null);
	const [measured, setMeasured] = useState<{ text: string; overflowing: boolean } | null>(null);
	const label = tooltip.trim() || (measured?.overflowing ? measured.text : '');
	const ready = measured !== null;

	useEffect(
		() =>
			watchBadgeContent(host.current!, content.current!, (text, overflowing) =>
				setMeasured((before) =>
					before?.text === text && before.overflowing === overflowing ? before : { text, overflowing }
				)
			),
		[]
	);

	useEffect(() => {
		const tooltipOfHost = badgeTooltip(host.current!, adapter);
		painter.current = tooltipOfHost;
		return () => tooltipOfHost.destroy();
	}, [adapter]);

	useEffect(() => {
		if (ready) painter.current?.show(label);
	}, [label, ready, adapter]);

	const select = () => {
		if (interactive && !disabled) onSelected?.();
	};
	const onKeyDown = (event: KeyboardEvent) => {
		if (!interactive || disabled || !['Enter', ' ', 'Spacebar'].includes(event.key)) return;
		event.preventDefault();
		onSelected?.();
	};

	return (
		<HubHost
			as="hub-badge"
			{...rest}
			ref={hubMergeRefs(host, ref)}
			className={hubClassNames(
				'hub-badge',
				badgeModifiers({
					variant,
					size,
					shape,
					dot,
					removable,
					disabled,
					interactive,
					active,
					dotOverlay,
					dotPlacement
				}),
				className
			)}
			data-variant={color}
			style={{ '--hub-badge-accent': resolveHubAccent(color), ...style } as CSSProperties}
		>
			{(dot || dotOverlay) && <span className="hub-badge__dot" aria-hidden="true" />}
			<span
				ref={content}
				className="hub-badge__content"
				role={interactive ? 'button' : undefined}
				tabIndex={interactive ? (disabled ? -1 : 0) : undefined}
				aria-pressed={interactive ? active : undefined}
				aria-disabled={interactive && disabled ? true : undefined}
				onClick={select}
				onKeyDown={onKeyDown}
			>
				{children}
			</span>
			{removable && (
				<button
					type="button"
					className="hub-badge__remove"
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
