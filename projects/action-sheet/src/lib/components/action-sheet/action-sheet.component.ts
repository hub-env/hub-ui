import { NgTemplateOutlet } from '@angular/common';
import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	signal
} from '@angular/core';
import { HubActionSheetRef } from '../../action-sheet-ref';
import { HubActionSheetButton, HubActionSheetDismissReason, HubActionSheetGroup } from '../../models/action-sheet.types';
import {
	HubResolvedActionSheetOptions,
	MIN_DRAG_THRESHOLD,
	customSheetAccent,
	findCancelButton,
	focusFirstSheetAction,
	groupActions,
	playSheetExit,
	settleUnlessRefused,
	sheetDragOffset,
	startSheetDrag,
	toClassList,
	wrapSheetTab
} from './action-sheet-view';

export type { HubResolvedActionSheetOptions };

let nextId = 0;

/**
 * The sheet itself. It is never placed in a template: `HubActionSheet` creates it,
 * mounts it on the document and hands it the options and the handle to settle.
 *
 * @deprecated Open a sheet with `HubActionSheet.open()`. This class is exported by accident
 * and cannot be used from a template: `sheetRef` demands a `HubActionSheetRef` whose closing
 * half — `settle()` and `registerTeardown()` — is `@internal` and wired by the service, so a
 * hand-mounted sheet resolves its promise and then stays on screen, behind a backdrop that
 * traps `Tab` across the whole document. Scheduled for removal in **23.0.0**.
 */
@Component({
	selector: 'hub-action-sheet',
	imports: [NgTemplateOutlet],
	templateUrl: './action-sheet.component.html',
	styleUrl: './action-sheet.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'hub-action-sheet',
		'[class.hub-action-sheet--animated]': 'options().animation',
		'[class.hub-action-sheet--dragging]': 'dragging()',
		'[attr.data-variant]': 'options().variant ?? null',
		'[style.--hub-action-sheet-accent]': 'customAccent()',
		'(document:keydown.escape)': 'onEscape()',
		'(document:keydown.tab)': 'onTab($event)',
		'(document:keydown.shift.tab)': 'onTab($event)'
	}
})
export class HubActionSheetComponent<D = unknown> implements AfterViewInit {
	readonly options = input.required<HubResolvedActionSheetOptions<D>>();
	readonly sheetRef = input.required<HubActionSheetRef<D>>();

	/** Ties the dialog to its visible title. */
	protected readonly headerId = `hub-action-sheet-header-${++nextId}`;

	/** How far the sheet has been dragged down, in pixels. */
	protected readonly dragOffset = signal(0);
	protected readonly dragging = signal(false);

	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
	readonly #cdr = inject(ChangeDetectorRef);

	#dragStartY = 0;
	#dragThreshold = MIN_DRAG_THRESHOLD;

	/**
	 * Focus moves in as soon as the sheet has a DOM, not on the next render pass:
	 * the service mounts this view by hand, so the render hooks it would otherwise
	 * wait for are not guaranteed to come.
	 */
	ngAfterViewInit(): void {
		focusFirstSheetAction(this.#host.nativeElement);
	}

	/**
	 * Plays the closing animation and calls back once it is over, so the sheet
	 * leaves the way it arrived instead of blinking out. When nothing is actually
	 * animating — the option off, reduced motion, or a DOM without animations —
	 * the callback runs straight away.
	 *
	 * @internal Called by `HubActionSheet` on teardown.
	 * @param done Destroys the view; invoked exactly once.
	 */
	playExit(done: () => void): void {
		playSheetExit(this.#host.nativeElement, this.options().animation, done);
	}

	/**
	 * Actions in blocks, with the cancel action pulled out. Loose buttons collapse
	 * into one untitled block so a flat list reads as a flat list.
	 */
	protected readonly groups = computed<HubActionSheetGroup<D>[]>(() =>
		groupActions(this.options().buttons, this.cancelButton())
	);

	/** The single escape hatch, wherever it was declared. */
	protected readonly cancelButton = computed<HubActionSheetButton<D> | null>(() => findCancelButton(this.options().buttons));

	/** Extra classes the caller asked for on the sheet. */
	protected readonly panelClasses = computed(() => toClassList(this.options().panelClass));

	/**
	 * Inline accent for a custom variant. The canonical ones are resolved by the
	 * stylesheet, so this only carries what the `@each` loop cannot know about.
	 */
	protected readonly customAccent = computed(() => customSheetAccent(this.options().variant));

	protected readonly sheetTransform = computed(() => {
		const offset = this.dragOffset();
		return offset ? `translateY(${offset}px)` : null;
	});

	/** Runs an action: its handler may refuse the close by returning `false`. */
	protected async select(button: HubActionSheetButton<D>): Promise<void> {
		if (button.disabled) {
			return;
		}

		await settleUnlessRefused(button.handler, () => this.sheetRef().settle({ role: button.role, data: button.data }));
	}

	/**
	 * Closes without choosing an action. The cancel action still gets its say —
	 * a reader who taps the backdrop meant to cancel, and a handler that refuses
	 * refuses here too.
	 */
	protected async dismissBy(reason: HubActionSheetDismissReason): Promise<void> {
		await settleUnlessRefused(this.cancelButton()?.handler, () => this.sheetRef().settle({ role: reason }));
	}

	protected onBackdrop(): void {
		if (this.options().backdropDismiss) {
			void this.dismissBy('backdrop');
		}
	}

	protected onEscape(): void {
		if (this.options().keyboard) {
			void this.dismissBy('escape');
		}
	}

	/** Keeps Tab inside the sheet. */
	protected onTab(event: Event): void {
		wrapSheetTab(event, this.#host.nativeElement);
	}

	protected onDragStart(event: PointerEvent): void {
		if (!this.options().swipeToClose || event.button !== 0) {
			return;
		}

		this.#dragStartY = event.clientY;
		this.dragging.set(true);

		this.#dragThreshold = startSheetDrag(event, this.#host.nativeElement);
	}

	protected onDragMove(event: PointerEvent): void {
		if (!this.dragging()) {
			return;
		}

		const distance = event.clientY - this.#dragStartY;
		this.dragOffset.set(sheetDragOffset(distance));
		// This view is mounted by hand, outside the tree Angular walks when a signal
		// changes, so the sheet only follows the finger if the refresh is asked for.
		this.#cdr.detectChanges();
	}

	protected onDragEnd(): void {
		if (!this.dragging()) {
			return;
		}

		const travelled = this.dragOffset();
		this.dragging.set(false);
		this.dragOffset.set(0);

		if (travelled >= this.#dragThreshold) {
			void this.dismissBy('swipe');
		}
	}

	/** Exposed for the template, which cannot call a private method. */
	protected classesFor(button: HubActionSheetButton<D>): string[] {
		return toClassList(button.cssClass);
	}
}
