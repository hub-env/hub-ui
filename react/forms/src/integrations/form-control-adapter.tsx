import type { CSSProperties } from 'react';
import { hubOutlet } from 'react-hub-ui-utils';
import {
	controlLabelOf,
	type HubFormControlConfig,
	type HubFormControlHandle
} from '../../../../projects/forms/src/lib/integrations/form-control-config';
import { HubInput, type HubInputProps } from '../components/input';
import { HubSelect } from '../select/select';

export type {
	HubFormControlConfig,
	HubFormControlHandle,
	HubFormControlOption
} from '../../../../projects/forms/src/lib/integrations/form-control-config';

/** Draws the controls that another library describes. */
export interface HubFormControlAdapter {
	/** Creates one control inside `container`, which has to be left empty. */
	create(container: Element, config: HubFormControlConfig): HubFormControlHandle;
}

/** A control inside the bar of a table is not one of a list of fields, so it leaves no gap under it. */
const EMBEDDED = { '--hub-field-stack-gap': '0' } as CSSProperties;

/**
 * Draws the controls of a library that knows nothing of this one with `HubInput` and `HubSelect`,
 * for example the ones of a table:
 *
 * ```tsx
 * <HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>…</HubPaginableFormControlsProvider>
 * ```
 */
export const hubFormControlAdapter: HubFormControlAdapter = {
	create(container, config) {
		let value = config.value;
		const { kind, type = 'text', options, placeholder, cssClass } = config;
		const put = (next: unknown) => {
			value = next;
			entry.update(paint());
		};
		const paint = () => {
			const shared = {
				...controlLabelOf(config),
				...(placeholder && { placeholder }),
				...(cssClass && { classlist: cssClass }),
				style: EMBEDDED,
				value: value ?? null,
				onValueChange: (next: unknown) => {
					put(next);
					config.onValueChange(next);
				}
			};
			return kind === 'select' ? (
				<HubSelect
					{...shared}
					items={[...(options ?? [])]}
					bindLabel="label"
					bindValue="value"
					clearable={config.clearable ?? false}
					searchable={config.searchable ?? false}
					autoOpen={config.autoOpen}
					initialSearchTerm={config.searchTerm}
				/>
			) : (
				<HubInput {...({ ...shared, type } as HubInputProps)} />
			);
		};
		const entry = hubOutlet().open(paint(), container);
		return { setValue: put, destroy: () => entry.close() };
	}
};
