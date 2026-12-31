import {
	forwardRef,
	useEffect,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type KeyboardEvent,
	type MouseEvent,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, resolveHubAccent } from 'react-hub-ui-utils';
import type { HubFabPosition, HubFabSize, HubSemanticColor } from '../../../projects/buttons/src/lib/models/button.types';
import { useHubButtonColor } from './config';

export interface HubFabProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Content of the circular form. The extended form draws `icon` and `label` only. */
	children?: ReactNode;
	/** Icon, drawn in both forms. */
	icon?: ReactNode;
	/** Text of the extended form. */
	label?: ReactNode;
	/** Accent. Defaults to the one of {@link HubButtonsProvider}, or `primary`. */
	color?: HubSemanticColor;
	/** Size. @default 'standard' */
	size?: HubFabSize;
	/** Draws the pill with a label. @default false */
	extended?: boolean;
	/** Fixed place in the window. @default 'bottom-end' */
	position?: HubFabPosition;
	/** Collapses an extended FAB to its icon once the page is scrolled. @default false */
	collapseOnScroll?: boolean;
	/** Disables the button. @default false */
	disabled?: boolean;
	/** Called when the button is activated. */
	onFabClick?: () => void;
}

/**
 * Floating action button, fixed in the window. It reports `role="button"`, so it must not be
 * nested inside another control; give it an `aria-label` when its content is only an icon.
 */
export const HubFab = forwardRef<HTMLElement, HubFabProps>(function HubFab(
	{
		children,
		icon,
		label,
		color: colorProp,
		size = 'standard',
		extended = false,
		position = 'bottom-end',
		collapseOnScroll = false,
		disabled = false,
		onFabClick,
		onClick,
		onKeyDown,
		className,
		style,
		...rest
	},
	ref
) {
	const color = useHubButtonColor(colorProp);
	const [collapsed, setCollapsed] = useState(false);

	useEffect(() => {
		if (!collapseOnScroll) return;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const onScroll = () => {
			clearTimeout(timer);
			timer = setTimeout(() => setCollapsed(window.scrollY > 50), 50);
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			clearTimeout(timer);
			window.removeEventListener('scroll', onScroll);
		};
	}, [collapseOnScroll]);

	/* Turned off while collapsed, nothing would ever expand it again. */
	const folded = collapseOnScroll && collapsed;

	/* `pointer-events: none` is only a style: a call to `click()` still arrives here. */
	const click = (event: MouseEvent<HTMLElement>) => {
		onClick?.(event);
		if (!disabled) onFabClick?.();
	};
	const keyDown = (event: KeyboardEvent<HTMLElement>) => {
		onKeyDown?.(event);
		const isSpace = event.key === ' ' || event.key === 'Spacebar';
		if (disabled || !(event.key === 'Enter' || isSpace)) return;
		if (isSpace) event.preventDefault();
		event.currentTarget.click();
	};

	return (
		<HubHost
			as="hub-fab"
			{...rest}
			ref={ref}
			className={hubClassNames(
				'hub-fab',
				`hub-fab-${color}`,
				`hub-fab-${size}`,
				`hub-fab-${position}`,
				extended && !folded && 'hub-fab-extended',
				disabled && 'hub-fab-disabled',
				className
			)}
			role="button"
			tabIndex={disabled ? -1 : 0}
			aria-disabled={disabled ? 'true' : undefined}
			style={{ '--hub-fab-accent': resolveHubAccent(color), ...style } as CSSProperties}
			onClick={click}
			onKeyDown={keyDown}
		>
			{icon}
			{extended && !folded ? <span className="hub-fab__label">{label}</span> : !extended ? children : null}
		</HubHost>
	);
});
