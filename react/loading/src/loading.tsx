import { forwardRef, useContext, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { HubHost, hubClassNames, resolveHubAccent, useHubLayoutEffect } from 'react-hub-ui-utils';
import type {
	HubLoadingImageAnimation,
	HubLoadingMode,
	HubLoadingSize,
	HubLoadingVariant
} from '../../../projects/loading/src/lib/models/loading.types';
import { HUB_LOADING_CONFIG } from './config';

export interface HubLoadingProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
	/** Extra content under the message. */
	children?: ReactNode;
	/**
	 * Placement. `overlay` covers the closest positioned ancestor; `fullscreen` covers the window
	 * and moves to `appendTo`. @default 'inline'
	 */
	mode?: HubLoadingMode;
	/** Built-in indicator, used when there is no `image`. @default 'spinner' */
	variant?: HubLoadingVariant;
	/** URL or data URI shown instead of the indicator. @default null */
	image?: string | null;
	/** Motion of the `image`. @default 'none' */
	imageAnimation?: HubLoadingImageAnimation;
	/** Text under the indicator. @default null */
	message?: string | null;
	/** Size step. @default 'md' */
	size?: HubLoadingSize;
	/** Semantic name, CSS colour or `var(...)` reference. @default null */
	color?: string | null;
	/** Paints the scrim in `overlay` and `fullscreen` modes. @default true */
	backdrop?: boolean;
	/** Accessible name of the status region. @default 'Loading' */
	ariaLabel?: string;
	/**
	 * CSS selector of the element a `fullscreen` indicator is rendered in, so no ancestor can clip it
	 * or paint over it. With `null`, or no match, it stays where you write it. Moving it mounts it
	 * again. @default 'body'
	 */
	appendTo?: string | null;
}

/** An activity indicator: inline, over its container or over the window. */
export const HubLoading = forwardRef<HTMLElement, HubLoadingProps>(function HubLoading(props, ref) {
	const config = useContext(HUB_LOADING_CONFIG);
	const {
		children,
		mode = 'inline',
		variant = config.variant,
		image = config.image,
		imageAnimation = config.imageAnimation,
		message = config.message,
		size = config.size,
		color = config.color,
		backdrop = config.backdrop,
		ariaLabel = config.ariaLabel,
		appendTo = 'body',
		className,
		style,
		...rest
	} = props;

	/* The server writes it in place; the move happens in the browser. */
	const selector = mode === 'fullscreen' ? appendTo : null;
	const [target, setTarget] = useState<Element | null>(null);
	useHubLayoutEffect(() => setTarget(selector ? find(selector) : null), [selector]);

	const accent = resolveHubAccent(color);
	const element = (
		<HubHost
			role="status"
			aria-live="polite"
			aria-busy="true"
			aria-label={ariaLabel}
			{...rest}
			as="hub-loading"
			ref={ref}
			className={hubClassNames(
				'hub-loading',
				`hub-loading--${mode}`,
				`hub-loading--${size}`,
				backdrop && mode !== 'inline' && 'hub-loading--backdrop',
				className
			)}
			style={accent ? ({ ...style, '--hub-loading-accent': accent } as CSSProperties) : style}
		>
			{image ? (
				<img
					className={hubClassNames(
						'hub-loading__image',
						imageAnimation !== 'none' && `hub-loading__image--${imageAnimation}`
					)}
					src={image}
					alt=""
					aria-hidden="true"
				/>
			) : (
				<Indicator variant={variant} />
			)}
			{message ? <p className="hub-loading__message">{message}</p> : null}
			{children}
		</HubHost>
	);
	return selector && target ? createPortal(element, target) : element;
});

/** `querySelector` throws on text that is not a selector, which would take the whole page down. */
function find(selector: string): Element | null {
	try {
		return document.querySelector(selector);
	} catch {
		return null;
	}
}

/** Number of animated nodes of the variants that have them. */
const PARTS: Partial<Record<HubLoadingVariant, [name: string, count: number]>> = { dots: ['dot', 3], bars: ['bar', 4] };

function Indicator({ variant }: { variant: HubLoadingVariant }) {
	const known = ['dots', 'bars', 'pulse', 'ring'].includes(variant) ? variant : 'spinner';
	const [name, count] = PARTS[known] ?? ['', 0];
	return (
		<span className={`hub-loading__indicator hub-loading__indicator--${known}`} aria-hidden="true">
			{Array.from({ length: count }, (_, index) => (
				<span key={index} className={`hub-loading__${name}`} />
			))}
		</span>
	);
}
