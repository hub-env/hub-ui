import { ViewContainerRef } from '@angular/core';
import { HubInputComponent } from '../components/input/input.component';
import { HubSelectComponent } from '../select/select.component';
import { controlLabelOf, type HubFormControlConfig, type HubFormControlHandle } from './form-control-config';

export type { HubFormControlConfig, HubFormControlHandle, HubFormControlOption } from './form-control-config';

/** Adapter that renders primitive controls with the ng-hub-ui-forms components. */
export interface HubFormControlAdapter {
	create(container: ViewContainerRef, config: HubFormControlConfig): HubFormControlHandle;
}

/**
 * A control the adapter creates is embedded, not stacked.
 *
 * Field hosts carry `margin-bottom: var(--hub-field-stack-gap)` so that fields written one
 * under another in a form breathe. A control created *into another component's chrome* —
 * a table's search group, a paginator's row — is not in that list and never was: the gap
 * made the group taller than the field, so anything stretching beside it came out taller
 * too. A table's search button overshot its own field by exactly that margin.
 *
 * Zeroed on the host through the token the family already exposes, so nothing has to write
 * a rule that reaches into the control — and so every library that wires this adapter gets
 * it, rather than each one discovering it separately.
 */
function markEmbedded(element: HTMLElement): void {
	element.style.setProperty('--hub-field-stack-gap', '0');
}

/**
 * Names the control, out of whichever of the two the host supplied.
 *
 * @param ref - The created control's component reference.
 * @param config - What the host asked for.
 */
function applyName(ref: { setInput(name: string, value: unknown): void }, config: HubFormControlConfig): void {
	const name = controlLabelOf(config);

	if (!name) {
		return;
	}

	ref.setInput('label', name.label);
	ref.setInput('labelType', name.labelType);
}

/**
 * Ready-made {@link HubFormControlAdapter} backed by `HubInputComponent` /
 * `HubSelectComponent`.
 *
 * Wire it into any ng-hub-ui primitive that exposes an optional form-controls
 * token, e.g. `provideHubPaginableFormControls(hubFormControlAdapter)`. The host
 * library keeps **zero hard dependency** on `ng-hub-ui-forms`; only an app that
 * opts in pulls these components.
 *
 * Requires `provideHubForms()` (or the default config) to be available in the
 * environment so the field components can resolve their configuration.
 */

export const hubFormControlAdapter: HubFormControlAdapter = {
	create(container: ViewContainerRef, config: HubFormControlConfig): HubFormControlHandle {
		if (config.kind === 'select') {
			const ref = container.createComponent(HubSelectComponent);
			markEmbedded(ref.location.nativeElement as HTMLElement);
			applyName(ref, config);
			ref.setInput(
				'items',
				(config.options ?? []).map((option) => ({ ...option }))
			);
			ref.setInput('bindLabel', 'label');
			ref.setInput('bindValue', 'value');
			ref.setInput('clearable', config.clearable ?? false);
			ref.setInput('searchable', config.searchable ?? false);
			if (config.autoOpen) {
				ref.setInput('autoOpen', true);
			}
			if (config.searchTerm) {
				ref.setInput('initialSearchTerm', config.searchTerm);
			}
			if (config.placeholder) {
				ref.setInput('placeholder', config.placeholder);
			}
			if (config.cssClass) {
				ref.setInput('classlist', config.cssClass);
			}
			ref.instance.writeValue(config.value);
			const subscription = ref.instance.valueChange.subscribe((value: unknown) => config.onValueChange(value));
			ref.changeDetectorRef.detectChanges();

			return {
				setValue: (value) => ref.instance.writeValue(value as never),
				destroy: () => {
					subscription.unsubscribe();
					ref.destroy();
				}
			};
		}

		const ref = container.createComponent(HubInputComponent);
		markEmbedded(ref.location.nativeElement as HTMLElement);
		applyName(ref, config);
		ref.setInput('type', config.type ?? 'text');
		if (config.placeholder) {
			ref.setInput('placeholder', config.placeholder);
		}
		if (config.cssClass) {
			ref.setInput('classlist', config.cssClass);
		}
		ref.instance.writeValue(config.value as never);
		const subscription = ref.instance.valueChange.subscribe((value: unknown) => config.onValueChange(value));
		ref.changeDetectorRef.detectChanges();

		return {
			setValue: (value) => ref.instance.writeValue(value as never),
			destroy: () => {
				subscription.unsubscribe();
				ref.destroy();
			}
		};
	}
};
