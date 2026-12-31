/** The header of one column: its title, its box, its filter button and its resize grip. */
import { hubClassNames } from 'react-hub-ui-utils';
import {
	checkAllStateOf,
	columnOffsetOf,
	headerContextOf,
	isColumnEdgeOf,
	isFrozenColumnOf,
	listedAtEndOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-cell-view';
import {
	isColumnFilteredOf,
	isMoveSourceOf,
	moveShiftOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-panel-view';
import { isInside, SheetCheckbox } from './cell';
import { keyEventOf } from './native';
import { templateOf, type SheetStore } from './store';

/** Props of {@link SheetHeader}. */
interface SheetHeaderProps<TRow> {
	/** The sheet. */
	store: SheetStore<TRow>;
	/** Column of the header. */
	col: number;
	/** Whether it belongs to a foldable group. */
	grouped: boolean;
}

/** One `<th>` of the sheet. */
export function SheetHeader<TRow>({ store, col, grouped }: SheetHeaderProps<TRow>) {
	const { view, sheet, parts, props } = store;
	const column = view.columns[col];
	const own = templateOf(props.renderHeader, column.key);
	const checkState = column.kind === 'boolean' && column.checkAll ? checkAllStateOf(view, col) : null;
	const filtered = column.filterable ? isColumnFilteredOf(view, column) : false;

	return (
		<th
			className={hubClassNames(
				'hub-spreadsheet__header',
				isFrozenColumnOf(view, col) && 'hub-spreadsheet__header--frozen',
				isColumnEdgeOf(view, col) && 'hub-spreadsheet__header--frozen-edge',
				column.align === 'end' && 'hub-spreadsheet__header--end',
				listedAtEndOf(view, parts, column, col) && 'hub-spreadsheet__header--listed',
				column.align === 'center' && 'hub-spreadsheet__header--center',
				grouped && 'hub-spreadsheet__grouped',
				col === view.bounds.cols - 1 && 'hub-spreadsheet__header--end-of-sheet',
				isMoveSourceOf(view, 'column', col) && 'hub-spreadsheet__move-source',
				moveShiftOf(view, 'column', col) === 'back' && 'hub-spreadsheet__move-back',
				moveShiftOf(view, 'column', col) === 'forward' && 'hub-spreadsheet__move-forward'
			)}
			role="columnheader"
			scope="col"
			style={{
				insetInlineStart: columnOffsetOf(view, col) ?? undefined,
				minWidth: column.minWidth,
				width: view.columnWidths[column.key] ?? undefined
			}}
			data-header={col}
			aria-colindex={col + 1}
			onPointerDown={(event) => {
				if (!isInside(event)) {
					return;
				}

				sheet.move.startHeaderMove(event.nativeEvent, col);

				/* A press taken for a move stops there, so it does not count as a press on the sheet. */
				if (event.nativeEvent.cancelBubble) {
					event.stopPropagation();
				}
			}}
		>
			{own ? (
				own({ ...headerContextOf(view, col), column })
			) : (
				<span className={column.headerHidden ? 'hub-spreadsheet__header-text--hidden' : undefined}>
					{` ${view.headers[col]} `}
				</span>
			)}
			{checkState !== null && (
				<SheetCheckbox
					className="hub-spreadsheet__check hub-spreadsheet__check-all"
					checked={checkState === 'on'}
					indeterminate={checkState === 'mixed'}
					disabled={view.readonly || !view.rows.length}
					aria-label={sheet.cursor.say('CHECK_ALL', { column: view.headers[col] })}
					onPointerDown={(event) => event.stopPropagation()}
					onChange={() => sheet.fill.checkAll(col)}
				/>
			)}
			{column.filterable && (
				<button
					className={hubClassNames(
						'hub-spreadsheet__filter-toggle',
						filtered && 'hub-spreadsheet__filter-toggle--active'
					)}
					type="button"
					aria-haspopup="dialog"
					data-filter-toggle={col}
					aria-expanded={view.filterOpen?.col === col}
					aria-label={sheet.cursor.say(filtered ? 'FILTER_COLUMN_ACTIVE' : 'FILTER_COLUMN', {
						column: view.headers[col]
					})}
					onMouseDown={(event) => event.stopPropagation()}
					onKeyDown={(event) => sheet.filters.onFilterToggleKeydown(keyEventOf(event))}
					onClick={(event) => sheet.filters.toggleFilter(event, col)}
				/>
			)}
			{column.subheader && !own && <small className="hub-spreadsheet__subheader">{column.subheader}</small>}
			{props.resizableColumns && (
				<span
					className="hub-spreadsheet__resize-grip"
					aria-hidden="true"
					onPointerDown={(event) => event.stopPropagation()}
					onMouseDown={(event) => sheet.pointer.onResizeStart(event, col)}
				/>
			)}
		</th>
	);
}
