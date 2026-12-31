/** The built-in row of a table and what is drawn inside its cells. */
import { useContext, useRef, type KeyboardEvent, type ReactNode } from 'react';
import {
	HubHost,
	hubClassNames,
	hubGet,
	resolveHubAccent,
	useHubEvent,
	useHubLayoutEffect,
	useHubUnwrapAsync
} from 'react-hub-ui-utils';
import { actionColor, rowActionClasses } from '../../../projects/paginable/src/lib/components/table/table-logic';
import { watchBlankCell } from '../../../projects/paginable/src/lib/directives/blank-cell';
import type { TableRow } from '../../../projects/paginable/src/lib/interfaces/table-row';
import { rowFlag } from '../../../projects/paginable/src/lib/utils/row-flag';
import { HUB_PAGINABLE_ACTIONS, useHubPaginableActions } from './actions';
import { iconGlyph } from './icon';
import type { PaginableActionButton, PaginableTableHeader } from './interfaces';
import { columnClasses, ColumnTitle, type TableText } from './table-head';
import { HubPaginableTableDropdown } from './table-dropdown';
import { useHubTableTooltip } from './table-tooltip';
import type { HubTableCellContext } from './table-types';

/** A text that may arrive later. */
export function AsyncText({ source }: { /** The text. */ source: PaginableActionButton['label'] }) {
	return <>{useHubUnwrapAsync(source ?? '')}</>;
}

/** One built-in button of a row, or nothing on a row that does not offer it. */
function CellButton({
	button,
	row,
	disabled: locked
}: {
	button: PaginableActionButton;
	row: TableRow<any>;
	disabled: boolean;
}) {
	const hidden = useHubUnwrapAsync<unknown>(rowFlag(button.hidden, row));
	const disabled = useHubUnwrapAsync<unknown>(rowFlag(button.disabled, row));
	const tooltip = useHubTableTooltip<HTMLButtonElement>(useHubUnwrapAsync(button.tooltip ?? ''));
	const color = actionColor(button);
	const accent = color === null ? null : resolveHubAccent(color);
	if (hidden) return null;
	const text = button.label ?? button.title;
	return (
		<button
			type="button"
			className={hubClassNames('hub-table__cell-btn', ...rowActionClasses(button))}
			disabled={locked || !!disabled}
			ref={tooltip.ref}
			onClick={(event) => {
				event.stopPropagation();
				(button.handler as ((row: TableRow<any>) => void) | undefined)?.(row);
			}}
			style={accent ? ({ '--hub-table-action-accent': accent } as object) : undefined}
		>
			<div className="hub-table__cell-btn-content d-flex flex-nowrap align-items-center gap-1">
				<HubHost as="ng-hub-ui-icon">{iconGlyph(button.icon)}</HubHost>
				{!!(button.label || button.title) && (
					<span className="hub-table__cell-btn-label">
						<AsyncText source={text} />
					</span>
				)}
			</div>
		</button>
	);
}

/** Props of {@link CellActions}. */
interface CellActionsProps {
	buttons: NonNullable<PaginableTableHeader['buttons']>;
	row: TableRow<any>;
	collapsed: boolean;
	t: TableText;
	disabled: boolean;
}

const CELL_BUTTONS = 'hub-table__cell-buttons d-flex flex-nowrap gap-2 justify-content-end align-items-center';

/** The actions of a row drawn by the adapter, which the element is left to. */
function AdapterActions({ buttons, row, collapsed, t, disabled }: CellActionsProps) {
	const { ref } = useHubPaginableActions<any, HTMLDivElement>(buttons, {
		row: row as never,
		collapsed,
		moreLabel: t('ROW_ACTIONS_MENU'),
		disabled
	});
	return <div className={CELL_BUTTONS} ref={ref} />;
}

/** The actions of a row: the adapter's when there is one, or else the built-in buttons. */
function CellActions(props: CellActionsProps) {
	if (useContext(HUB_PAGINABLE_ACTIONS)) return <AdapterActions {...props} />;
	const { buttons, row, disabled } = props;
	return (
		<div className={CELL_BUTTONS}>
			{buttons.map((button, index) =>
				(button as { buttons?: unknown }).buttons ? (
					<HubPaginableTableDropdown
						key={index}
						options={button as never}
						row={row as never}
						className="hub-table__cell-dropdown d-inline-block"
						disabled={disabled}
					/>
				) : (
					<CellButton key={index} button={button as PaginableActionButton} row={row} disabled={disabled} />
				)
			)}
		</div>
	);
}

/** Props of {@link DataCell}. */
interface DataCellProps {
	header: PaginableTableHeader;
	row: TableRow<any>;
	cards: boolean;
	collapsed: boolean;
	render: ((context: HubTableCellContext) => ReactNode) | undefined;
	t: TableText;
	disabled: boolean;
}

/** The cell of one column in a record. */
function DataCell({ header, row, cards, collapsed, render, t, disabled }: DataCellProps) {
	const cell = useRef<HTMLTableCellElement>(null);
	const titled = cards && !!header.title && !header.buttons && !header.onlyButtons;
	const item: any = row.data;
	const property = hubGet(item, header.property);

	/* On every paint: a new class list from React would drop the mark. */
	useHubLayoutEffect(() => (titled ? watchBlankCell(cell.current!) : undefined));

	let content: ReactNode;
	if (render) content = render({ header, item, row, property });
	else if (header.buttons)
		content = <CellActions buttons={header.buttons} row={row} collapsed={collapsed} t={t} disabled={disabled} />;
	/* Written as text, so that `false` shows and nothing is left out as React would do. */
	else content = <span className="hub-table__cell-value">{property == null ? '' : String(property)}</span>;

	return (
		<td
			ref={cell}
			className={hubClassNames(
				'hub-table__cell',
				...columnClasses(header, true),
				!!(header.buttons || header.onlyButtons) && 'hub-table__cell--actions'
			)}
			role={cards ? 'cell' : undefined}
			data-col={header.property}
			style={cards ? undefined : { width: header.buttons?.length ? '0' : 'auto' }}
		>
			{titled && (
				<span className="hub-table__cell-label">
					<ColumnTitle header={header} />:<wbr />
				</span>
			)}
			{content}
		</td>
	);
}

/** Props of {@link RecordRow}. */
export interface RecordRowProps {
	/** The record. */
	row: TableRow<any>;
	/** Position of the record on screen. */
	index: number;
	/** Columns on screen. */
	headers: PaginableTableHeader[];
	/** Key of each column. */
	keys: ReadonlyMap<PaginableTableHeader, string>;
	/** Whether the table is drawn as cards. */
	cards: boolean;
	/** Whether the row actions are folded. */
	collapsedActions: boolean;
	/** Whether the table selects, and whether several rows at once. */
	selectable: boolean;
	multiple: boolean;
	/** Name shared by the radios of the table. */
	radioName: string;
	/** Class the application gives the row. */
	rowClass: string;
	/** Whether a click opens the record. */
	clickable: boolean;
	/** Whether a click on the row selects it. */
	selecting: boolean;
	/** Whether the table is disabled. */
	disabled: boolean;
	/** Called on a click or an activation of the row. */
	onActivate: (event: Event, row: TableRow<any>) => void;
	/** Selects or releases the row. */
	onToggle: (row: TableRow<any>) => void;
	/** Folds or unfolds the row. */
	onExpand: (row: TableRow<any>) => void;
	/** Content of the card of the record, when the application composes it. */
	renderCard?: (context: { data: any; index: number }) => ReactNode;
	/** Content of the cells by property. */
	renderCell?: Record<string, (context: HubTableCellContext) => ReactNode>;
	/** Whether there are rows to unfold. */
	expandable: boolean;
	/** Whether the expander column is pinned. */
	stickyActions: boolean;
	/** Label of the table. */
	t: TableText;
}

const nothing = () => undefined;

/**
 * The built-in row of a record. A clickable one takes focus and answers to Enter and Space; it keeps
 * its row role, because it already holds a checkbox and buttons.
 */
export function RecordRow({
	row,
	index,
	headers,
	keys,
	cards,
	collapsedActions,
	selectable,
	multiple,
	radioName,
	rowClass,
	clickable,
	selecting,
	disabled,
	onActivate,
	onToggle,
	onExpand,
	renderCard,
	renderCell,
	expandable,
	stickyActions,
	t
}: RecordRowProps) {
	const card = cards ? renderCard : undefined;
	const activate = useHubEvent(onActivate);
	const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		/* A checkbox or a button inside the row answers to these keys by itself. */
		if ((!clickable && !selecting) || event.target !== event.currentTarget) return;
		event.preventDefault();
		activate(event.nativeEvent, row);
	};

	return (
		<tr
			className={hubClassNames(
				'hub-table__body-row hub-table__body-row--record',
				selectable && row.selected && 'hub-table__body-row--selected',
				clickable && 'hub-table__body-row--clickable',
				rowClass
			)}
			role={cards ? 'row' : undefined}
			onClick={(event) => {
				/* A menu painted elsewhere sends its clicks up through React, and they are not clicks on the row. */
				if (event.nativeEvent.composedPath().includes(event.currentTarget)) activate(event.nativeEvent, row);
			}}
			onKeyDown={onKeyDown}
			tabIndex={clickable ? 0 : undefined}
		>
			{selectable && (
				/* The whole cell keeps the click: a near miss on the box must not open the record. */
				<td
					className="hub-table__cell hub-table__cell--select sticky-start"
					role={cards ? 'cell' : undefined}
					data-col="__hub_select"
					onClick={(event) => event.stopPropagation()}
				>
					<label className="hub-table__select-hit">
						<input
							type={multiple ? 'checkbox' : 'radio'}
							name={multiple ? undefined : radioName}
							checked={!!row.selected}
							aria-label={t('SELECT_ROW')}
							/* The click, and not the change: a chosen radio is released by clicking it again. */
							onClick={() => onToggle(row)}
							onChange={nothing}
							disabled={disabled}
						/>
					</label>
				</td>
			)}
			{card && (
				<td className="hub-table__cell hub-table__card-body" role="cell" data-col="__hub_card">
					{card({ data: row.data, index })}
				</td>
			)}
			{headers.map((header) =>
				!card || header.buttons || header.onlyButtons ? (
					<DataCell
						key={keys.get(header)}
						header={header}
						row={row}
						cards={cards}
						collapsed={collapsedActions}
						render={renderCell?.[header.property]}
						t={t}
						disabled={disabled}
					/>
				) : null
			)}
			{expandable && (
				<td
					className={hubClassNames('hub-table__cell hub-table__cell--expander', stickyActions && 'sticky-end')}
					role={cards ? 'cell' : undefined}
					data-col="__hub_expander"
				>
					<button
						onClick={(event) => {
							/* Unfolding a row is not opening it. */
							event.stopPropagation();
							onExpand(row);
						}}
						disabled={disabled}
						type="button"
						className="hub-table__expander-btn"
						aria-expanded={!row.collapsed}
						aria-label={t(row.collapsed ? 'EXPAND_ROW' : 'COLLAPSE_ROW')}
					>
						<i
							className={hubClassNames(
								'hub-table__expander-icon hub-table__icon',
								row.collapsed ? 'hub-table__icon--caret-down' : 'hub-table__icon--caret-up'
							)}
							aria-hidden="true"
						/>
					</button>
				</td>
			)}
		</tr>
	);
}
