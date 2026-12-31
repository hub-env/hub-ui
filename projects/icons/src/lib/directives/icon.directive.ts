import { Directive, effect, ElementRef, ErrorHandler, inject, input } from '@angular/core';
import { HubIconRegistry } from '../services/icon-registry.service';
import { NOTHING_PAINTED, paintIcon } from './icon-painter';

/**
 * Decorates a host element (`<i>`, `<span>`…) so it renders an icon from any
 * registered pack — the directive form of {@link HubIconComponent}. Use it when
 * you want to own the host element (and its other classes / attributes) while
 * delegating the icon rendering.
 *
 * The icon name comes from `[hubIcon]` or the `name` input (which wins). The
 * directive keeps the host's own classes and variables intact, only adding and
 * removing the ones of the pack across changes.
 *
 * Accessibility follows {@link HubIconComponent}: decorative unless `label` is
 * set. The host therefore owns `role`, `aria-label` and `aria-hidden` — write
 * the accessible name through `label`, not as an attribute on the element.
 *
 * @example
 * ```html
 * <i hubIcon name="house"></i>
 * <span [hubIcon]="'home'" pack="ms" variant="rounded"></span>
 * <button type="button"><i hubIcon name="trash" label="Delete"></i></button>
 * ```
 */
@Directive({
	selector: '[hubIcon]',
	host: {
		class: 'hub-icon',
		'[attr.role]': 'label() ? "img" : null',
		'[attr.aria-label]': 'label() || null',
		'[attr.aria-hidden]': 'label() ? null : "true"'
	}
})
export class HubIconDirective {
	readonly #registry = inject(HubIconRegistry);
	readonly #host = inject(ElementRef<HTMLElement>);
	readonly #errorHandler = inject(ErrorHandler);

	/** Icon name via the directive attribute: `[hubIcon]="'house'"`. */
	readonly hubIcon = input<string>('');

	/** Icon name via an explicit input: `name="house"`. Takes precedence. */
	readonly name = input<string>('');

	/** Pack key. Overrides a shorthand pack and the configured `defaultPack`. */
	readonly pack = input<string>();

	/** Variant. Overrides a shorthand variant and the pack default. */
	readonly variant = input<string>();

	/**
	 * Accessible label. When set, the host is exposed as `role="img"` with this
	 * `aria-label`; when omitted the icon is decorative (`aria-hidden="true"`).
	 *
	 * Hiding the decorative case is what keeps the ligature text out of the
	 * accessibility tree: a font that draws its glyph from a ligature needs that
	 * text in the DOM, so it cannot be removed — only hidden.
	 */
	readonly label = input<string>();

	/** What the previous render left on the host, taken off before the next. */
	#applied = NOTHING_PAINTED;

	constructor() {
		effect(() => {
			this.#applied = paintIcon(this.#host.nativeElement, {
				source: this.#registry,
				reference: this.name() || this.hubIcon(),
				pack: this.pack(),
				variant: this.variant(),
				applied: this.#applied,
				// The failure goes to the application's `ErrorHandler`, not to the console: an
				// unresolvable icon is the consuming application's bug and belongs wherever that
				// application already routes its errors, which a library cannot decide for it.
				onError: (error) => this.#errorHandler.handleError(error)
			});
		});
	}
}
