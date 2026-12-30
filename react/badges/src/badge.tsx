import {
	forwardRef,
	useCallback,
	useImperativeHandle,
	useLayoutEffect,
	useRef,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { HubHost, resolveHubAccent } from 'react-hub-ui-utils';
import type {
	HubBadgeColor,
	HubBadgeOverlayPlacement,
	HubBadgeShape,
	HubBadgeSize,
	HubBadgeVariant
} from '../../../projects/badges/src/lib/models/badge.types';

export interface HubBadgeProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	children?: ReactNode;
	variant?: HubBadgeVariant;
	color?: HubBadgeColor;
	size?: HubBadgeSize;
	shape?: HubBadgeShape;
	dot?: boolean;
	dotOverlay?: boolean;
	dotPlacement?: HubBadgeOverlayPlacement;
	removable?: boolean;
	removeLabel?: string;
	interactive?: boolean;
	active?: boolean;
	disabled?: boolean;
	tooltip?: string;
	onRemoved?: () => void;
	onSelected?: () => void;
}

/** React version of `hub-badge`: same classes and attributes, so the same stylesheet dresses it. */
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
	const [clipped, setClipped] = useState('');
	useImperativeHandle(ref, () => host.current!, []);

	useLayoutEffect(() => {
		const el = content.current;
		if (!el) return;
		const measure = () => setClipped(el.scrollWidth > el.clientWidth + 1 ? (el.textContent ?? '').trim() : '');
		measure();
		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	}, [children]);

	const select = useCallback(() => {
		if (interactive && !disabled) onSelected?.();
	}, [interactive, disabled, onSelected]);
	const onKeyDown = (event: KeyboardEvent) => {
		if (!interactive || disabled || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		select();
	};
	const classes = [
		'hub-badge',
		`hub-badge--${variant}`,
		`hub-badge--${size}`,
		`hub-badge--${shape}`,
		dot && 'hub-badge--dot',
		removable && 'hub-badge--removable',
		disabled && 'hub-badge--disabled',
		interactive && 'hub-badge--interactive',
		interactive && active && 'hub-badge--active',
		dotOverlay && `hub-badge--dot-overlay hub-badge--overlay-${dotPlacement}`,
		className
	]
		.filter(Boolean)
		.join(' ');

	return (
		<HubHost
			as="hub-badge"
			{...rest}
			ref={host}
			className={classes}
			data-variant={color}
			title={tooltip.trim() || clipped || undefined}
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
