import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, resolveHubAccent } from 'react-hub-ui-utils';
import type { HubSemanticColor } from '../../../projects/buttons/src/lib/models/button.types';

export interface HubDropdownPanelProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Items, headers and dividers. */
	children?: ReactNode;
	/** Accent of the top border. @default 'default' */
	color?: HubSemanticColor | 'default';
}

/** The box of a dropdown menu. */
export const HubDropdownPanel = forwardRef<HTMLElement, HubDropdownPanelProps>(function HubDropdownPanel(
	{ color = 'default', className, style, ...rest },
	ref
) {
	const custom = color !== 'default';
	return (
		<HubHost
			as="hub-dropdown-panel"
			{...rest}
			ref={ref}
			className={hubClassNames(
				'hub-dropdown-panel hub-glass-surface',
				custom && `hub-dropdown-panel-${color}`,
				className
			)}
			style={{ '--hub-dropdown-panel-accent': custom ? resolveHubAccent(color) : undefined, ...style } as CSSProperties}
		/>
	);
});

export interface HubDropdownItemProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Label of the item. */
	children?: ReactNode;
	/** Accent of the label. @default 'default' */
	color?: HubSemanticColor | 'default';
	/** Class of an icon drawn before the label, such as `'bi bi-pencil'`. */
	icon?: string;
	/** Makes the item inert. @default false */
	disabled?: boolean;
	/** Shows a checkmark. @default false */
	selected?: boolean;
	/** Called when the item is chosen. */
	onItemClick?: () => void;
}

/** One entry of a dropdown menu. */
export const HubDropdownItem = forwardRef<HTMLElement, HubDropdownItemProps>(function HubDropdownItem(
	{ children, color = 'default', icon, disabled = false, selected = false, onItemClick, className, style, ...rest },
	ref
) {
	const custom = color !== 'default';
	return (
		<HubHost
			as="hub-dropdown-item"
			{...rest}
			ref={ref}
			className={hubClassNames(
				'hub-dropdown-item',
				custom && `hub-dropdown-item-${color}`,
				disabled && 'hub-dropdown-item-disabled',
				selected && 'hub-dropdown-item-selected',
				className
			)}
			style={{ '--hub-dropdown-item-accent': custom ? resolveHubAccent(color) : undefined, ...style } as CSSProperties}
		>
			<button
				className="hub-dropdown-item__inner"
				type="button"
				disabled={disabled}
				onClick={() => !disabled && onItemClick?.()}
			>
				{icon && <i className={icon} aria-hidden="true" />}
				<span className="hub-dropdown-item__label">{children}</span>
				{selected && (
					<span className="hub-dropdown-item__check" aria-hidden="true">
						✓
					</span>
				)}
			</button>
		</HubHost>
	);
});

/** Line that separates groups of items. */
export const HubDropdownDivider = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function HubDropdownDivider(
	{ className, ...rest },
	ref
) {
	return (
		<HubHost
			as="hub-dropdown-divider"
			{...rest}
			ref={ref}
			className={hubClassNames('hub-dropdown-divider', className)}
			role="separator"
			aria-hidden="true"
		/>
	);
});

/** Title of a group of items. */
export const HubDropdownHeader = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function HubDropdownHeader(
	{ className, ...rest },
	ref
) {
	return <HubHost as="hub-dropdown-header" {...rest} ref={ref} className={hubClassNames('hub-dropdown-header', className)} />;
});
