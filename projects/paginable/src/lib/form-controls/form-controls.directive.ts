import {
	afterNextRender,
	Directive,
	effect,
	EmbeddedViewRef,
	inject,
	Injector,
	input,
	OnDestroy,
	output,
	untracked,
	ViewContainerRef
} from '@angular/core';
import { HUB_TABLE_LOCK } from '../components/table/table-lock';
import { focusControl, nameAdapterControl } from './control-name';
import { HUB_PAGINABLE_FORM_CONTROLS } from './form-controls.token';
import {
	HubPaginableControlHandle,
	HubPaginableControlKind,
	HubPaginableControlLabelType,
	HubPaginableControlOption
} from './form-controls.types';

/** Stands for «the person has changed nothing since the last value written». */
const NOTHING_EMITTED = Symbol('nothing-emitted');

/**
 * Renders a table control through the optional {@link HUB_PAGINABLE_FORM_CONTROLS}
 * adapter.
 *
 * Place it on an `<ng-container>` inside the branch that runs only when an adapter
 * is present; the native `<input>` / `<select>` stays in the `@else` branch as the
 * zero-dependency fallback. The created control is inserted as a sibling of the
 * anchor, kept in sync with the `value` input, and torn down on destroy.
 */
@Directive({
	selector: '[hubPaginableControl]'
})
export class HubPaginableControlDirective implements OnDestroy {
	/** Kind of control to render. */
	readonly kind = input.required<HubPaginableControlKind>({ alias: 'hubPaginableControl' });

	/** Current value (kept in sync with the rendered control). */
	readonly value = input<unknown>('');

	/** Native input type for `kind: 'input'`. */
	readonly controlType = input<string>('text');

	/** Placeholder text. */
	readonly placeholder = input<string>('');

	/** The control's name, for the adapter to render as a real `<label>`. */
	readonly label = input<string>('');

	/** How the adapter should present {@link label}. */
	readonly labelType = input<HubPaginableControlLabelType | ''>('');

	/** Accessible name, applied to the built control if the adapter left it anonymous. */
	readonly ariaLabel = input<string>('');

	/** Extra CSS class forwarded to the control. */
	readonly cssClass = input<string>('');

	/** Options for `kind: 'select'`. */
	readonly options = input<ReadonlyArray<HubPaginableControlOption>>([]);

	/** Emits whenever the user changes the control value. */
	readonly valueChange = output<unknown>();

	private readonly vcr = inject(ViewContainerRef);
	private readonly adapter = inject(HUB_PAGINABLE_FORM_CONTROLS, { optional: true });

	private readonly injector = inject(Injector);
	private readonly locked = inject(HUB_TABLE_LOCK, { optional: true });

	private handle: HubPaginableControlHandle | null = null;
	private lastEmitted: unknown = NOTHING_EMITTED;
	/** What the control was created with, so that only a real change of the options creates it again. */
	private drawnOptions = '';

	constructor() {
		afterNextRender(() => this.render());

		effect(() => {
			const value = this.value();
			// Skip echoing the user's own change back into the control (caret jumps).
			if (this.handle && value !== this.lastEmitted) {
				this.handle.setValue(value);
			}
			// Only the echo is skipped: the same value arriving later is written like any other.
			this.lastEmitted = NOTHING_EMITTED;
		});

		effect(() => {
			const options = JSON.stringify(this.options());
			untracked(() => this.handle && options !== this.drawnOptions && this.redraw());
		});

		effect(() => {
			this.locked?.();
			untracked(() => this.lock());
		});
	}

	ngOnDestroy(): void {
		this.handle?.destroy();
		this.handle = null;
	}

	/** Creates the control via the adapter (no-op when no adapter is provided). */
	private render(): void {
		if (!this.adapter || this.handle) {
			return;
		}

		this.drawnOptions = JSON.stringify(this.options());
		this.handle = this.adapter.create(this.vcr, {
			kind: this.kind(),
			value: this.value(),
			type: this.controlType(),
			placeholder: this.placeholder(),
			label: this.label(),
			labelType: this.labelType() || undefined,
			ariaLabel: this.ariaLabel(),
			cssClass: this.cssClass(),
			options: this.options(),
			onValueChange: (value) => {
				this.lastEmitted = value;
				this.valueChange.emit(value);
			}
		});

		this.nameControl();
		this.lock();
	}

	/**
	 * Creates the control again, the only way to give it other options. The focus stays on it.
	 */
	private redraw(): void {
		const focused = this.createdElements().some((element) => element.contains(element.ownerDocument.activeElement));
		this.handle?.destroy();
		this.handle = null;
		this.render();
		if (focused) {
			afterNextRender(() => this.createdElements().forEach(focusControl), { injector: this.injector });
		}
	}

	/** An adapter has no way to be told, so what it built is taken out of reach as a whole. */
	private lock(): void {
		this.createdElements().forEach((element) => element.toggleAttribute('inert', this.locked?.() ?? false));
	}

	/** The elements the adapter inserted for this control. */
	private createdElements(): HTMLElement[] {
		const roots: HTMLElement[] = [];
		for (let index = 0; index < this.vcr.length; index++) {
			const view = this.vcr.get(index) as EmbeddedViewRef<unknown> | null;
			for (const node of view?.rootNodes ?? []) {
				if (node instanceof HTMLElement) {
					roots.push(node);
				}
			}
		}
		return roots;
	}

	/**
	 * Makes sure the control the adapter built answers to a name.
	 *
	 * @see nameAdapterControl
	 */
	private nameControl(): void {
		const name = this.ariaLabel() || this.label();
		if (name) {
			nameAdapterControl(this.createdElements(), name);
		}
	}
}
