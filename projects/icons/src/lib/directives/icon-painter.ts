import { HubIconRenderSpec } from '../models/icon-render-spec';

/** Namespace every SVG node has to be created in to render at all. */
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** What the painter asks of a registry. */
export interface IconSource {
	resolve(name: string, pack?: string, variant?: string): HubIconRenderSpec;
	cssVars(pack?: string, name?: string): Readonly<Record<string, string>> | undefined;
}

/** What to draw, where the icons come from and who hears about a failure. */
export interface IconPaint {
	source: IconSource;
	reference: string;
	pack?: string;
	variant?: string;
	/** Classes added by the previous call, which are removed before the new ones are added. */
	applied: readonly string[];
	onError: (error: unknown) => void;
}

/**
 * Draws an icon into an element somebody else owns, leaving its own classes in place.
 *
 * @returns The classes it added, to be handed back on the next call.
 */
export function paintIcon(el: HTMLElement, { source, reference, pack, variant, applied, onError }: IconPaint): string[] {
	// Remove classes we added last time, leaving the host's own intact.
	if (applied.length) {
		el.classList.remove(...applied);
	}

	if (!reference) {
		el.textContent = '';
		return [];
	}

	let spec: HubIconRenderSpec;

	try {
		spec = source.resolve(reference, pack, variant);
	} catch (error) {
		onError(error);
		el.textContent = '';
		return [];
	}

	// The active pack's optional CSS-variable bridge.
	for (const [key, value] of Object.entries(source.cssVars(pack, reference) ?? {})) {
		el.style.setProperty(key, value);
	}

	switch (spec.kind) {
		case 'classes': {
			const classes = spec.classes.split(/\s+/).filter(Boolean);
			if (classes.length) {
				el.classList.add(...classes);
			}
			el.textContent = spec.text ?? '';
			return classes;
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

	return [];
}
