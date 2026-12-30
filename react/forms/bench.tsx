/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { ReactNode } from 'react';
import { dropdownAnchorOf } from '../../projects/forms/src/lib/select/inline-options';
import { selectConfigDefaults } from '../../projects/forms/src/lib/select/engine/lib/services/select-config';
import { PanelGeometry } from '../../projects/forms/src/lib/select/engine/lib/select-panel/panel-geometry';
import { settle } from '../bench/act';
import { ElementRef } from '../bench/core';
import { groupOf } from '../bench/forms';
import type { Glue } from '../bench/stand-in';
import { HubFileUploaderProvider, HubSelectConfigProvider } from './src/index';
import { SelectEngine } from './src/select/engine';
import { SelectPanel } from './src/select/panel';

/** A template is a function that paints. An element is what it paints. */
const painted = (content: any): ReactNode => (typeof content === 'function' ? content({}) : content);

/** A slot that takes several elements, one after another. */
const inOrder =
	(name: string): Glue['fill'] =>
	(props, content) => {
		const before = props[name];
		props[name] = before ? [before, painted(content)].map((one, key) => <span key={key}>{one}</span>) : painted(content);
	};

const field: Glue = { states: true };
const container: Glue = {
	props: ({ groupName, ...props }, { formGroup }, around) => {
		const group = props['group'] ?? formGroup ?? (groupName ? around?.get(groupName) : around);
		return group ? { ...props, group: groupOf(group) } : props;
	}
};

/** Does to the field what a drag of the browser does, with the event that the test has made. */
const drag =
	(type: string) =>
	({ element }: HTMLElement & { element: HTMLElement }, given: DragEvent) =>
		element
			.querySelector('.hub-file-input__frame')!
			.dispatchEvent(
				Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer: given.dataTransfer })
			);

/** Picks files as the dialog of the browser does. They cannot be put in the input, so the input tells those of the test. */
function pick({ element }: { element: HTMLElement }, { target }: { target: { files: File[]; value: string } }): void {
	const native = element.querySelector<HTMLInputElement>('.hub-file-input__native')!;
	Object.defineProperties(native, {
		files: { configurable: true, get: () => target.files },
		value: { configurable: true, get: () => target.value, set: (value) => (target.value = value) }
	});
	native.dispatchEvent(new Event('change', { bubbles: true }));
	delete (native as Partial<HTMLInputElement>).files;
	delete (native as Partial<HTMLInputElement>).value;
}

/** The directives that mark a template of the select, by the end of the prop that takes its place. */
const TEMPLATES = {
	Option: ['HubSelectOptionDirective', 'NgOptionTemplateDirective'],
	Optgroup: ['HubSelectOptgroupDirective', 'NgOptgroupTemplateDirective'],
	Label: ['HubSelectLabelDirective', 'NgLabelTemplateDirective'],
	MultiLabel: ['HubSelectMultiLabelDirective', 'NgMultiLabelTemplateDirective'],
	Header: ['HubSelectHeaderDirective', 'NgHeaderTemplateDirective'],
	Footer: ['HubSelectFooterDirective', 'NgFooterTemplateDirective'],
	NotFound: ['HubSelectNotFoundDirective', 'NgNotFoundTemplateDirective'],
	TypeToSearch: ['HubSelectTypeToSearchDirective', 'NgTypeToSearchTemplateDirective'],
	LoadingText: ['HubSelectLoadingTextDirective', 'NgLoadingTextTemplateDirective'],
	LoadingSpinner: ['HubSelectLoadingSpinnerDirective', 'NgLoadingSpinnerTemplateDirective'],
	Tag: ['HubSelectTagDirective', 'NgTagTemplateDirective'],
	ClearButton: ['HubSelectClearButtonDirective', 'NgClearButtonTemplateDirective'],
	Placeholder: ['NgPlaceholderTemplateDirective']
};
const HUB_FIRST = /^Hub/;
const templates = Object.fromEntries(
	Object.entries(TEMPLATES).flatMap(([end, names]) =>
		names.map((name): [string, Glue] => [
			name,
			{
				/* With both, the one of the house counts, whatever their order. */
				fill: (props, content) => {
					const prop = `render${end}`;
					if (!props[prop] || HUB_FIRST.test(name)) props[prop] = content;
				}
			}
		])
	)
);

const CONFIG = [
	...Object.keys(selectConfigDefaults),
	...['placeholder', 'appendTo', 'bindValue', 'bindLabel', 'clearSearchOnAdd', 'deselectOnClick']
];
const selectConfig: Glue = {
	create: () => ({ ...selectConfigDefaults }),
	provider: ([config], children) => (
		<HubSelectConfigProvider
			{...Object.fromEntries(CONFIG.filter((name) => name in config).map((name) => [name, config[name]]))}
		>
			{children}
		</HubSelectConfigProvider>
	)
};

const glue: Record<string, Glue> = {
	...templates,
	HubSelectComponent: {
		...field,
		instance: ({ element }) => ({
			_dropdownAnchor: () => dropdownAnchorOf(element, element.querySelector('.hub-select__group'))
		})
	},
	HubSelectEngineComponent: {
		react: SelectEngine,
		props: (props) => props,
		holds: true,
		instance: (handle, props, assign) => ({
			searchInput: () => new ElementRef(handle.input),
			clearButton: () => handle.clear && new ElementRef(handle.clear),
			isOpen: Object.assign(() => handle.isOpen(), { set: (value: boolean) => settle(() => handle.isOpen.set(value)) }),
			typeahead: () => props['typeahead'],
			notFoundText: () => props['notFoundText'] ?? handle.config.notFoundText,
			fixedPlaceholder: () => ('fixedPlaceholder' in props ? props['fixedPlaceholder'] : handle.config.fixedPlaceholder),
			/* Angular calls these by itself, and some tests do it by hand. */
			ngOnInit: () => handle._handleKeyPresses(),
			ngOnChanges: (changes: Record<string, { currentValue: any }>) =>
				Object.entries(changes).forEach(([name, { currentValue }]) => assign(name, currentValue)),
			setDisabledState: (value: boolean) => assign('readonly', value),
			...Object.fromEntries(
				Object.keys(TEMPLATES).map((end) => [
					`${end[0].toLowerCase()}${end.slice(1)}Template`,
					() => props[`render${end}`]
				])
			)
		})
	},
	HubSelectPanelComponent: { react: SelectPanel, props: (props) => props, holds: true },
	SelectPanelService: { create: () => new PanelGeometry() },
	HubSelectSuffixDirective: {
		fill: (props, content) => void (props['appendContent'] ??= painted(content))
	},
	provideSelectEngine: { value: () => [] },
	HubSelectConfig: selectConfig,
	NgSelectConfig: selectConfig,
	HubTextareaComponent: field,
	HubInputComponent: field,
	HubFileInputComponent: {
		...field,
		instance: (handle) => ({
			isDragging: () => !!handle.element.querySelector('.hub-file-input__frame--dragover'),
			/* What it finds by itself, which it says to a screen reader once it has lost the focus. */
			get errors() {
				return handle.element.querySelector('.hub-file-input__native[aria-invalid="true"]') ? { required: true } : null;
			},
			handleBlur: () => handle.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true })),
			handleDrop: (event: DragEvent) => drag('drop')(handle, event),
			handleDragEnter: (event: DragEvent) => drag('dragenter')(handle, event),
			handleNativeChange: (event: any) => pick(handle, event)
		})
	},
	HubFileIconDirective: { fill: (props, content) => void (props['renderIcon'] = content) },
	HubFilePreviewDirective: { fill: (props, content) => void (props['renderPreview'] = content) },
	HubFileDropzoneNoticeDirective: { fill: (props, content) => void (props['dropzoneNotice'] = painted(content)) },
	HUB_FILE_UPLOADER: {
		provider: ([uploader], children) => <HubFileUploaderProvider uploader={uploader}>{children}</HubFileUploaderProvider>
	},
	HubSliderComponent: field,
	HubSegmentedComponent: field,
	HubOtpInputComponent: field,
	HubTimepickerComponent: field,
	HubDatepickerComponent: { states: 'own' },
	HubFormComponent: container,
	HubFieldsetComponent: { ...container, slots: { 'hub-legend': 'legend' } },
	HubFormTextDirective: { fill: (props, content) => void (props['formText'] = painted(content)) },
	HubLegendDirective: { fill: (props, content) => void (props['legend'] = painted(content)) },
	HubPrependDirective: { fill: inOrder('prependContent') },
	HubAppendDirective: { fill: inOrder('appendContent') },
	HubInputPrefixDirective: { fill: inOrder('prefixContent') },
	HubInputSuffixDirective: { fill: inOrder('suffixContent') },
	HubSegmentedOptionDirective: { fill: (props, content) => void (props['renderOption'] = content) },
	HubValidationErrorDirective: {
		fill: (props, content, { key }) => {
			props['renderErrors'] = { ...props['renderErrors'], [key]: content };
		}
	}
};
export default glue;
