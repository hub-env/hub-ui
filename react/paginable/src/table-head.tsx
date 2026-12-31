/** The cells of the header and filter rows of a table. */
import { useContext, useRef, type ReactNode } from 'react';
import { hubClassNames, hubGet, useHubEvent, useHubLayoutEffect, useHubUnwrapAsync } from 'react-hub-ui-utils';
import {
	handleWidth,
	handleWidthText,
	isColumnResizable,
	maxColumnWidth,
	minColumnWidth,
	cellWidth,
	type DragWidth
} from '../../../projects/paginable/src/lib/components/table/column-width';
import {
	ariaSort,
	filterOption,
	headerName,
	sortIconClass,
	TABLE_SORT_DIRECTIONS
} from '../../../projects/paginable/src/lib/components/table/table-logic';
import type { PaginableTableOrdination } from '../../../projects/paginable/src/lib/interfaces/paginable-table-ordination';
import type { MenuFilterValue } from '../../../projects/paginable/src/lib/interfaces/column-filter-event';
import { HubDropdown, type HubDropdownHandle } from './dropdown';
import type { PaginableTableHeader } from './interfaces';
import { MenuFilter } from './menu-filter';
import { HubPaginableTableRangeInput, type HubPaginableRange } from './range-input';
import type { HubTableFilterContext, HubTableHeaderContext } from './table-types';
import { HUB_TABLE_TOOLTIP_ADAPTER } from './table-tooltip';

/** A label of the table, with the values of its placeholders. */
export type TableText = (key: string, params?: Record<string, unknown>) => string;

/** The classes a column gives to each of its cells. */
export const columnClasses = (header: PaginableTableHeader, aligned = false) => [
	header.sticky === 'start' && 'sticky-start',
	header.sticky === 'end' && 'sticky-end',
	aligned && header.align === 'start' && 'text-start',
	aligned && header.align === 'end' && 'text-end',
	aligned && header.align === 'center' && 'text-center'
];

/** The title of a column, which may arrive later. */
export function ColumnTitle({ header }: { /** The column. */ header: PaginableTableHeader }) {
	return <>{useHubUnwrapAsync(header.title ?? '')}</>;
}

/** What the resize handle of a column does. */
export interface ColumnResizeHandlers {
	start(header: PaginableTableHeader, event: PointerEvent): void;
	move(event: PointerEvent): void;
	end(event: PointerEvent): void;
	key(header: PaginableTableHeader, event: KeyboardEvent): void;
	focus(header: PaginableTableHeader, width: number): void;
}

const HANDLE_EVENTS = [
	'pointerdown',
	'pointermove',
	'pointerup',
	'pointercancel',
	'lostpointercapture',
	'click',
	'focus',
	'keydown'
];

/** Props of {@link HeaderCell}. */
export interface HeaderCellProps {
	/** The column. */
	header: PaginableTableHeader;
	/** Whether the table is drawn as cards. */
	cards: boolean;
	/** Whether the filters are unfolded in cards. */
	filtersOpen: boolean;
	/** Order in force. */
	ordination: PaginableTableOrdination | undefined;
	/** Whether the table is disabled. */
	disabled: boolean;
	/** Orders by the column. */
	onSort: (header: PaginableTableHeader) => void;
	/** Content of the cell, instead of its title. */
	render?: (context: HubTableHeaderContext) => ReactNode;
	/** Value of the menu filter of the column. */
	menuValue: MenuFilterValue | null | undefined;
	/** Writes the menu filter. */
	onMenuValue: (value: MenuFilterValue | null) => void;
	/** Called when the menu of the column opens. */
	onMenuOpen: (dropdown: HubDropdownHandle) => void;
	/** Label of the table. */
	t: TableText;
	/** Whether columns are resizable unless they say otherwise. */
	resizableColumns: boolean;
	/** Width being dragged. */
	dragging: DragWidth | null;
	/** Widths measured for the columns the browser sizes. */
	measured: Record<string, number>;
	/** What the resize handle does. */
	resize: ColumnResizeHandlers;
}

/** Props of {@link ResizeHandle}. */
interface ResizeHandleProps {
	header: PaginableTableHeader;
	active: boolean;
	width: number | null;
	label: string;
	resize: ColumnResizeHandlers;
}

/**
 * The separator that sizes a column. It listens to the element itself: a click or a key on it must
 * not reach the header cell, and the gestures need the handle as `currentTarget`.
 */
function ResizeHandle({ header, active, width, label, resize }: ResizeHandleProps) {
	const element = useRef<HTMLSpanElement>(null);
	const listen = useHubEvent((event: Event) => {
		if (event.type === 'pointerdown') resize.start(header, event as PointerEvent);
		else if (event.type === 'pointermove') resize.move(event as PointerEvent);
		else if (event.type === 'keydown') resize.key(header, event as KeyboardEvent);
		else if (event.type === 'click') event.stopPropagation();
		else if (event.type === 'focus') resize.focus(header, Math.round(cellWidth(event.currentTarget)));
		else resize.end(event as PointerEvent);
	});

	useHubLayoutEffect(() => {
		const handle = element.current!;
		for (const type of HANDLE_EVENTS) handle.addEventListener(type, listen);
		return () => {
			for (const type of HANDLE_EVENTS) handle.removeEventListener(type, listen);
		};
	}, [listen]);

	return (
		<span
			ref={element}
			className={hubClassNames('hub-table__resize-handle', active && 'hub-table__resize-handle--active')}
			role="separator"
			aria-orientation="vertical"
			tabIndex={0}
			aria-label={label}
			aria-valuenow={width ?? undefined}
			aria-valuemin={minColumnWidth(header)}
			aria-valuemax={maxColumnWidth(header) ?? undefined}
			aria-valuetext={handleWidthText(width) ?? undefined}
		/>
	);
}

/** The header cell of one column, with its sort button, filter menu and resize handle. */
export function HeaderCell({
	header,
	cards,
	filtersOpen,
	ordination,
	onSort,
	disabled,
	render,
	menuValue,
	onMenuValue,
	onMenuOpen,
	t,
	resizableColumns,
	dragging,
	measured,
	resize
}: HeaderCellProps) {
	const title = useHubUnwrapAsync(header.title ?? header.property);
	const column = headerName(header, header.title ? title : header.title);
	const menu = header.filter?.mode === 'menu';
	const dropdown = useRef<HubDropdownHandle>(null);
	const rules = menuValue?.rules;
	const menuLabel = t('FILTER_BY', { column });
	const resizable = isColumnResizable(header, resizableColumns);
	const width = resizable ? handleWidth(header, dragging, measured) : null;

	const content = render ? (
		render({ header, property: hubGet(header, header.property) })
	) : (
		<>
			{!!header.icon && <i className={`hub-table__header-icon ${header.icon}`} aria-hidden="true" />}
			<div
				className={hubClassNames(
					'hub-table__header-title',
					header.align === 'start' && 'me-auto',
					header.align === 'end' && 'ms-auto',
					header.align === 'center' && 'mx-auto'
				)}
			>
				{!!header.title && <span className="hub-table__header-title-text text-wrap">{title}</span>}
			</div>
		</>
	);

	return (
		<th
			className={hubClassNames(
				'hub-table__header-cell',
				(cards ? !filtersOpen || !menu : !header.sortable && !menu) && 'hub-table__header-cell--plain',
				...columnClasses(header, true)
			)}
			role={cards ? 'columnheader' : undefined}
			scope="col"
			aria-sort={ariaSort(header, ordination) ?? undefined}
			data-col={header.property}
		>
			<div className="hub-table__header-cell-content d-flex flex-nowrap align-items-center justify-content-between gap-2">
				{content}
				{(header.sortable || menu) && (
					<div className="hub-table__header-cell-actions d-flex gap-2 ms-auto align-items-center">
						{header.sortable && !cards && (
							<button
								className="hub-table__sort-btn"
								type="button"
								aria-label={t('SORT_BY', { column })}
								onClick={() => onSort(header)}
								disabled={disabled}
							>
								<i
									className={hubClassNames(
										'hub-table__sort-icon hub-table__icon',
										sortIconClass(ordination, header.property)
									)}
									aria-hidden="true"
								/>
							</button>
						)}
						{menu && (
							<HubDropdown
								ref={dropdown}
								onOpen={() => onMenuOpen(dropdown.current!)}
								className="hub-table__filter-dropdown"
								toggleLabel={rules?.length ? `${menuLabel} (${rules.length})` : menuLabel}
								button={
									<div
										className={hubClassNames(
											'hub-table__filter-button button',
											!!rules?.length && 'hub-table__filter-button--active'
										)}
									>
										<i
											className="hub-table__filter-button-icon hub-table__icon hub-table__icon--filter"
											aria-hidden="true"
										/>
										{!!rules?.length && <span className="hub-table__filter-count">{rules.length}</span>}
									</div>
								}
								content={
									<MenuFilter
										className="hub-table__filter-dropdown-content content"
										header={header}
										value={menuValue ?? null}
										onValueChange={onMenuValue}
										onClose={() => dropdown.current?.closeDropdown()}
									/>
								}
							/>
						)}
					</div>
				)}
			</div>
			{resizable && (
				<ResizeHandle
					header={header}
					active={dragging?.property === header.property}
					width={width}
					label={t('RESIZE_COLUMN', { column })}
					resize={resize}
				/>
			)}
		</th>
	);
}

/** Props of {@link FilterCell}. */
export interface FilterCellProps {
	/** The column. */
	header: PaginableTableHeader;
	/** Whether the table is drawn as cards. */
	cards: boolean;
	/** Whether the filter narrows the records. */
	active: boolean;
	/** Whether the column has a field in the form. */
	present: boolean;
	/** What the filter holds. */
	value: any;
	/** Writes the filter. */
	onValueChange: (value: unknown) => void;
	/** Content of the cell, instead of the built-in field. */
	render?: (context: HubTableFilterContext) => ReactNode;
	/** Whether the table is disabled. */
	disabled: boolean;
	/** Label of the table. */
	t: TableText;
}

/** The cell of one column in the filter row. */
export function FilterCell({ header, cards, active, present, value, onValueChange, render, t, disabled }: FilterCellProps) {
	const filtered = present && header.filter && header.filter.mode !== 'menu';
	return (
		<th
			className={hubClassNames(
				'hub-table__filter-cell',
				...columnClasses(header),
				active && 'hub-table__filter-cell--active'
			)}
			role={cards ? 'cell' : undefined}
			data-col={header.property}
		>
			{filtered && (
				<>
					{cards && !!header.title && (
						/* In cards the column title is no longer above its filter, so the field shows it. */
						<span className="hub-table__filter-label" aria-hidden="true">
							<ColumnTitle header={header} />
						</span>
					)}
					{render ? (
						render({ header, value, onValueChange })
					) : (
						<FilterField header={header} value={value} onValueChange={onValueChange} t={t} disabled={disabled} />
					)}
				</>
			)}
		</th>
	);
}

const SELECT = 'hub-table__filter-control hub-table__filter-control--select';

/** The built-in field of a column filter, by its type. */
function FilterField({
	header,
	value,
	onValueChange,
	t,
	disabled
}: Pick<FilterCellProps, 'header' | 'value' | 'onValueChange' | 't' | 'disabled'>) {
	const filter = header.filter as any;
	const title = useHubUnwrapAsync(header.title ?? '');
	const options = useHubUnwrapAsync<any>(filter.type === 'dropdown' ? filter.options : null);
	const tooltips = useContext(HUB_TABLE_TOOLTIP_ADAPTER);
	const column = headerName(header, title);
	const label = t('FILTER_BY', { column });
	const chosen = value === null || value === undefined ? '' : String(value);

	switch (filter.type) {
		case 'dropdown':
			return (
				<select
					className={SELECT}
					aria-label={label}
					disabled={disabled}
					value={chosen}
					/* A select with nothing chosen and no placeholder shows nothing; React would pick the first option. */
					ref={(select) => {
						if (select && chosen === '' && !filter.placeholder) select.selectedIndex = -1;
					}}
					onChange={({ target }) => onValueChange(target.value === '' ? null : target.value)}
				>
					{!!filter.placeholder && <option value="">{filter.placeholder}</option>}
					{(options ?? []).map((option: any, index: number) => {
						const { value: key, label: text } = filterOption(option, filter);
						return (
							<option key={index} value={String(key)}>
								{text}
							</option>
						);
					})}
				</select>
			);
		case 'number-range':
		case 'date-range':
			return (
				<HUB_TABLE_TOOLTIP_ADAPTER.Provider value={tooltips}>
					<HubPaginableTableRangeInput
						type={filter.type === 'number-range' ? 'number' : 'date'}
						label={column}
						value={value as HubPaginableRange | null}
						onValueChange={onValueChange}
						disabled={disabled}
					/>
				</HUB_TABLE_TOOLTIP_ADAPTER.Provider>
			);
		case 'boolean':
			return (
				<select
					className={SELECT}
					aria-label={label}
					disabled={disabled}
					value={chosen}
					onChange={({ target }) => onValueChange(target.value === '' ? null : target.value === 'true')}
				>
					<option value="">{filter.placeholder ?? t('SELECT_ONE')}</option>
					<option value="true">{filter.trueLabel ?? t('TRUE')}</option>
					<option value="false">{filter.falseLabel ?? t('FALSE')}</option>
				</select>
			);
		default: {
			const checkbox = filter.type === 'checkbox';
			return (
				<input
					type={filter.type}
					className="hub-table__filter-control"
					placeholder={filter.placeholder || ''}
					aria-label={label}
					disabled={disabled}
					/* A number is given as one, so that React leaves «1.0» alone while it is being typed. */
					{...(checkbox ? { checked: !!value } : { value: filter.type === 'number' ? (value ?? '') : chosen })}
					onChange={({ target }) => {
						if (checkbox) return onValueChange(target.checked);
						if (filter.type !== 'number') return onValueChange(target.value);
						onValueChange(target.value === '' ? null : parseFloat(target.value));
					}}
				/>
			);
		}
	}
}

/** The two options of the sort select for one column. */
export function SortOptions({
	header,
	t
}: {
	/** The column. */ header: PaginableTableHeader;
	/** Label of the table. */ t: (key: string) => string;
}) {
	const title = useHubUnwrapAsync(header.title ?? '');
	const column = headerName(header, title);
	return (
		<>
			{TABLE_SORT_DIRECTIONS.map((direction) => (
				<option key={direction.value} value={`${header.property}:${direction.value}`}>
					{` ${direction.arrow} ${column} (${t(direction.label)}) `.trim()}
				</option>
			))}
		</>
	);
}
