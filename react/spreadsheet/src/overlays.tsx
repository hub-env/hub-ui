/**
 * What floats around the table: the coordinates of a formula, the buttons of rows and groups, the
 * grips that move, the suggestions, the context menu and the filter of a column.
 */
import { hubClassNames, hubTranslate, useHubTranslation } from 'react-hub-ui-utils';
import {
	boundTextOf,
	filterChoicesOf,
	filterKindOf,
	filterOf,
	isColumnFilteredOf,
	isValueKeptOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-panel-view';
import { SheetCheckbox } from './cell';
import { keyEventOf, useNative } from './native';
import type { SheetStore } from './store';

/** What each overlay is drawn from. */
interface OverlayProps<TRow> {
	/** The sheet. */
	store: SheetStore<TRow>;
}

/** The letters and aliases over the table and the numbers beside it, while a formula is written. */
export function Coords<TRow>({ store: { view, sheet } }: OverlayProps<TRow>) {
	return (
		<div className="hub-spreadsheet__coords" aria-hidden="true">
			{view.coordColumns.map((column, index) => (
				<button
					key={index}
					className="hub-spreadsheet__coord hub-spreadsheet__coord--column"
					type="button"
					tabIndex={-1}
					style={{ '--coord-start': `${column.start}px`, '--coord-width': `${column.width}px` } as object}
					onMouseDown={(event) => {
						event.preventDefault();
						sheet.formula.insertAlias(column.alias);
					}}
				>
					<span className="hub-spreadsheet__coord-letter">{column.letter}</span>
					<span className="hub-spreadsheet__coord-alias">{column.alias}</span>
				</button>
			))}
			{view.coordRows.map((row, index) => (
				<span
					key={index}
					className="hub-spreadsheet__coord-row"
					style={{ insetBlockStart: row.top, blockSize: row.height }}
				>
					<span className="hub-spreadsheet__coord hub-spreadsheet__coord--row">{row.number}</span>
				</span>
			))}
		</div>
	);
}

/** A button on each side of every row that opens and closes its expansion. */
export function ExpansionToggles<TRow>({ store: { view, sheet, props } }: OverlayProps<TRow>) {
	return (
		<div className="hub-spreadsheet__toggles">
			{view.expansionToggles.map((toggle) =>
				(['start', 'end'] as const).map((side) => (
					<button
						key={`${toggle.key} ${side}`}
						className={hubClassNames(
							'hub-spreadsheet__toggle',
							`hub-spreadsheet__toggle--${side}`,
							toggle.open && 'hub-spreadsheet__toggle--open'
						)}
						type="button"
						tabIndex={-1}
						style={{ insetBlockStart: toggle.top, blockSize: toggle.height }}
						aria-expanded={toggle.open}
						aria-label={props.expandToggleLabel || undefined}
						onMouseDown={(event) => {
							event.preventDefault();
							event.stopPropagation();
						}}
						onClick={() => sheet.pointer.toggleByKey(toggle.key)}
					/>
				))
			)}
		</div>
	);
}

/** The grips of the row and of the column under the pointer. */
export function MoveGrips<TRow>({ store: { view, sheet, props } }: OverlayProps<TRow>) {
	function press(event: { nativeEvent: PointerEvent; stopPropagation(): void }, axis: 'row' | 'column', index: number) {
		sheet.move.startMove(event.nativeEvent, axis, index);

		if (event.nativeEvent.cancelBubble) {
			event.stopPropagation();
		}
	}

	return (
		<div className="hub-spreadsheet__move-grips">
			{view.rowHandles.map(
				(handle) =>
					handle.row === view.hoveredRow && (
						<button
							key={`row ${handle.row}`}
							className="hub-spreadsheet__move-grip hub-spreadsheet__move-grip--row"
							type="button"
							tabIndex={-1}
							style={{ insetBlockStart: handle.top, blockSize: handle.height }}
							aria-label={props.rowHandleLabel || undefined}
							onPointerDown={(event) => press(event, 'row', handle.row)}
						>
							<span className="hub-spreadsheet__move-grip-badge" />
						</button>
					)
			)}
			{view.columnHandles.map(
				(handle) =>
					handle.col === view.hoveredColumn && (
						<button
							key={`column ${handle.col}`}
							className="hub-spreadsheet__move-grip hub-spreadsheet__move-grip--column"
							type="button"
							tabIndex={-1}
							aria-hidden="true"
							style={{ insetInlineStart: handle.start, inlineSize: handle.width }}
							onPointerDown={(event) => press(event, 'column', handle.col)}
						>
							<span className="hub-spreadsheet__move-grip-badge" />
						</button>
					)
			)}
		</div>
	);
}

/** The folds of the rows or of the columns: a mark where a run is folded away, and its button. */
export function GroupToggles<TRow>({ store: { view, sheet, props }, axis }: OverlayProps<TRow> & { axis: 'row' | 'column' }) {
	const rows = axis === 'row';
	const toggles = rows ? view.rowGroupToggles : view.columnToggles;
	const side = rows ? 'insetBlockStart' : 'insetInlineStart';

	return (
		<div className={`hub-spreadsheet__${axis}-toggles`}>
			{toggles.map((toggle) => [
				!toggle.open && (
					<span
						key={`fold ${toggle.id}`}
						className={hubClassNames('hub-spreadsheet__fold', rows && 'hub-spreadsheet__fold--row')}
						style={{ [side]: toggle.toggle }}
					/>
				),
				<button
					key={toggle.id}
					className={hubClassNames(
						`hub-spreadsheet__${axis}-toggle`,
						toggle.open && `hub-spreadsheet__${axis}-toggle--open`
					)}
					type="button"
					tabIndex={-1}
					style={{ [side]: toggle.toggle }}
					aria-expanded={toggle.open}
					aria-label={(rows ? props.rowToggleLabel : props.columnToggleLabel) || undefined}
					onMouseDown={(event) => {
						event.preventDefault();
						event.stopPropagation();
					}}
					onClick={() =>
						rows ? sheet.pointer.toggleRowGroup(toggle.id) : sheet.pointer.toggleColumnGroup(toggle.id)
					}
				/>
			])}
		</div>
	);
}

/** What can go into the formula being written. */
export function Suggestions<TRow>({ store: { view, sheet } }: OverlayProps<TRow>) {
	const place = view.suggestionsAt;

	return (
		<div
			className="hub-spreadsheet__suggestions hub-glass-surface"
			role="presentation"
			aria-hidden="true"
			style={{
				insetInlineStart: place?.x,
				insetBlockStart: place?.top ?? undefined,
				insetBlockEnd: place?.bottom ?? undefined,
				maxInlineSize: place?.maxWidth
			}}
		>
			{view.suggestions.map((suggestion, index) => (
				<button
					key={suggestion.label}
					className={hubClassNames(
						'hub-spreadsheet__suggestion',
						index === view.suggestionIndex && 'hub-spreadsheet__suggestion--on'
					)}
					type="button"
					tabIndex={-1}
					onMouseDown={(event) => {
						event.preventDefault();
						sheet.formula.useSuggestion(suggestion);
					}}
				>
					<span className="hub-spreadsheet__suggestion-name">{suggestion.label}</span>
					{suggestion.hint && <span className="hub-spreadsheet__suggestion-hint">{suggestion.hint}</span>}
				</button>
			))}
		</div>
	);
}

/** The structural changes on offer where the reader right clicked. */
export function ContextMenu<TRow>({ store: { view, sheet } }: OverlayProps<TRow>) {
	const translation = useHubTranslation();
	const at = view.menuAt!;

	return (
		<div
			className="hub-spreadsheet__menu hub-glass-surface"
			role="menu"
			aria-label={hubTranslate(translation, 'ROW_ACTIONS', undefined, 'HUBUI.SPREADSHEET')}
			style={{ insetInlineStart: at.x, insetBlockStart: at.y }}
			onMouseDown={(event) => event.stopPropagation()}
		>
			{view.menuEntries.map((entry) => (
				<button
					key={entry.id}
					className="hub-spreadsheet__menu-item"
					type="button"
					role="menuitem"
					onClick={() => sheet.menu.runMenuEntry(entry.id)}
				>
					{` ${hubTranslate(translation, entry.label, { count: entry.count }, 'HUBUI.SPREADSHEET')} `}
				</button>
			))}
		</div>
	);
}

/** A field of the filter. A bound applies on `change`, so half a number never filters. */
function FilterField({
	label,
	value,
	type,
	inputMode,
	on,
	onText
}: {
	/** What it is for. */
	label: string;
	/** Its text. */
	value: string;
	/** Type of the field. */
	type: 'text' | 'search';
	/** Keyboard to offer. */
	inputMode?: 'decimal';
	/** The event that applies what was typed. */
	on: 'input' | 'change';
	/** Told the text. */
	onText: (text: string) => void;
}) {
	const ref = useNative<HTMLInputElement>({ value }, { [on]: (event) => onText((event.target as HTMLInputElement).value) });

	return (
		<label className="hub-spreadsheet__filter-field">
			<span>{label}</span>
			<input ref={ref} type={type} inputMode={inputMode} />
		</label>
	);
}

/** The filter of one column. */
export function FilterPanel<TRow>({ store: { view, sheet } }: OverlayProps<TRow>) {
	const open = view.filterOpen!;
	const column = view.columns[open.col];
	const filter = filterOf(view, column);
	const kind = filterKindOf(column);
	const filtered = isColumnFilteredOf(view, column);
	const say = (key: 'FILTER_CONTAINS' | 'FILTER_MIN' | 'FILTER_MAX' | 'FILTER_CLEAR' | 'FILTER_CLEAR_ALL') =>
		sheet.cursor.say(key, {});

	return (
		<div
			className="hub-spreadsheet__filter hub-glass-surface"
			role="dialog"
			aria-label={sheet.cursor.say('FILTER_COLUMN', { column: view.headers[open.col] })}
			style={{ insetInlineStart: open.x, insetBlockStart: open.y }}
			onMouseDown={(event) => event.stopPropagation()}
			onKeyDown={(event) => sheet.filters.onFilterKeydown(keyEventOf(event))}
		>
			{kind === 'values' ? (
				<div className="hub-spreadsheet__filter-values" role="group" aria-label={view.headers[open.col]}>
					{filterChoicesOf(column, (key) => sheet.cursor.say(key, {})).map((choice, index) => (
						<label key={index} className="hub-spreadsheet__filter-choice">
							<SheetCheckbox
								checked={isValueKeptOf(filter, choice.value)}
								onChange={() => sheet.filters.toggleFilterChoice(column, choice.value)}
							/>
							{` ${choice.label} `}
						</label>
					))}
				</div>
			) : kind === 'range' ? (
				(['min', 'max'] as const).map((end) => (
					<FilterField
						key={`${column.key} ${end}`}
						label={say(end === 'min' ? 'FILTER_MIN' : 'FILTER_MAX')}
						value={boundTextOf(view, filter[end])}
						type="text"
						inputMode="decimal"
						on="change"
						onText={(text) => sheet.filters.setFilterBound(column, end, text)}
					/>
				))
			) : (
				<FilterField
					key={column.key}
					label={say('FILTER_CONTAINS')}
					value={filter.contains ?? ''}
					type="search"
					on="input"
					onText={(text) => sheet.filters.setFilterContains(column, text)}
				/>
			)}
			<div className="hub-spreadsheet__filter-actions">
				<button
					className="hub-spreadsheet__filter-action"
					type="button"
					aria-disabled={!filtered}
					onClick={() => filtered && sheet.filters.clearColumnFilter(column)}
				>
					{` ${say('FILTER_CLEAR')} `}
				</button>
				<button
					className="hub-spreadsheet__filter-action"
					type="button"
					aria-disabled={!view.filtering}
					onClick={() => view.filtering && sheet.filters.clearAllFilters()}
				>
					{` ${say('FILTER_CLEAR_ALL')} `}
				</button>
			</div>
		</div>
	);
}
