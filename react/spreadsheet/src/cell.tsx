/** One cell of the grid, with whatever it is showing or being edited with. */
import { Fragment, memo, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { hubClassNames, hubMergeRefs, useHubTooltip } from 'react-hub-ui-utils';
import {
	affordanceOf,
	appendOf,
	canEditOf,
	cellContextOf,
	cellKeyOf,
	cellOpensOf,
	columnOffsetOf,
	cornerOf,
	displayOf,
	editorContextOf,
	hasFillHandleOf,
	hasFormulaErrorOf,
	hostedControlOf,
	isActiveOf,
	isChosenOf,
	isColumnEdgeOf,
	isFillPreviewOf,
	isFormulaCellOf,
	isFrozenColumnOf,
	isFrozenRowOf,
	isOnOf,
	isPointedOf,
	isRowEdgeOf,
	isSelectedOf,
	keyShortcutsOf,
	leavesCaretLaneOf,
	listedAtEndOf,
	colSpanOf,
	reachesEndOf,
	rowOffsetOf,
	rowSpanOf,
	showsAffordanceOf,
	tabIndexOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-cell-view';
import type { SheetEngine } from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-engine';
import { isMoveSourceOf, moveShiftOf } from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-panel-view';
import { tokenizeFormula } from '../../../projects/spreadsheet/src/lib/formulas/formula-tokens';
import type { HubSpreadsheetControlConfig } from '../../../projects/spreadsheet/src/lib/editors/editor-adapter.shapes';
import { useHubSpreadsheetControl } from './controls';
import { keyEventOf, useNative } from './native';
import { templateOf, type SheetStore } from './store';

/** Whether an event of React started inside its element, and not in a portal painted somewhere else. */
export function isInside(event: { readonly currentTarget: Element; readonly target: EventTarget }): boolean {
	return event.currentTarget.contains(event.target as Node);
}

/** A context as `renderCell` and `renderEditor` get it, with the value under its own name too. */
function withValue<TContext extends { readonly $implicit: unknown }>(
	context: TContext
): TContext & { readonly value: TContext['$implicit'] } {
	return { ...context, value: context.$implicit };
}

/** A box of the sheet: a yes/no cell, the whole column or a value of a filter. */
export function SheetCheckbox({
	checked,
	indeterminate = false,
	onChange,
	...rest
}: {
	/** Whether it is ticked. */
	checked: boolean;
	/** Whether it stands for a mix. */
	indeterminate?: boolean;
	/** Called on the browser's `change`. */
	onChange: () => void;
	/** Class of the box. */
	className?: string;
	/** Whether it can be ticked. */
	disabled?: boolean;
	/** Its accessible name. */
	'aria-label'?: string;
	/** Keeps the press to itself. */
	onPointerDown?: (event: { stopPropagation(): void }) => void;
	/** Keeps the click to itself. */
	onClick?: (event: MouseEvent) => void;
}) {
	const ref = useNative<HTMLInputElement>({ checked, indeterminate }, { change: onChange });

	return <input ref={ref} type="checkbox" {...rest} />;
}

/** An answer of a native list, chosen by property as the list is open. */
function SheetOption({
	value,
	selected,
	disabled,
	children
}: {
	/** What the option carries. */
	value: string;
	/** Whether it is the chosen one. */
	selected: boolean;
	/** Whether it can be chosen. */
	disabled?: boolean;
	/** Its label. */
	children?: ReactNode;
}) {
	const ref = useNative<HTMLOptionElement>({ selected });

	return (
		<option ref={ref} value={value} disabled={disabled}>
			{children}
		</option>
	);
}

/** The draft again, in colour, drawn behind the field while a formula is written. */
function Tokens({ draft }: { /** The text being written. */ draft: string }) {
	return (
		<div className="hub-spreadsheet__tokens" aria-hidden="true">
			{tokenizeFormula(draft).map((token, index) => (
				<span key={index} className={'hub-spreadsheet__token hub-spreadsheet__token--' + token.kind}>
					{token.text}
				</span>
			))}
		</div>
	);
}

/** The field the sheet opens for text, figures and dates. */
function Field<TRow>({ store, col }: { store: SheetStore<TRow>; col: number }) {
	const { view, sheet } = store;
	const column = view.columns[col];
	const ref = useNative<HTMLInputElement>(
		{ value: view.draft },
		{
			input: (event) => sheet.editing.onDraftInput(event),
			scroll: (event) => sheet.formula.syncTokens(event),
			blur: () => sheet.editing.leaveEdit()
		}
	);

	return (
		<input
			ref={ref}
			className={hubClassNames('hub-spreadsheet__editor', view.writingFormula && 'hub-spreadsheet__editor--coloured')}
			type={column.kind === 'date' ? 'date' : 'text'}
			aria-label={view.headers[col]}
			aria-invalid={view.invalid || undefined}
			onKeyDown={(event) => sheet.editing.onEditorKeydown(keyEventOf(event))}
		/>
	);
}

/** The native list of a `select` column, open. */
function List<TRow>({ store, row, col }: { store: SheetStore<TRow>; row: number; col: number }) {
	const { view, sheet } = store;
	const column = view.columns[col];
	const cell = view.grid[row][col];
	const ref = useNative<HTMLSelectElement>(
		{},
		{
			change: (event) => sheet.editing.commitFromEditor((event.target as HTMLSelectElement).value || null),
			blur: () => sheet.editing.leaveEdit()
		}
	);

	return (
		<select
			ref={ref}
			className="hub-spreadsheet__editor hub-spreadsheet__editor--select"
			aria-label={view.headers[col]}
			onKeyDown={(event) => sheet.editing.onEditorKeydown(keyEventOf(event))}
		>
			<SheetOption value="" selected={cell.value === null} />
			{(column.options ?? []).map((option) => (
				<SheetOption
					key={String(option.value)}
					value={String(option.value)}
					selected={isChosenOf(view, option, column)}
					disabled={option.disabled && option.value !== cell.value}
				>
					{` ${option.label} `}
				</SheetOption>
			))}
		</select>
	);
}

/** The list of an appended value. */
function AppendList<TRow>({ store, row, col }: { store: SheetStore<TRow>; row: number; col: number }) {
	const { view, sheet } = store;
	const column = view.columns[col];
	const part = appendOf(view, row, col)!;
	const ref = useNative<HTMLSelectElement>(
		{},
		{
			change: (event) => sheet.append.onAppendChange(event, row, col),
			blur: () => sheet.append.closeAppend()
		}
	);

	return (
		<select
			ref={ref}
			className="hub-spreadsheet__append-select"
			aria-label={column.append!.label}
			onMouseDown={(event) => event.stopPropagation()}
			onMouseUp={(event) => event.stopPropagation()}
			onKeyDown={(event) => sheet.append.onAppendKeydown(keyEventOf(event))}
		>
			<SheetOption value="" selected={part.value === null} />
			{column.append!.options.map((option, index) => (
				<SheetOption
					key={index}
					value={String(index)}
					selected={option.value === part.value}
					disabled={option.disabled && option.value !== part.value}
				>
					{` ${option.label} `}
				</SheetOption>
			))}
		</select>
	);
}

/** The box that holds an editor the sheet did not build: a template of yours or the adapter's control. */
function SuppliedEditor({
	children,
	onElement
}: {
	/** The editor. */
	children?: ReactNode;
	/** Told the box as it comes and goes. */
	onElement: (element: HTMLDivElement | null) => void;
}) {
	return (
		<div className="hub-spreadsheet__custom-editor" ref={onElement}>
			{children}
		</div>
	);
}

/** As {@link SuppliedEditor}, with the control of the registered adapter inside. */
function HostedEditor({
	config,
	onElement
}: {
	/** What to build. */
	config: HubSpreadsheetControlConfig;
	/** Told the box as it comes and goes. */
	onElement: (element: HTMLDivElement | null) => void;
}) {
	const control = useHubSpreadsheetControl<HTMLDivElement>(config);

	return <div className="hub-spreadsheet__custom-editor" ref={hubMergeRefs(control.ref, onElement)} />;
}

/** Calls what the owner draws a cell with in a component of its own, so it may use hooks. */
function OwnCell({ draw }: { /** Draws the cell. */ draw: () => ReactNode }) {
	return <>{draw()}</>;
}

/** Props of {@link CellBox}. All of them values, but for what is not drawn as plain text. */
interface CellBoxProps {
	/** The logic of the sheet, for the listeners. */
	sheet: SheetEngine<any>;
	/** Row of the cell, by its place in the data. */
	row: number;
	/** Column of the cell. */
	col: number;
	/** Classes of the cell. */
	className?: string;
	/** Its place in the tab order. */
	tabIndex: number;
	/** How many rows it takes, when more than one. */
	rowSpan?: number;
	/** How many columns it takes, when more than one. */
	colSpan?: number;
	/** Whether it belongs to the selection. */
	selected: boolean;
	/** Whether it can be typed into. */
	editable: boolean;
	/** The keys it answers beyond the usual ones. */
	shortcuts?: string;
	/** Whether what it holds is wrong. */
	invalid?: true;
	/** How its saving goes. */
	state?: string;
	/** Where it sits when its column is frozen. */
	inlineStart?: number;
	/** Where it sits when its row is frozen. */
	blockStart?: number;
	/** What its tooltip says. */
	tooltip: string;
	/** Whether it holds a formula, with the button that opens it. */
	formula: boolean;
	/** The editor, while the cell is open. */
	editor?: ReactNode;
	/** What the owner draws in place of the value. */
	own?: ReactNode;
	/** Whether the box of a yes/no cell is ticked. Not given in the other kinds. */
	checked?: boolean;
	/** The accessible name of that box. */
	checkLabel?: string;
	/** The value as text. */
	text?: string;
	/** The appended value as text, or the label of its column while there is none. */
	appendText?: string;
	/** Whether that text stands for a value still to be chosen. */
	appendHint?: boolean;
	/** Whether pressing it opens its list. */
	appendEditable?: boolean;
	/** The list of the appended value, while it is open. */
	appendList?: ReactNode;
	/** What an empty cell hints at. */
	placeholder?: string;
	/** The arrow of a list or a date. */
	affordance?: 'date' | 'list';
	/** The second line. */
	secondary?: string | null;
	/** Whether it carries the handle that fills the cells beside it. */
	fillHandle?: boolean;
}

/**
 * The cell on the page. Each move of the cursor paints the whole sheet, and a cell that is given the
 * same as the last time is left alone. It is not handed the store: a value read from there could
 * change without this cell being told.
 */
const CellBox = memo(function CellBox(props: CellBoxProps) {
	const { sheet, row, col, editable, editor, text, placeholder } = props;
	const tooltip = useHubTooltip<HTMLTableCellElement>(props.tooltip);

	return (
		<td
			ref={tooltip.ref}
			className={props.className}
			role="gridcell"
			data-cell={`${row}-${col}`}
			tabIndex={props.tabIndex}
			aria-colindex={col + 1}
			rowSpan={props.rowSpan}
			colSpan={props.colSpan}
			aria-rowspan={props.rowSpan}
			aria-colspan={props.colSpan}
			aria-selected={props.selected}
			aria-readonly={!editable || undefined}
			aria-keyshortcuts={props.shortcuts}
			aria-invalid={props.invalid}
			aria-busy={props.state === 'saving' || undefined}
			style={{ insetInlineStart: props.inlineStart, insetBlockStart: props.blockStart }}
			data-state={props.state}
			onMouseDown={(event) => {
				if (!isInside(event)) return;
				sheet.pointer.onMouseDown(event, row, col);

				// The page gives a pressed control the focus after this handler, and the keyboard belongs
				// to the cell: it is asked for again once the press has had its effect.
				const pressed = (event.target as Element).closest('a[href], button, input, select, textarea, [tabindex]');

				if (event.button === 0 && !event.defaultPrevented && pressed !== event.currentTarget) {
					setTimeout(() => sheet.cursor.focusActive());
				}
			}}
			onMouseUp={(event) => isInside(event) && sheet.pointer.onMouseUp(event, row, col)}
			onDoubleClick={(event) => isInside(event) && sheet.editing.startEdit(undefined)}
			onContextMenu={(event) => isInside(event) && sheet.pointer.onContextMenu(event, row, col)}
		>
			{editor ?? (
				<>
					{props.checked !== undefined && (
						<SheetCheckbox
							key="check"
							className="hub-spreadsheet__check"
							checked={props.checked}
							disabled={!editable}
							aria-label={props.checkLabel}
							onChange={() => sheet.editing.toggleBoolean(row, col)}
							onClick={(event) => event.stopPropagation()}
						/>
					)}
					{props.own}
					{text !== undefined && <span className="hub-spreadsheet__value">{text}</span>}
					{props.appendList}
					{props.appendText !== undefined && (
						<span
							className={hubClassNames(
								'hub-spreadsheet__append',
								props.appendHint && 'hub-spreadsheet__append--hint',
								props.appendEditable && 'hub-spreadsheet__append--editable'
							)}
							aria-hidden={props.appendHint ? 'true' : undefined}
							onMouseDown={(event) => sheet.append.onAppendDown(event, row, col)}
							onMouseUp={(event) => event.stopPropagation()}
						>
							{` ${props.appendText}`}
						</span>
					)}
					{placeholder && (
						<span className="hub-spreadsheet__placeholder" aria-hidden="true">
							{` ${placeholder} `}
						</span>
					)}
					{props.affordance && (
						<span
							className={hubClassNames(
								'hub-spreadsheet__affordance',
								props.affordance === 'date' && 'hub-spreadsheet__affordance--date'
							)}
							aria-hidden="true"
							onMouseDown={(event) => sheet.editing.onAffordanceDown(event, row, col)}
						/>
					)}
					{props.secondary && <small className="hub-spreadsheet__secondary">{props.secondary}</small>}
					{props.fillHandle && (
						<span
							className="hub-spreadsheet__fill-handle"
							aria-hidden="true"
							onMouseDown={(event) => sheet.fill.onFillHandleDown(event)}
						/>
					)}
				</>
			)}
			{props.formula && (
				<button
					key="fx"
					className={hubClassNames('hub-spreadsheet__fx', editable && 'hub-spreadsheet__fx--editable')}
					type="button"
					tabIndex={-1}
					aria-hidden="true"
					onMouseDown={(event) => sheet.editing.editFormula(row, col, event)}
				/>
			)}
		</td>
	);
});

/** What the cell being edited holds. */
function editorOf<TRow>(
	store: SheetStore<TRow>,
	row: number,
	col: number,
	onSuppliedEditor: (element: HTMLDivElement | null) => void
): ReactElement {
	const { view, sheet, parts, props } = store;
	const column = view.columns[col];
	const custom = templateOf(props.renderEditor, column.key);

	if (custom) {
		return (
			<SuppliedEditor key="custom" onElement={onSuppliedEditor}>
				{custom(
					withValue(
						editorContextOf(view, row, col, {
							commit: (value) => sheet.editing.commitFromEditor(value),
							cancel: () => sheet.editing.cancelEdit(),
							draft: (value) => sheet.editing.hold(value)
						})
					)
				)}
			</SuppliedEditor>
		);
	}

	const hosted = hostedControlOf(view, parts, row, col, (value) => sheet.editing.commitFromEditor(value));

	if (hosted) {
		return <HostedEditor key="hosted" config={hosted} onElement={onSuppliedEditor} />;
	}

	if (column.kind === 'select') {
		return (
			<Fragment key="list">
				<List store={store} row={row} col={col} />
				<span className="hub-spreadsheet__affordance hub-spreadsheet__affordance--open" aria-hidden="true" />
			</Fragment>
		);
	}

	/* Each in a place of its own, so the coloured copy coming and going never takes the field with it. */
	return (
		<Fragment key="field">
			{view.writingFormula && <Tokens key="tokens" draft={view.draft} />}
			<Field key="field" store={store} col={col} />
		</Fragment>
	);
}

/** What a cell shows while nobody is editing it. */
function restOf<TRow>(store: SheetStore<TRow>, row: number, col: number): Partial<CellBoxProps> {
	const { view, sheet, parts, props } = store;
	const column = view.columns[col];
	const cell = view.grid[row][col];
	const own = templateOf(props.renderCell, column.key);
	const rest: Partial<CellBoxProps> = {
		secondary: cell.secondary,
		affordance: showsAffordanceOf(view, parts, row, col) ? (column.kind === 'date' ? 'date' : 'list') : undefined,
		fillHandle: hasFillHandleOf(view, row, col)
	};

	if (column.kind === 'boolean') {
		rest.checked = isOnOf(cell);
		rest.checkLabel = view.headers[col];
	}

	if (own) {
		rest.own = (
			<OwnCell draw={() => own(withValue(cellContextOf(view, row, col, () => sheet.cursor.openCell(row, col))))} />
		);
	} else if (column.kind !== 'boolean') {
		const unsaved = view.invalidDrafts[cellKeyOf(view, row, col)];
		const shown = displayOf(cell, column);
		const part = appendOf(view, row, col);

		rest.text = unsaved ?? shown;
		rest.placeholder = unsaved === undefined && !shown ? (cell.placeholder ?? column.placeholder ?? undefined) : undefined;

		if (part && view.appendOpen?.row === row && view.appendOpen?.col === col) {
			rest.appendList = <AppendList store={store} row={row} col={col} />;
		} else if (part && (part.label || part.editable)) {
			rest.appendText = part.label || column.append!.label;
			rest.appendHint = !part.label;
			rest.appendEditable = part.editable;
		}
	}

	return rest;
}

/**
 * One cell of the grid, with everything about it worked out from the sheet as it is now.
 *
 * @param store The sheet.
 * @param row Row of the cell, by its place in the data.
 * @param col Column of the cell.
 * @param grouped Whether it belongs to a foldable group.
 * @param onSuppliedEditor Told the box of a supplied editor as it comes and goes.
 */
export function sheetCell<TRow>(
	store: SheetStore<TRow>,
	row: number,
	col: number,
	grouped: boolean,
	onSuppliedEditor: (element: HTMLDivElement | null) => void
): ReactElement {
	const { view, sheet, parts } = store;
	const column = view.columns[col];
	const cell = view.grid[row][col];
	const key = cellKeyOf(view, row, col);
	const unsaved = view.invalidDrafts[key];
	const error = unsaved === undefined ? view.errors[key] : sheet.cursor.say('INVALID_DRAFT', { text: unsaved });
	const editable = canEditOf(view, row, col);
	const active = isActiveOf(view, row, col);
	const editing = view.editing && active;
	const corner = cornerOf(view, row, col);
	const selected = isSelectedOf(view, row, col);
	const formula = isFormulaCellOf(view, row, col);
	const shift = moveShiftOf(view, 'column', col);

	return (
		<CellBox
			key={column.key}
			sheet={sheet}
			row={row}
			col={col}
			className={hubClassNames(
				'hub-spreadsheet__cell',
				grouped && 'hub-spreadsheet__grouped',
				active && 'hub-spreadsheet__cell--active',
				editing && 'hub-spreadsheet__cell--editing',
				selected && 'hub-spreadsheet__cell--selected',
				isPointedOf(view, row, col) && 'hub-spreadsheet__cell--pointed',
				reachesEndOf(view, row, col) && 'hub-spreadsheet__cell--end-of-sheet',
				(corner === 'start' || corner === 'both') && 'hub-spreadsheet__cell--corner-start',
				(corner === 'end' || corner === 'both') && 'hub-spreadsheet__cell--corner-end',
				isFillPreviewOf(view, row, col) && 'hub-spreadsheet__cell--filling',
				!editable && 'hub-spreadsheet__cell--readonly',
				cell.muted && 'hub-spreadsheet__cell--muted',
				(cell.computed || !!column.formula || formula) && 'hub-spreadsheet__cell--computed',
				column.align === 'end' && 'hub-spreadsheet__cell--end',
				(listedAtEndOf(view, parts, column, col) || leavesCaretLaneOf(view, parts, row, col)) &&
					'hub-spreadsheet__cell--listed',
				column.align === 'center' && 'hub-spreadsheet__cell--center',
				isFrozenColumnOf(view, col) && 'hub-spreadsheet__cell--frozen-col',
				isFrozenRowOf(view, row) && 'hub-spreadsheet__cell--frozen-row',
				isColumnEdgeOf(view, col) && 'hub-spreadsheet__cell--frozen-col-edge',
				isRowEdgeOf(view, row) && 'hub-spreadsheet__cell--frozen-row-edge',
				isMoveSourceOf(view, 'column', col) && 'hub-spreadsheet__move-source',
				shift === 'back' && 'hub-spreadsheet__move-back',
				shift === 'forward' && 'hub-spreadsheet__move-forward',
				((active && view.invalid) || !!error || hasFormulaErrorOf(view, row, col)) && 'hub-spreadsheet__cell--invalid'
			)}
			tabIndex={tabIndexOf(view, row, col)}
			rowSpan={rowSpanOf(view, row, col) ?? undefined}
			colSpan={colSpanOf(view, row, col) ?? undefined}
			selected={selected}
			editable={editable}
			shortcuts={keyShortcutsOf(view, parts, row, col) ?? undefined}
			invalid={(active && view.invalid) || error ? true : undefined}
			state={view.states[key]}
			inlineStart={columnOffsetOf(view, col) ?? undefined}
			blockStart={rowOffsetOf(view, row) ?? undefined}
			tooltip={error ?? cell.title ?? ''}
			formula={formula}
			{...(editing ? { editor: editorOf(store, row, col, onSuppliedEditor) } : restOf(store, row, col))}
		/>
	);
}
