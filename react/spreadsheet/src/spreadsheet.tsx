/** The sheet: its table, its overlays and the joint between React and the logic it runs on. */
import {
	forwardRef,
	Fragment,
	useContext,
	useImperativeHandle,
	useReducer,
	useRef,
	useState,
	type CSSProperties,
	type ForwardedRef,
	type ReactElement,
	type Ref
} from 'react';
import {
	HUB_FIELD_FEEDBACK,
	HubOutletScope,
	HUB_TRANSLATION_PREFIX,
	HubHost,
	hubClassNames,
	hubMergeRefs,
	useHubLayoutEffect,
	useHubTranslation
} from 'react-hub-ui-utils';
import {
	expansionContextOf,
	isExpandedOf,
	isFrozenRowOf,
	isHiddenCellOf,
	isRowEdgeOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-cell-view';
import {
	bandLabelSpanOf,
	drawnCellCountOf,
	groupedOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-layout-view';
import {
	bandLabelOf,
	bandSumOf,
	isMoveSourceOf,
	moveShiftOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-panel-view';
import { isInside, SheetCell } from './cell';
import { HUB_SPREADSHEET_CONTROLS } from './controls';
import { SheetHeader } from './header';
import { keyEventOf } from './native';
import { ContextMenu, Coords, ExpansionToggles, FilterPanel, GroupToggles, MoveGrips, Suggestions } from './overlays';
import { SheetStore } from './store';
import type { HubSpreadsheetHandle, HubSpreadsheetProps } from './spreadsheet.types';

/** The props the sheet reads itself; every other one goes to the root element. */
const OWN_PROPS = new Set<string>(
	(
		'rows columns rowKey states errors invalidDrafts defaultInvalidDrafts onInvalidDraftsChange decimalMark emptyText ' +
		'pageSize readonly frozenColumns frozenRows spans structure retiredColumnKeys direction disjointSelection ' +
		'fillHandle canUndo canRedo resizableColumns reorderableColumns reorderableRows rowHandleLabel columnWidths ' +
		'defaultColumnWidths onColumnWidthsChange minColumnWidth contextMenu mergeable formulas names virtual rowHeight ' +
		'editOn expansion expandedRow defaultExpandedRow onExpandedRowChange expandToggle expandToggleLabel ' +
		'collapsedColumns defaultCollapsedColumns onCollapsedColumnsChange columnToggleLabel rowLevel collapsedRows ' +
		'defaultCollapsedRows onCollapsedRowsChange rowToggleLabel filters defaultFilters onFiltersChange groupBy ' +
		'renderCell cellAction renderHeader renderEditor onCommit onPasted onOpened onCleared onSelectionChange ' +
		'onInsertRequested onDeleteRequested onFilled onUndoRequested onRedoRequested onColumnMoved onRowMoved ' +
		'onMergeRequested onSelectionRangesChange onUnmergeRequested'
	).split(' ')
);

/**
 * Runs the sheet over the page: the listeners it needs beyond its own elements, what it has to put
 * right when the data changes, what it measures after each paint and what it left waiting for one.
 */
function useSheetLifecycle<TRow>(store: SheetStore<TRow>, setPressing: (pressing: boolean) => void): void {
	const { view, sheet } = store;

	useHubLayoutEffect(() => {
		const host = store.root!;
		const page = host.ownerDocument;
		const own = (event: Event, selector: string) => {
			const target = event.target as Element;

			return target.matches?.(selector) && target.closest('hub-spreadsheet') === host ? (target as HTMLElement) : null;
		};
		const enter = (event: Event) => {
			const cell = own(event, 'td[data-cell]');
			const header = own(event, 'th[data-header]');

			if (cell) {
				const [row, col] = cell.dataset['cell']!.split('-').map(Number);

				sheet.pointer.onMouseEnter(row, col);
			} else if (header) {
				store.hoverColumn(Number(header.dataset['header']));
			}
		};
		const notePopup = (event: KeyboardEvent) => sheet.editing.notePopup(event);
		const leave = () => sheet.pointer.clearHover();
		const replace = () => {
			if (view.editing) {
				sheet.formula.placeSuggestions();
			}
		};
		const release = () => setPressing(false);
		const up = () => sheet.pointer.endDrag();
		const move = (event: MouseEvent) => sheet.pointer.onPointerMove(event);
		const outside = () => {
			sheet.menu.closeMenu();
			sheet.filters.closeFilter();
		};
		const escape = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
				sheet.menu.closeMenu();
			}
		};
		const options: AddEventListenerOptions = { capture: true, passive: true };
		const listen = (
			target: EventTarget,
			type: string,
			listener: (event: any) => void,
			how?: AddEventListenerOptions | boolean
		) => {
			target.addEventListener(type, listener, how);

			return () => target.removeEventListener(type, listener, how);
		};
		const stop = [
			listen(host, 'keydown', notePopup, true),
			listen(host, 'mouseenter', enter, true),
			listen(host, 'mouseleave', leave),
			// The list of suggestions hangs in the window, so anything that scrolls puts it back.
			listen(page, 'scroll', replace, options),
			listen(window, 'resize', replace, options),
			listen(page, 'pointerup', release),
			listen(page, 'pointercancel', release),
			listen(page, 'mouseup', up),
			listen(page, 'mousemove', move),
			listen(page, 'mousedown', outside),
			listen(page, 'keydown', escape)
		];

		return () => {
			stop.forEach((each) => each());
			// A sheet removed mid-drag would leave its floating copy on the page.
			sheet.move.destroy();
		};
	}, []);

	const { rows, cols } = view.bounds;
	const keys = view.keys;
	const columns = view.columns;
	const pending = view.pendingFocus;

	useHubLayoutEffect(() => sheet.sync.reconcile(rows, cols), [rows, cols]);
	useHubLayoutEffect(() => sheet.sync.pruneDrafts(keys, columns), [keys, columns]);
	useHubLayoutEffect(() => sheet.sync.keepInsertedRows(keys), [keys]);
	useHubLayoutEffect(() => sheet.sync.leaveFilteredRow(view.filteredOut), [view.filteredOut]);
	useHubLayoutEffect(() => {
		const row = pending ? keys.indexOf(pending.rowKey) : -1;

		if (pending && row >= 0) {
			sheet.sync.applyFocus(pending, row);
		}
	}, [pending, keys]);

	const direction = view.direction;

	useHubLayoutEffect(() => sheet.measure.direction(), [direction]);
	useHubLayoutEffect(() => {
		sheet.measure.coords();
		sheet.measure.expansionToggles();
		sheet.measure.moveHandles();
		sheet.measure.columnToggles();
		sheet.measure.rowGroupToggles();
		sheet.measure.virtualViewport();
		sheet.measure.frozen();

		if (view.writingFormula && view.suggesting) {
			sheet.formula.placeSuggestions();
		}
	});
	useHubLayoutEffect(() => store.flush());
}

function HubSpreadsheetInner<TRow>(props: HubSpreadsheetProps<TRow>, ref: ForwardedRef<HubSpreadsheetHandle>) {
	const translation = useHubTranslation();
	const adapter = useContext(HUB_SPREADSHEET_CONTROLS);
	const [, repaint] = useReducer((count: number) => count + 1, 0);
	const [store] = useState(() => new SheetStore<TRow>(props));
	const [pressing, setPressing] = useState(false);
	const [suppliedEditor, setSuppliedEditor] = useState<HTMLDivElement | null>(null);
	const host = useRef<HTMLElement>(null);

	store.repaint = repaint;
	store.receive(props, !!adapter, translation.getTranslation);

	const { view, sheet } = store;

	useSheetLifecycle(store, setPressing);
	useImperativeHandle(
		ref,
		() => ({
			element: host.current!,
			focusCell: (rowKey, column) => sheet.sync.focusCell(rowKey, column),
			editCell: (rowKey, column) => sheet.sync.editCell(rowKey, column)
		}),
		[sheet]
	);

	/*
	 * A popup painted in the body is outside the cell, so the focus leaving it never bubbles through
	 * the box of the editor. It is listened for on the document, and only while one is open.
	 */
	useHubLayoutEffect(() => {
		if (!suppliedEditor) {
			return;
		}

		const page = suppliedEditor.ownerDocument;
		const onFocusOut = (event: FocusEvent) => sheet.editing.onSuppliedEditorFocusOut(event, suppliedEditor);

		page.addEventListener('focusout', onFocusOut);

		return () => page.removeEventListener('focusout', onFocusOut);
	}, [suppliedEditor]);

	const rest = Object.fromEntries(Object.entries(props).filter(([name]) => !OWN_PROPS.has(name))) as Record<string, any>;
	const { className, style, onPointerDown, ...attributes } = rest;
	const move = view.move;
	const columnWindow = view.columnWindow;
	const rowWindow = view.rowWindow;
	const drawnColumns = view.drawnColumns;
	const drawnRows = view.drawnRows;
	const groupedColumns = groupedOf(view.columnGroups);
	const groupedRows = groupedOf(view.rowGroups);
	const cellCount = drawnCellCountOf(view);
	const labelSpan = bandLabelSpanOf(view);
	const bandColumns = drawnColumns.slice(labelSpan);
	const columnKey = (col: number) => view.columns[col].key;

	/** The band above a run of grouped rows: a heading, with no cell the cursor can land on. */
	function band(row: number) {
		const found = view.bandsByRow.get(row);

		if (!found) {
			return null;
		}

		return (
			<tr key="band" className="hub-spreadsheet__band" role="row">
				{columnWindow.before > 0 && <td className="hub-spreadsheet__spacer" role="presentation" aria-hidden="true" />}
				<th className="hub-spreadsheet__band-label" role="rowheader" scope="rowgroup" colSpan={labelSpan}>
					{` ${bandLabelOf(view, found, () => sheet.cursor.say('FILTER_BLANK', {}))} `}
					<span className="hub-spreadsheet__band-count">({found.rows.length})</span>
				</th>
				{bandColumns.map((col) => (
					<td
						key={col}
						className={hubClassNames(
							'hub-spreadsheet__band-sum',
							view.columns[col].align === 'end' && 'hub-spreadsheet__band-sum--end'
						)}
						role="gridcell"
						aria-readonly="true"
					>
						{` ${bandSumOf(view, found, col)} `}
					</td>
				))}
				{columnWindow.after > 0 && <td className="hub-spreadsheet__spacer" role="presentation" aria-hidden="true" />}
			</tr>
		);
	}

	function spacerRow(height: number) {
		return (
			<tr className="hub-spreadsheet__spacer" role="presentation" aria-hidden="true">
				<td colSpan={cellCount} style={{ blockSize: height }} />
			</tr>
		);
	}

	function spacerHeader(width: number) {
		return (
			<th className="hub-spreadsheet__spacer" role="presentation" style={{ minInlineSize: width, inlineSize: width }} />
		);
	}

	return (
		<HUB_TRANSLATION_PREFIX.Provider value="HUBUI.SPREADSHEET">
			<HUB_FIELD_FEEDBACK.Provider value="tooltip">
				<HubOutletScope>
					<HubHost
						as="hub-spreadsheet"
						{...attributes}
						ref={hubMergeRefs<HTMLElement>(host, (element) => {
							store.root = element;
						})}
						className={hubClassNames(
							'hub-spreadsheet',
							view.readonly && 'hub-spreadsheet--readonly',
							view.editing && 'hub-spreadsheet--editing',
							view.writingFormula && 'hub-spreadsheet--formula',
							view.virtual && 'hub-spreadsheet--virtual',
							view.rtl && 'hub-spreadsheet--rtl',
							move !== null && 'hub-spreadsheet--moving',
							className
						)}
						dir={view.direction === 'auto' ? undefined : view.direction}
						style={
							{
								...style,
								...(move && { '--move-size': `${move.size}px`, '--move-travel': `${move.travel}px` })
							} as CSSProperties
						}
						onPointerDown={(event) => {
							setPressing(true);
							onPointerDown?.(event);
						}}
					>
						{/* A browser only sends `paste` to something editable: the shortcut parks the focus here. */}
						<textarea
							className="hub-spreadsheet__sink"
							tabIndex={-1}
							aria-hidden="true"
							readOnly
							onPaste={(event) => sheet.clipboard.onPaste(event)}
						/>
						<div className="hub-spreadsheet__status" role="status" aria-live="polite" aria-atomic="true">
							{view.announcement}
						</div>
						<div
							className="hub-spreadsheet__viewport"
							ref={(element) => {
								store.scroller = element;
							}}
							onScroll={() => sheet.measure.viewportScroll()}
						>
							<table
								className="hub-spreadsheet__table"
								role="grid"
								aria-rowcount={view.bounds.rows}
								aria-colcount={view.bounds.cols}
								aria-readonly={view.readonly || undefined}
								onKeyDown={(event) => isInside(event) && sheet.keyboard.onKeydown(keyEventOf(event))}
								onCopy={(event) => isInside(event) && sheet.clipboard.onCopy(event, false)}
								onCut={(event) => isInside(event) && sheet.clipboard.onCopy(event, true)}
							>
								<thead className="hub-spreadsheet__head">
									<tr role="row">
										{columnWindow.before > 0 && spacerHeader(columnWindow.before)}
										{drawnColumns.map((col) => (
											<SheetHeader
												key={columnKey(col)}
												store={store}
												col={col}
												grouped={groupedColumns.has(col)}
											/>
										))}
										{columnWindow.after > 0 && spacerHeader(columnWindow.after)}
									</tr>
								</thead>
								<tbody className="hub-spreadsheet__body">
									{rowWindow.before > 0 && spacerRow(rowWindow.before)}
									{drawnRows.length ? (
										drawnRows.map((row) => (
											<Fragment key={view.keys[row] ?? String(row)}>
												{band(row)}
												<tr
													key="row"
													className={hubClassNames(
														'hub-spreadsheet__row',
														isFrozenRowOf(view, row) && 'hub-spreadsheet__row--frozen',
														isRowEdgeOf(view, row) && 'hub-spreadsheet__row--frozen-edge',
														isMoveSourceOf(view, 'row', row) && 'hub-spreadsheet__move-source',
														moveShiftOf(view, 'row', row) === 'back' &&
															'hub-spreadsheet__move-back',
														moveShiftOf(view, 'row', row) === 'forward' &&
															'hub-spreadsheet__move-forward'
													)}
													role="row"
													aria-rowindex={row + 1}
												>
													{columnWindow.before > 0 && (
														<td
															className="hub-spreadsheet__spacer"
															role="presentation"
															aria-hidden="true"
														/>
													)}
													{drawnColumns.map((col) =>
														/* A cell swallowed by a merge is not drawn: its block already takes the place. */
														isHiddenCellOf(view, row, col) ? null : (
															<SheetCell
																key={columnKey(col)}
																store={store}
																row={row}
																col={col}
																grouped={groupedColumns.has(col) || groupedRows.has(row)}
																onSuppliedEditor={setSuppliedEditor}
															/>
														)
													)}
													{columnWindow.after > 0 && (
														<td
															className="hub-spreadsheet__spacer"
															role="presentation"
															aria-hidden="true"
														/>
													)}
												</tr>
												{view.hasExpansion && isExpandedOf(view, row) && (
													<tr key="expansion" className="hub-spreadsheet__expansion" role="row">
														<td
															className="hub-spreadsheet__expansion-cell"
															role="gridcell"
															colSpan={cellCount}
														>
															{props.expansion!(
																expansionContextOf(view, row, () => store.closeExpansion())
															)}
														</td>
													</tr>
												)}
											</Fragment>
										))
									) : (
										<tr className="hub-spreadsheet__row hub-spreadsheet__row--empty" role="row">
											<td
												className="hub-spreadsheet__empty"
												role="gridcell"
												colSpan={view.bounds.cols || 1}
											>
												{` ${props.emptyText ?? ''} `}
											</td>
										</tr>
									)}
									{rowWindow.after > 0 && spacerRow(rowWindow.after)}
								</tbody>
							</table>
						</div>
						{view.writingFormula && <Coords store={store} />}
						{view.expandToggle && view.hasExpansion && <ExpansionToggles store={store} />}
						{!move && !pressing && <MoveGrips store={store} />}
						{view.rowGroupToggles.length > 0 && <GroupToggles store={store} axis="row" />}
						{view.columnToggles.length > 0 && <GroupToggles store={store} axis="column" />}
						{view.suggesting && <Suggestions store={store} />}
						{view.menuAt && <ContextMenu store={store} />}
						{view.filterOpen && view.columns[view.filterOpen.col] && <FilterPanel store={store} />}
					</HubHost>
				</HubOutletScope>
			</HUB_FIELD_FEEDBACK.Provider>
		</HUB_TRANSLATION_PREFIX.Provider>
	);
}

/**
 * An editable sheet of cells: typed into, moved through with the keyboard and pasted into from a
 * spreadsheet. It reports each change and never writes to the rows it is given.
 *
 * ```tsx
 * <HubSpreadsheet rows={lines} columns={columns} rowKey={(line) => line.id} onCommit={save} />
 * ```
 */
export const HubSpreadsheet = forwardRef(HubSpreadsheetInner) as <TRow>(
	props: HubSpreadsheetProps<TRow> & { ref?: Ref<HubSpreadsheetHandle> }
) => ReactElement;
