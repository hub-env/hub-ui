import {
	forwardRef,
	memo,
	useContext,
	useImperativeHandle,
	useMemo,
	useReducer,
	useRef,
	useState,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { createPortal } from 'react-dom';
import { HubHost, hubClassNames, useHubId, useHubLayoutEffect, useHubOverlay } from 'react-hub-ui-utils';
import {
	mergeClassValues,
	type ClassValue
} from '../../../../projects/forms/src/lib/select/engine/lib/select-panel/panel-classes';
import type { DeclaredOption } from '../../../../projects/forms/src/lib/select/engine/lib/select-engine/select-core';
import type { SelectEngineOption } from '../../../../projects/forms/src/lib/select/engine/lib/types/select-engine.types';
import { isSameOption, SelectBehaviour, type SelectOptions } from './behaviour';
import { HUB_SELECT_CONFIG } from './config';
import { OptionListContext, writtenOptions, type OptionList } from './option';
import { SelectPanel, type PanelBehaviour } from './panel';

/** An option as the select keeps it, with its state. */
export type HubSelectItem = SelectEngineOption;

/** What `renderOption` and `renderOptgroup` get. */
export interface HubSelectOptionContext {
	/** The item, as it was given. */
	item: any;
	/** The item with its state: `selected`, `disabled`, `label`… */
	item$: HubSelectItem;
	/** Its place in the list, without counting the groups. */
	index: number | null | undefined;
	/** What is being searched for. */
	searchTerm: string | null;
}

/** What `renderLabel` gets. */
export interface HubSelectLabelContext {
	/** The item picked, as it was given. */
	item: any;
	/** Its text. */
	label: string | undefined;
	/** Takes an item out of the value. */
	clear: (item: any) => void;
}

/** What `renderMultiLabel` gets. */
export interface HubSelectMultiLabelContext {
	/** The items picked, as they were given. */
	items: any[];
	/** Takes an item out of the value. */
	clear: (item: any) => void;
}

/** What the templates that go with a search get. */
export interface HubSelectSearchContext {
	/** What is being searched for. */
	searchTerm: string | null;
}

/** Ways to paint the parts of the select. What is left out keeps its usual look. */
export interface HubSelectTemplates {
	/** Paints an option of the list. */
	renderOption?: (context: HubSelectOptionContext) => ReactNode;
	/** Paints the head of a group of options. */
	renderOptgroup?: (context: HubSelectOptionContext) => ReactNode;
	/** Paints what is picked, inside the closed control. With several, each one. */
	renderLabel?: (context: HubSelectLabelContext) => ReactNode;
	/** Paints everything that is picked at once, instead of one by one. Only with `multiple`. */
	renderMultiLabel?: (context: HubSelectMultiLabelContext) => ReactNode;
	/** Paints something fixed over the options. */
	renderHeader?: (context: HubSelectSearchContext) => ReactNode;
	/** Paints something fixed under the options. */
	renderFooter?: (context: HubSelectSearchContext) => ReactNode;
	/** Paints the message that nothing has been found. */
	renderNotFound?: (context: HubSelectSearchContext) => ReactNode;
	/** Paints the message that asks for something to search for. Only with `typeahead`. */
	renderTypeToSearch?: () => ReactNode;
	/** Paints the message of an empty list that is loading. */
	renderLoadingText?: (context: HubSelectSearchContext) => ReactNode;
	/** Paints the mark of the control while it loads. */
	renderLoadingSpinner?: () => ReactNode;
	/** Paints the row that adds what has been typed. Only with `addTag`. */
	renderTag?: (context: HubSelectSearchContext) => ReactNode;
	/** Paints the inside of the button that empties the select. */
	renderClearButton?: () => ReactNode;
}

export interface SelectEngineProps extends SelectOptions, HubSelectTemplates {
	addTagText?: string;
	autoFocus?: boolean;
	children?: ReactNode;
	className?: string;
	fixedPlaceholder?: boolean;
	/** Identifier of the control, for whoever looks for it on the page. */
	id?: string;
	inputAttrs?: Record<string, string>;
	/** Identifier of the text box, for a label. */
	labelForId?: string;
	notFoundText?: string;
	panelClass?: ClassValue | null;
	placeholder?: string;
	renderPlaceholder?: () => ReactNode;
}

/** The message in the place of the options. */
const Message = ({ children }: { children: ReactNode }) => (
	<div className="ng-option ng-option-disabled hub-select__panel-option hub-select__panel-option--disabled">{children}</div>
);

interface RowProps {
	select: SelectBehaviour;
	item: SelectEngineOption;
	render: ((context: HubSelectOptionContext) => ReactNode) | undefined;
	searchTerm: string | null;
	position: number;
	total: number;
	/* The select changes its options in place, so what is seen of them is told apart. */
	label: string | undefined;
	classes: string | undefined;
	isDisabled: boolean;
	isSelected: boolean;
	isMarked: boolean;
}

/** An option of the list, or the head of a group. */
const Row = memo(function Row({ select, item, render, searchTerm, position, total, ...seen }: RowProps) {
	const isGroup = Boolean(item.children);
	return (
		<div
			role={isGroup ? 'group' : 'option'}
			id={item.htmlId}
			className={hubClassNames(
				seen.classes,
				isGroup ? 'ng-optgroup hub-select__panel-optgroup' : 'ng-option hub-select__panel-option',
				seen.isDisabled && 'ng-option-disabled hub-select__panel-option--disabled',
				seen.isSelected && 'ng-option-selected hub-select__panel-option--selected',
				item.parent && 'ng-option-child hub-select__panel-option--child',
				seen.isMarked && 'ng-option-marked hub-select__panel-option--marked'
			)}
			aria-selected={item.selected}
			aria-setsize={total}
			aria-posinset={position || undefined}
			onClick={() => select.hear(() => select.toggleItem(item))}
			onMouseOver={() => select.hear(() => select.onItemHover(item))}
		>
			{render ? (
				render({ item: item.value, item$: item, index: item.index, searchTerm })
			) : (
				<span className="ng-option-label hub-select__panel-option-label">{seen.label}</span>
			)}
		</div>
	);
});

interface PanelProps extends SelectEngineProps {
	select: SelectBehaviour;
	repaint: () => void;
}

/** The open list: the options, and the messages for when there are none. */
function Panel({ select, repaint, ...props }: PanelProps) {
	const { config, searchTerm, itemsList, viewPortItems } = select;
	const panel = useRef<PanelBehaviour>(null);
	useHubLayoutEffect(() => {
		select.panel = panel.current!;
		return () => void (select.panel = undefined);
	}, [select]);

	const { filteredItems: found, markedItem } = itemsList;
	const close = () => select.close();
	return (
		<SelectPanel
			ref={panel}
			className={hubClassNames(
				select.multiple() && 'ng-select-multiple hub-select__control--multiple',
				mergeClassValues(props.className, props.panelClass)
			)}
			header={props.renderHeader && (props.renderHeader({ searchTerm }) ?? null)}
			footer={props.renderFooter && (props.renderFooter({ searchTerm }) ?? null)}
			items={found}
			markedItem={markedItem}
			showAddTag={select.showAddTag}
			bufferAmount={select.bufferAmount()}
			virtualScroll={select.dropdownVirtualScroll()}
			listboxId={select.dropdownId}
			ariaLabelDropdown={config.ariaLabelDropdown}
			outsideClickEvent={config.outsideClickEvent}
			closeOnScroll={config.closeOnScroll}
			overlayRef={select.overlayRef}
			originElement={select.origin}
			selectElement={select.element}
			onAttach={(root) => select.place(root)}
			onUpdate={(items) => {
				select.viewPortItems = items;
				repaint();
			}}
			onScroll={(range) => select.scroll.emit(range)}
			onScrollToEnd={() => select.scrollToEnd.emit()}
			onSideChange={(side) => {
				select.side = side;
				repaint();
			}}
			onOutsideClick={close}
			onOutsideScroll={close}
		>
			{viewPortItems.map((item, index) => (
				<Row
					key={index}
					{...{ select, item, searchTerm }}
					render={item.children ? props.renderOptgroup : props.renderOption}
					/* The first place of an item, as Angular counts it, also for one that is twice in the list. */
					position={found.indexOf(item) + 1}
					total={found.length}
					label={item.label}
					classes={item.classes}
					isDisabled={Boolean(item.disabled)}
					isSelected={Boolean(item.selected)}
					isMarked={item === markedItem}
				/>
			))}
			{select.showAddTag && (
				<div
					className={hubClassNames(
						'ng-option hub-select__panel-option',
						!markedItem && 'ng-option-marked hub-select__panel-option--marked'
					)}
					role="option"
					aria-selected={false}
					onMouseOver={() => select.hear(() => itemsList.unmarkItem())}
					onClick={() => select.hear(() => select.selectTag())}
				>
					{props.renderTag ? (
						props.renderTag({ searchTerm })
					) : (
						<span>
							<span className="ng-tag-label hub-select__panel-tag-label">
								{props.addTagText || config.addTagText}
							</span>
							&quot;{searchTerm}&quot;
						</span>
					)}
				</div>
			)}
			{select.showNoItemsFound() &&
				(props.renderNotFound ? (
					props.renderNotFound({ searchTerm })
				) : (
					<Message>{props.notFoundText ?? config.notFoundText}</Message>
				))}
			{select.showTypeToSearch() &&
				(props.renderTypeToSearch ? props.renderTypeToSearch() : <Message>{config.typeToSearchText}</Message>)}
			{select.loading() &&
				found.length === 0 &&
				(props.renderLoadingText ? props.renderLoadingText({ searchTerm }) : <Message>{config.loadingText}</Message>)}
		</SelectPanel>
	);
}

/** What a screen reader is told while the list is open. */
function statusOf(select: SelectBehaviour, { notFoundText }: SelectEngineProps): string | undefined {
	const { config, itemsList } = select;
	if (!select.isOpen()) return undefined;
	if (select.showNoItemsFound()) return notFoundText ?? config.notFoundText;
	if (select.showTypeToSearch()) return config.typeToSearchText;
	if (select.loading() && itemsList.filteredItems.length === 0) return config.loadingText;
	return itemsList.markedItem?.label;
}

/** What is picked, inside the control. */
function Picked({ select, ...props }: SelectEngineProps & { select: SelectBehaviour }) {
	const { config, selectedItems } = select;
	const clear = (item: any) => select.hear(() => select.clearItem(item));
	if (!selectedItems.length) return null;
	if (select.multiple() && props.renderMultiLabel)
		return <>{props.renderMultiLabel({ items: select.selectedValues, clear })}</>;
	return (
		<>
			{selectedItems.map((item, index) => (
				<div
					key={index}
					className={hubClassNames(
						'ng-value hub-select__value',
						item.disabled && 'ng-value-disabled hub-select__value--disabled'
					)}
				>
					{props.renderLabel ? (
						props.renderLabel({ item: item.value, clear, label: item.label })
					) : (
						<>
							<span
								className="ng-value-icon hub-select__value-remove left"
								role="button"
								tabIndex={0}
								aria-label={`${config.removeText} ${item.label}`}
								onClick={() => select.hear(() => select.unselect(item))}
								onKeyDown={(event) => select.hear(() => select.handleRemoveKeydown(event.nativeEvent, item))}
							>
								×
							</span>
							<span className="ng-value-label hub-select__value-label">{item.label}</span>
						</>
					)}
				</div>
			))}
		</>
	);
}

/** The control of the select and its list, without label or messages. */
export const SelectEngine = forwardRef<SelectBehaviour, SelectEngineProps>(function SelectEngine(props, ref) {
	const { children, className, inputAttrs, labelForId, placeholder } = props;
	const id = useHubId('hub-select');
	const config = useContext(HUB_SELECT_CONFIG);
	const overlays = useHubOverlay();
	const [, repaint] = useReducer((count: number) => count + 1, 0);
	const around = { id, config, overlays, repaint };
	const [select] = useState(() => new SelectBehaviour(props, around, writtenOptions(children)));
	select.receive(props, around);
	useImperativeHandle(ref, () => select, [select]);

	const { declare, storage } = useWrittenOptions(select, repaint);
	useHubLayoutEffect(() => select.mount(), [select]);
	useHubLayoutEffect(() => {
		select.settle();
		declare();
		select.painted();
	});
	useHubLayoutEffect(() => {
		if (props.autoFocus) select.focus();
	}, []);

	const { searchTerm, hasValue } = select;
	const isOpen = Boolean(select.isOpen());
	const isDisabled = select.disabled();
	const state = {
		single: !select.multiple(),
		typeahead: Boolean(select.typeahead()),
		multiple: select.multiple(),
		taggable: Boolean(select.addTag()),
		searchable: select.searchable(),
		clearable: select.clearable(),
		filtered: select.filtered,
		disabled: isDisabled,
		opened: isOpen,
		focused: select.focused
	};
	const states = Object.entries(state).filter(([, is]) => is);
	const onKeyDown = (event: KeyboardEvent<HTMLElement>) => select.hear(() => select.handleKeyDown(event.nativeEvent));
	return (
		<>
			<HubHost
				as="hub-select-engine"
				ref={(element) => void (select.element = element)}
				id={props.id}
				className={mergeClassValues(
					'ng-select hub-select__control',
					...states.map(([name]) => `ng-select-${name} hub-select__control--${name}`),
					select.side && `ng-select-${select.side} hub-select__control--${select.side}`,
					className
				)}
				onKeyDown={onKeyDown}
			>
				<div
					ref={(element) => void (select.box = element)}
					className={hubClassNames(
						'ng-select-container hub-select__box',
						hasValue && 'ng-has-value hub-select__box--has-value'
					)}
					onMouseDown={(event) => select.hear(() => select.handleMousedown(event.nativeEvent))}
					onClick={(event) => select.hear(() => select.handleValueClick(event.nativeEvent))}
				>
					<div className="ng-value-container hub-select__values">
						{((!hasValue && !searchTerm) ||
							(props.fixedPlaceholder === undefined ? config.fixedPlaceholder : props.fixedPlaceholder)) &&
							(props.renderPlaceholder ? (
								props.renderPlaceholder()
							) : (
								<div className="ng-placeholder hub-select__placeholder">
									{placeholder ?? config.placeholder}
								</div>
							))}
						<Picked {...props} select={select} />
						<div className="ng-input hub-select__search">
							<input
								type="text"
								autoCorrect="off"
								autoCapitalize="off"
								autoComplete="off"
								{...inputAttrs}
								ref={(element) => void (select.input = element)}
								id={labelForId}
								role="combobox"
								aria-autocomplete="list"
								aria-activedescendant={isOpen ? select.itemsList.markedItem?.htmlId : undefined}
								aria-controls={isOpen ? select.dropdownId : undefined}
								aria-expanded={isOpen}
								disabled={isDisabled}
								readOnly={!select.searchable() || select.itemsList.maxItemsSelected}
								value={searchTerm || ''}
								onChange={(event) => {
									event.stopPropagation();
									select.hear(() => select.filter(event.target.value));
								}}
								onCompositionStart={() => select.hear(() => select.onCompositionStart())}
								onCompositionEnd={() => select.hear(() => select.onCompositionEnd())}
								onFocus={(event) => select.hear(() => select.onInputFocus(event as unknown as FocusEvent))}
								onBlur={(event) => select.hear(() => select.onInputBlur(event as unknown as FocusEvent))}
							/>
						</div>
					</div>
					{select.loading() &&
						(props.renderLoadingSpinner ? (
							props.renderLoadingSpinner()
						) : (
							<div className="ng-spinner-loader hub-select__spinner" />
						))}
					{select.showClear() && (
						<span
							ref={(element) => void (select.clear = element)}
							className="ng-clear-wrapper hub-select__clear"
							role="button"
							tabIndex={config.tabFocusOnClear ? 0 : -1}
							aria-label={config.clearAllText}
							title={config.clearAllText}
							onClick={() => select.hear(() => select.handleClearClick())}
						>
							{props.renderClearButton ? (
								props.renderClearButton()
							) : (
								<span className="ng-clear hub-select__clear-icon" aria-hidden="true">
									×
								</span>
							)}
						</span>
					)}
					<span className="ng-arrow-wrapper hub-select__arrow-wrapper">
						<span className="ng-arrow hub-select__arrow" />
					</span>
				</div>
				<div
					aria-atomic="true"
					aria-live="polite"
					className="ng-visually-hidden hub-select__visually-hidden"
					role="status"
				>
					{statusOf(select, props)}
				</div>
			</HubHost>
			{select.container && createPortal(<Panel {...props} select={select} repaint={repaint} />, select.container)}
			{storage(children)}
		</>
	);
});

/**
 * The options written as children. They are painted out of the page, so that any component may write
 * them, and read from there in the order they have.
 */
function useWrittenOptions(select: SelectBehaviour, repaint: () => void) {
	const [box, setBox] = useState<HTMLElement | null>(null);
	const written = useRef(new Map<HTMLElement, DeclaredOption>());
	const hasChanged = useRef(false);
	const list = useMemo<OptionList>(() => {
		const change = () => {
			if (!hasChanged.current) repaint();
			hasChanged.current = true;
		};
		return {
			put: (element, option) => {
				if (isSameOption(option, written.current.get(element))) return;
				written.current.set(element, option);
				change();
			},
			remove: (element) => {
				written.current.delete(element);
				change();
			}
		};
	}, [repaint]);
	useHubLayoutEffect(() => setBox(document.createElement('div')), []);
	return {
		/** Gives the select the options that have registered since the last time, all at once. */
		declare: () => {
			if (hasChanged.current) select.declare(inOrder(written.current));
			hasChanged.current = false;
		},
		storage: (children: ReactNode) =>
			box && children
				? createPortal(<OptionListContext.Provider value={list}>{children}</OptionListContext.Provider>, box)
				: null
	};
}

/** The options in the order of the page. */
function inOrder(written: Map<HTMLElement, DeclaredOption>): DeclaredOption[] {
	return [...written]
		.sort(([one], [other]) => (one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
		.map(([, option]) => option);
}
