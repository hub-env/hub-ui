import { ChangeDetectionStrategy, Component, contentChildren, effect, input, model } from '@angular/core';
import { isChipSelected, toggledSetValue } from '../../models/chip-selection';
import { HubChipSelectionMode, HubChipSetApi, HUB_CHIP_SET } from '../../models/chip.types';
import { HubChipComponent } from '../chip/chip.component';

/**
 * Groups `hub-chip` controls into a single-select or multi-select filter set.
 *
 * The set owns the selection: it syncs every projected chip from its {@link value}
 * model and, when a chip toggles, updates that model (deselecting siblings in
 * `single` mode). Chips report their toggles through the {@link HUB_CHIP_SET}
 * contract, so the set never needs to reach into their internals beyond the
 * public `setSelected`/`value` surface.
 */
@Component({
	selector: 'hub-chip-set',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<ng-content></ng-content>',
	styleUrl: './chip-set.component.scss',
	host: {
		class: 'hub-chip-set',
		role: 'group'
	},
	providers: [{ provide: HUB_CHIP_SET, useExisting: HubChipSetComponent }]
})
export class HubChipSetComponent implements HubChipSetApi {
	/** Whether one (`single`) or many (`multiple`) chips can be selected. */
	readonly selectionMode = input<HubChipSelectionMode>('single');

	/**
	 * Two-way selection value. In `single` mode it holds the selected chip's
	 * value (or `undefined`); in `multiple` mode it holds the array of selected
	 * chip values.
	 */
	readonly value = model<unknown>();

	/** The chips projected into the set. */
	private readonly chips = contentChildren(HubChipComponent);

	constructor() {
		// Keep every chip's selected state in sync with the set value.
		effect(() => {
			const current = this.value();
			const mode = this.selectionMode();
			for (const chip of this.chips()) {
				chip.setSelected(isChipSelected(chip.value(), current, mode));
			}
		});
	}

	/**
	 * Records a chip toggle into the {@link value} model. In `single` mode the
	 * value becomes the toggled chip (or `undefined` when it was deselected); in
	 * `multiple` mode the chip's value is added to / removed from the array.
	 */
	notifyToggle(value: unknown, selected: boolean): void {
		this.value.set(toggledSetValue(this.value(), this.selectionMode(), value, selected));
	}
}
