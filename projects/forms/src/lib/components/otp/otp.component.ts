import { KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import {
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	input,
	numberAttribute,
	output,
	signal,
	viewChildren,
	ViewEncapsulation
} from '@angular/core';
import { HubLabelType, HubLabelTypes } from '../../interfaces/common.interface';
import { HubFieldControl } from '../../shared/hub-field-control';
import { HubTooltipDirective } from 'ng-hub-ui-utils';
import {
	cellPrefix,
	cellsOf,
	distributeCode,
	HubOtpMode,
	OtpStep,
	pressInCell,
	sanitizeCode,
	toCode,
	typeInCell
} from './otp-code';
import { reportMissingValue } from '../../shared/native-validity';

export type { HubOtpMode } from './otp-code';

/**
 * Segmented one-time-code input (`hub-otp-input`): a row of single-character cells for
 * entering verification / 2FA codes. Supports auto-advance, backspace navigation, arrow
 * keys, and pasting the whole code at once. Implements `ControlValueAccessor`, so the
 * form value is the concatenated string.
 *
 * ```html
 * <hub-otp-input formControlName="code" [length]="6" label="Verification code" />
 * <hub-otp-input formControlName="pin" [length]="4" mode="numeric" [secret]="true" />
 * ```
 */
@Component({
	selector: 'hub-otp-input',
	standalone: true,
	imports: [KeyValuePipe, NgTemplateOutlet, HubTooltipDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		'[class]': 'classlist()',
		'[class.hub-otp-host]': 'true'
	},
	template: `
		<div
			class="hub-field hub-otp"
			[class.hub-field--horizontal]="labelType() === _labelTypes.Horizontal || (!label() && showsFormTextTooltip())"
			[class.hub-field--disabled]="disabled()"
			[class.hub-field--invalid]="showsInvalid"
			[class.hub-field--valid]="showsValid"
		>
			@if (showsFormTextTooltip()) {
				<!--
					The row exists because the hint does, not because the label does. A field with a
					floating label — or no label at all — still has helper text to offer, and the mark
					is the only place left to offer it from once the block below stands down.
				-->
				<div class="hub-field__label-row">
					@if (label() || required()) {
						<ng-container [ngTemplateOutlet]="hubFieldLabelTpl" />
					}
					<button
						type="button"
						class="hub-field__hint"
						[attr.aria-label]="formText()"
						[hubTooltip]="formText()"
						hubTooltipPlacement="top"
					></button>
				</div>
			} @else if (label() || required()) {
				<ng-container [ngTemplateOutlet]="hubFieldLabelTpl" />
			}

			<ng-template #hubFieldLabelTpl>
				<label
					class="hub-field__label"
					[class.hub-field__label--visually-hidden]="labelType() === _labelTypes.VisuallyHidden"
				>
					{{ label() }}
					@if (required()) {
						<span class="hub-field__required" aria-hidden="true">*</span>
					}
				</label>
			</ng-template>

			<div class="hub-field__body">
				<div class="hub-otp__cells" role="group" [attr.aria-label]="label() || null" (focusout)="onFocusOut($event)">
					@for (index of cells(); track index) {
						@if (separatorEvery() && index > 0 && index % separatorEvery() === 0) {
							<span class="hub-otp__separator" aria-hidden="true">{{ separator() }}</span>
						}
						<input
							#cell
							class="hub-field__control hub-otp__cell"
							[class.hub-field__control--invalid]="showsInvalid"
							[class.hub-field__control--valid]="showsValid"
							[type]="secret() ? 'password' : 'text'"
							[attr.inputmode]="mode() === 'numeric' ? 'numeric' : 'text'"
							[attr.autocomplete]="index === 0 ? 'one-time-code' : 'off'"
							[attr.aria-required]="required() ? 'true' : null"
							[attr.aria-label]="cellAriaLabel(index)"
							[attr.aria-invalid]="showsInvalid ? 'true' : null"
							[value]="chars()[index]"
							[disabled]="disabled() || readonly()"
							(input)="onInput(index, $event)"
							(keydown)="onKeydown(index, $event)"
							(paste)="onPaste(index, $event)"
							(focus)="select(index)"
						/>
					}
				</div>

				@if (!showsFormTextTooltip() && formText()) {
					<div class="hub-field__form-text" [class.hub-field__form-text--disabled]="disabled()">{{ formText() }}</div>
				}

				@if (isInvalid) {
					<div class="hub-field__feedback" role="alert">
						<ul>
							@for (error of errors | keyvalue; track error.key) {
								<li>
									<span class="hub-field__feedback-text">{{
										getInvalidFeedbackTemplate(error.key, error.value)
									}}</span>
								</li>
							}
						</ul>
					</div>
				}

				@if (showsValid && validFeedback()) {
					<div class="hub-field__feedback hub-field__feedback--valid" role="status">
						<span class="hub-field__feedback-text">{{ validFeedback() }}</span>
					</div>
				}
			</div>
		</div>
	`,
	styleUrl: './otp.component.scss'
})
export class HubOtpInputComponent extends HubFieldControl {
	readonly #reportsMissingValue: void = reportMissingValue(this, () => !this.readonly() && !this.#value());

	protected readonly _labelTypes = HubLabelTypes;

	/** Number of cells / characters in the code. */
	readonly length = input(6, { transform: numberAttribute });

	/** Accepted character set. */
	readonly mode = input<HubOtpMode>('numeric');

	/** Field label. */
	readonly label = input<string>('');

	/** Label placement. */
	readonly labelType = input<HubLabelType>(this._labelTypes.Stacked);

	/** Masks the characters like a password. */
	readonly secret = input(false, { transform: booleanAttribute });

	/** Renders the cells read-only. */
	readonly readonly = input(false, { transform: booleanAttribute });

	/** Inserts a visual separator every N cells (0 = none). */
	readonly separatorEvery = input(0, { transform: numberAttribute });

	/** The separator character shown between groups. */
	readonly separator = input<string>('-');

	/**
	 * Builds the accessible name of each cell from its 1-based position, so it can be translated
	 * (`(position) => \`Dígito ${position}\``). Defaults to "Digit N" / "Character N".
	 */
	readonly cellLabel = input<((position: number) => string) | null>(null);

	/** Forces the invalid state (red cells, `aria-invalid`) regardless of the bound control. */
	readonly invalid = input(false, { transform: booleanAttribute });

	/** Extra CSS classes applied to the host element. */
	readonly classlist = input<string>('');

	/** Emits whenever the value changes. */
	readonly valueChange = output<string>();

	/** Emits the full code once every cell is filled. */
	readonly completed = output<string>();

	/** The current value, stored as a plain string. */
	readonly #value = signal<string>('');

	/** References to the cell inputs, for focus management. */
	private readonly _cells = viewChildren<ElementRef<HTMLInputElement>>('cell');

	/** Index list driving the `@for`. */
	readonly cells = computed<number[]>(() => Array.from({ length: Math.max(1, this.length()) }, (_, index) => index));

	/** Per-cell characters derived from the current value. */
	readonly chars = computed<string[]>(() => {
		return cellsOf(this.#value(), this.length());
	});

	/** ARIA label prefix for each cell. */
	readonly ariaCellLabel = computed<string>(() => cellPrefix(this.mode()));

	/** Whether the cells render as invalid: the control's own state or the forced `invalid` input. */
	protected get showsInvalid(): boolean {
		return this.invalid() || this.isInvalid;
	}

	/** Moves focus to the first empty cell, or to the first one when the code is complete. */
	focus(): void {
		const empty = this.chars().findIndex((char) => !char);
		this.#focus(empty === -1 ? 0 : empty);
	}

	/** Accessible name of the cell at `index`, using `cellLabel` when provided. */
	protected cellAriaLabel(index: number): string {
		return this.cellLabel()?.(index + 1) ?? `${this.ariaCellLabel()} ${index + 1}`;
	}

	writeValue(value: unknown): void {
		this.#value.set(toCode(value, this.mode(), this.length()));
	}

	/** Handles typing into a cell: keep the last valid char, advance focus, and emit. */
	protected onInput(index: number, event: Event): void {
		const target = event.target as HTMLInputElement;
		const step = typeInCell(this.chars(), index, target.value, this.mode(), this.length());

		target.value = step.chars[index];
		this.#apply(step);
	}

	/** Handles navigation / deletion keys. */
	protected onKeydown(index: number, event: KeyboardEvent): void {
		const step = pressInCell(this.chars(), index, event.key, this.length());

		if (step) {
			this.#apply(step);
			event.preventDefault();
		}
	}

	/** Distributes a pasted code across the cells starting at the current one. */
	protected onPaste(index: number, event: ClipboardEvent): void {
		event.preventDefault();
		const pasted = sanitizeCode(event.clipboardData?.getData('text') ?? '', this.mode());
		if (!pasted) {
			return;
		}

		this.#apply(distributeCode(this.chars(), index, pasted, this.length()));
	}

	/** Commits the cells a step changed and moves the focus where it says. */
	#apply({ chars, focus }: Partial<OtpStep>): void {
		if (chars) {
			this.#commit(chars.join(''));
		}
		if (focus !== undefined) {
			this.#focus(focus);
		}
	}

	/** Selects the cell content on focus for quick overwrite. */
	protected select(index: number): void {
		this._cells()[index]?.nativeElement.select();
	}

	/** Marks the field as touched when focus leaves the whole group. */
	protected onFocusOut(event: FocusEvent): void {
		const next = event.relatedTarget as Node | null;
		const group = event.currentTarget as HTMLElement;
		if (!next || !group.contains(next)) {
			this.onTouched();
		}
	}

	/** Stores, propagates and (when full) signals completion. */
	#commit(value: string): void {
		const next = value.slice(0, this.length());
		this.#value.set(next);
		this.onChange?.(next);
		this.valueChange.emit(next);
		if (next.length === this.length()) {
			this.completed.emit(next);
		}
	}

	/** Moves focus to the cell at `index`, if it exists. */
	#focus(index: number): void {
		this._cells()[index]?.nativeElement.focus();
	}
}
