import { HubIconRenderSpec } from '../models/icon-render-spec';

/** Namespace every SVG node has to be created in to render at all. */
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** What the painter asks of a registry. */
export interface IconSource {
	resolve(name: string, pack?: string, variant?: string): HubIconRenderSpec;
	cssVars(pack?: string, name?: string): Readonly<Record<string, string>> | undefined;
}

/** What an icon leaves on an element that belongs to somebody else. */
export interface PaintedIcon {
	/** The classes added. */
	readonly classes: readonly string[];
	/** The variables written, each with the inline value it had before, empty when it had none. */
	readonly variables: readonly (readonly [name: string, before: string])[];
}

/** What there is on an element no icon has been drawn in. */
export const NOTHING_PAINTED: PaintedIcon = { classes: [], variables: [] };

/** What to draw, where the icons come from and who hears about a failure. */
export interface IconPaint {
	source: IconSource;
	reference: string;
	pack?: string;
	variant?: string;
	/** What the previous call left on the element, which is taken off before drawing again. */
	applied: PaintedIcon;
	onError: (error: unknown) => void;
}

/**
 * Draws an icon into an element somebody else owns, leaving its own classes in place.
 *
 * @returns What it left on the element, to be handed back on the next call.
 */
export function paintIcon(el: HTMLElement, { source, reference, pack, variant, applied, onError }: IconPaint): PaintedIcon {
	// Take off what we left last time, leaving the host's own intact.
	el.classList.remove(...applied.classes);

	for (const [name, before] of applied.variables) {
		el.style.setProperty(name, before);
	}

	if (!reference) {
		el.textContent = '';
		return NOTHING_PAINTED;
	}

	let spec: HubIconRenderSpec;

	try {
		spec = source.resolve(reference, pack, variant);
	} catch (error) {
		onError(error);
		el.textContent = '';
		return NOTHING_PAINTED;
	}

	// The active pack's optional CSS-variable bridge.
	const variables = Object.entries(source.cssVars(pack, reference) ?? {}).map(([name, value]) => {
		const before = el.style.getPropertyValue(name);

		el.style.setProperty(name, value);

		return [name, before] as const;
	});

	switch (spec.kind) {
		case 'classes': {
			const classes = spec.classes.split(/\s+/).filter(Boolean);
			if (classes.length) {
				el.classList.add(...classes);
			}
			el.textContent = spec.text ?? '';
			return { classes, variables };
		}
		case 'svg':
			el.innerHTML = spec.svg;
			break;
		case 'use': {
			// Built as nodes rather than interpolated into markup: `href` is
			// composed from the icon name, which a consumer may well take from
			// its own data, and a quote in that string would otherwise escape
			// the attribute and land arbitrary markup in the host.
			const doc = el.ownerDocument;
			const svg = doc.createElementNS(SVG_NAMESPACE, 'svg');
			svg.setAttribute('class', 'hub-icon__svg');
			svg.setAttribute('focusable', 'false');
			svg.setAttribute('aria-hidden', 'true');

			const use = doc.createElementNS(SVG_NAMESPACE, 'use');
			use.setAttribute('href', spec.href);

			svg.appendChild(use);
			el.textContent = '';
			el.appendChild(svg);
			break;
		}
		case 'img': {
			const img = el.ownerDocument.createElement('img');
			img.setAttribute('class', 'hub-icon__img');
			img.setAttribute('src', spec.src);
			img.setAttribute('alt', spec.alt ?? '');
			el.textContent = '';
			el.appendChild(img);
			break;
		}
	}

	return { classes: [], variables };
}
