import { forwardRef, useContext, useEffect, useMemo, type CSSProperties, type HTMLAttributes } from 'react';
import type { HubIconRenderSpec } from '../../../projects/icons/src/lib/models/icon-render-spec';
import { HubHost } from '../../utils/src/host';
import { hubClassNames } from '../../utils/src/props';
import { HubIconsErrorContext } from './config';
import { useHubIconRegistry } from './registry';

export interface HubIconProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
	/** Icon name. Accepts the `pack:variant:name` and `pack:name` shorthand. */
	name: string;
	/** Pack key. Wins over a shorthand pack and over `defaultPack`. */
	pack?: string;
	/** Variant. Wins over a shorthand variant and over the default of the pack. */
	variant?: string;
	/** Size of this icon, such as `1.5rem`. It is written to `--hub-icon-size`. */
	size?: string;
	/** Colour of this icon. It is written to `--hub-icon-color` and to `color`. */
	color?: string;
	/**
	 * Accessible name. With it the icon is announced as an image; without it the icon is hidden from
	 * screen readers.
	 */
	label?: string;
	/** Rotates the icon without stopping, for loaders. @default false */
	spin?: boolean;
}

/** What is drawn when the name cannot be resolved. */
const EMPTY: HubIconRenderSpec = { kind: 'classes', classes: '' };

/** Draws the inside of the icon for each way a pack can describe it. */
function Glyph({ spec }: { spec: HubIconRenderSpec }) {
	const svg = spec.kind === 'svg' ? spec.svg : '';
	/* The same object between renders, so React leaves the markup it already inserted. */
	const markup = useMemo(() => ({ __html: svg }), [svg]);

	switch (spec.kind) {
		case 'svg':
			return <span className="hub-icon__svg" dangerouslySetInnerHTML={markup} />;
		case 'use':
			return (
				<svg className="hub-icon__svg" focusable="false" aria-hidden="true">
					<use href={spec.href} />
				</svg>
			);
		case 'img':
			return <img className="hub-icon__img" src={spec.src} alt={spec.alt ?? ''} />;
		default:
			return (
				<i className={`hub-icon__glyph ${spec.classes}`.trim()} aria-hidden="true">
					{spec.text}
				</i>
			);
	}
}

/**
 * An icon from any registered pack.
 *
 * ```tsx
 * <HubIcon name="house" />
 * <HubIcon name="fa:brands:github" label="GitHub" />
 * ```
 */
export const HubIcon = forwardRef<HTMLElement, HubIconProps>(function HubIcon(
	{ name, pack, variant, size, color, label, spin = false, className, style, ...rest },
	ref
) {
	const registry = useHubIconRegistry();
	const report = useContext(HubIconsErrorContext);
	const { spec, failure } = useMemo(() => {
		try {
			return { spec: registry.resolve(name, pack, variant), failure: undefined };
		} catch (error) {
			return { spec: EMPTY, failure: error };
		}
	}, [registry, name, pack, variant]);

	/* Reported after painting, and once: the message is the same while the reason is. */
	const message = failure === undefined ? '' : String(failure);
	useEffect(() => {
		if (message) report(failure);
	}, [message, name, pack, variant]);

	return (
		<HubHost
			as="hub-icon"
			{...rest}
			ref={ref}
			className={hubClassNames('hub-icon', spin && 'hub-icon--spin', className)}
			role={label ? 'img' : undefined}
			aria-label={label || undefined}
			aria-hidden={label ? undefined : 'true'}
			style={
				{
					...registry.cssVars(pack, name),
					'--hub-icon-size': size || undefined,
					'--hub-icon-color': color || undefined,
					/* Inline too, so that it beats a colour utility on the same element. */
					color: color || undefined,
					...style
				} as CSSProperties
			}
		>
			<Glyph spec={spec} />
		</HubHost>
	);
});
