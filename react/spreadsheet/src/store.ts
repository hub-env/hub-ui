/**
 * The state of one sheet, kept outside React's own so that it can be read the moment it is written.
 *
 * The logic of the sheet writes a value and reads it back, derived values included, in the same
 * event. A `useState` only shows the new value on the next render, so the state lives here and a
 * change asks React to paint again.
 */
import { buildSpanMap, equals } from 'react-hub-ui-utils';
import {
	appendGridOf,
	formulaNamesOf,
	gridOf,
	pointedRangeOf,
	rangeOf,
	selectionOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-grid-view';
import {
	bandsByRowOf,
	boundsOf,
	columnGroupsOf,
	columnWindowOf,
	drawnColumnsOf,
	drawnRowsOf,
	filteredOutOf,
	filteringOf,
	groupColumnOf,
	headersOf,
	hiddenColumnsOf,
	hiddenRowsOf,
	keysOf,
	lastDrawnRowOf,
	rowGroupsOf,
	rowWindowOf,
	shownRowsOf,
	summedColumnsOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-layout-view';
import {
	editingFieldOf,
	menuEntriesOf,
	suggestionIndexOf,
	suggestionsOf,
	writingFormulaOf
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-panel-view';
import { SheetEngine } from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-engine';
import { liveRecord } from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-record';
import type {
	SheetBindings,
	SheetColumnParts,
	SheetHost,
	SheetOutputs,
	SheetState,
	SheetView
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-types';
import { lazyLines } from './lazy-lines';
import type { HubSpreadsheetProps } from './spreadsheet.types';

/** What a sheet uses for each setting its owner leaves out. One object each, so nothing looks new. */
const DEFAULTS = {
	states: {},
	errors: {},
	invalidDrafts: {},
	decimalMark: ',',
	pageSize: 10,
	readonly: false,
	frozenColumns: 0,
	frozenRows: 0,
	spans: [],
	structure: {},
	retiredColumnKeys: [],
	direction: 'auto',
	disjointSelection: true,
	fillHandle: false,
	canUndo: false,
	canRedo: false,
	reorderableColumns: false,
	reorderableRows: false,
	columnWidths: {},
	minColumnWidth: 48,
	contextMenu: false,
	mergeable: false,
	formulas: false,
	names: {},
	virtual: false,
	rowHeight: 0,
	editOn: 'double-click',
	expandedRow: null,
	expandToggle: false,
	collapsedColumns: [],
	rowLevel: () => 0,
	collapsedRows: [],
	filters: {},
	groupBy: null
} as const;

/** The settings read straight from the props, falling back to {@link DEFAULTS}. */
const SETTINGS = [
	'rows',
	'columns',
	'rowKey',
	'states',
	'errors',
	'decimalMark',
	'pageSize',
	'readonly',
	'frozenColumns',
	'frozenRows',
	'spans',
	'structure',
	'retiredColumnKeys',
	'direction',
	'disjointSelection',
	'fillHandle',
	'canUndo',
	'canRedo',
	'reorderableColumns',
	'reorderableRows',
	'minColumnWidth',
	'contextMenu',
	'mergeable',
	'formulas',
	'names',
	'virtual',
	'rowHeight',
	'editOn',
	'expandToggle',
	'rowLevel',
	'groupBy'
] as const;

/** The values that go both ways, with the prop that hears about each. */
const BINDINGS = {
	invalidDrafts: ['defaultInvalidDrafts', 'onInvalidDraftsChange'],
	columnWidths: ['defaultColumnWidths', 'onColumnWidthsChange'],
	expandedRow: ['defaultExpandedRow', 'onExpandedRowChange'],
	collapsedColumns: ['defaultCollapsedColumns', 'onCollapsedColumnsChange'],
	collapsedRows: ['defaultCollapsedRows', 'onCollapsedRowsChange'],
	filters: ['defaultFilters', 'onFiltersChange']
} as const;

/** The state that is measured off the page: written again after every paint, mostly with the same. */
const MEASURED = new Set<keyof SheetState>([
	'columnOffsets',
	'rowOffsets',
	'suggestionsAt',
	'coordColumns',
	'coordRows',
	'expansionToggles',
	'rowHandles',
	'columnHandles',
	'columnToggles',
	'rowGroupToggles',
	'measuredColumnWidths'
]);

function initialState(): SheetState {
	return {
		active: null,
		anchor: null,
		extraRanges: [],
		pointAnchor: null,
		pointTarget: null,
		editing: false,
		draft: '',
		seed: undefined,
		invalid: false,
		announcement: '',
		fillSource: null,
		fillTarget: null,
		move: null,
		hoveredRow: null,
		hoveredColumn: null,
		menuAt: null,
		filterOpen: null,
		columnOffsets: [],
		rowOffsets: [],
		resolvedDirection: 'ltr',
		appendOpen: null,
		suggestionAt: -1,
		suggestionsAt: null,
		coordColumns: [],
		coordRows: [],
		expansionToggles: [],
		rowHandles: [],
		columnHandles: [],
		columnToggles: [],
		rowGroupToggles: [],
		scrollTop: 0,
		viewportHeight: 0,
		measuredRowHeight: 0,
		scrollLeft: 0,
		viewportWidth: 0,
		measuredColumnWidths: [],
		keptRows: new Set<string>(),
		pendingFocus: null
	};
}

/**
 * A value worked out from the view, and again only when something it read last time has changed.
 * What it read is noted as it goes, so there is no list of dependencies to keep by hand.
 *
 * Every cell asks for several of these on every paint, so between two writes the answer is the last
 * one without looking at anything.
 *
 * @param written How many times something of the view has been written.
 */
function derived<V extends object, T>(view: V, written: () => number, compute: (view: V) => T): () => T {
	let last: { readonly reads: ReadonlyMap<keyof V, unknown>; readonly value: T; at: number } | null = null;

	return () => {
		const now = written();

		if (last && (last.at === now || [...last.reads].every(([key, value]) => Object.is(view[key], value)))) {
			last.at = now;

			return last.value;
		}

		const reads = new Map<keyof V, unknown>();
		const noted = new Proxy(view, {
			get: (target, key) => {
				const name = key as keyof V;

				/* Once each: what is read for every row would otherwise be looked at again for every row. */
				if (!reads.has(name)) {
					reads.set(name, target[name]);
				}

				return reads.get(name);
			}
		});
		const value = compute(noted);

		last = { reads, value, at: now };

		return value;
	};
}

/**
 * The keys of the rows, as the same array while the rows are the same and name themselves alike. An
 * inline `rowKey` is a new function on every paint, which by itself changes nothing about the rows.
 */
function steadyKeys<T>(keys: () => readonly string[], rows: () => readonly T[]): () => readonly string[] {
	let last: { readonly rows: readonly T[]; readonly keys: readonly string[] } | null = null;

	return () => {
		const current = rows();
		const found = keys();

		if (last?.rows !== current || (last.keys !== found && !equals(last.keys, found))) {
			last = { rows: current, keys: found };
		}

		return last.keys;
	};
}

/** The state, the settings and the derived values of one sheet, and the engine that runs it. */
export class SheetStore<TRow> {
	/** The props of the last paint. */
	props: HubSpreadsheetProps<TRow>;
	/** Asks React to paint again. */
	repaint: () => void = () => undefined;
	/** The root element, once it is on the page. */
	root: HTMLElement | null = null;
	/** The scroll area, once it is on the page. */
	scroller: HTMLElement | null = null;
	/** Whether a control adapter is registered around the sheet. */
	hasControls = false;
	/** Reads a label of the dictionary by its whole key. */
	labelOf: (key: string) => unknown = () => undefined;

	/** Work to run after the next paint, and the work that paint is about to run. */
	private queued: (() => void)[] = [];
	private due: (() => void)[] = [];

	private readonly state = initialState();
	/** The two-way values the owner does not control. */
	private readonly own: Record<string, unknown> = {};
	/** What was written since the last paint, which the props do not show yet. */
	private told: Record<string, unknown> = {};
	/** Counts the writes to anything the view shows. */
	private written = 0;
	/** The filters the kept rows belong to: other filters start a new set. */
	private keptFor: unknown;
	/** The filters last given or asked for, held while the prop says the same. */
	private heldFilters: unknown;

	readonly view: SheetView<TRow>;
	readonly sheet: SheetEngine<TRow>;

	constructor(props: HubSpreadsheetProps<TRow>) {
		this.props = props;

		for (const [name, [initial]] of Object.entries(BINDINGS)) {
			this.own[name] = props[initial] ?? DEFAULTS[name as keyof typeof BINDINGS];
		}

		this.view = this.record();
		this.keptFor = this.view.filters;
		this.sheet = new SheetEngine(this.host());
	}

	/** Takes the props of the paint under way. */
	receive(props: HubSpreadsheetProps<TRow>, hasControls: boolean, labelOf: (key: string) => unknown): void {
		this.props = props;
		this.hasControls = hasControls;
		this.labelOf = labelOf;
		this.told = {};
		this.written++;
		this.due.push(...this.queued.splice(0));
	}

	/** Runs the work that was waiting for the paint that has just landed. */
	flush(): void {
		for (const work of this.due.splice(0)) {
			work();
		}
	}

	/** Whether a template was given for a column, and what its cells open onto. */
	readonly parts: SheetColumnParts<TRow> = {
		hasEditor: (key) => !!templateOf(this.props.renderEditor, key),
		hasCell: (key) => !!templateOf(this.props.renderCell, key),
		cellAction: (key) =>
			templateOf(this.props.renderCell, key) ? (templateOf(this.props.cellAction, key) ?? '') : undefined
	};

	/** The pointer is over a header: the grip of its column shows and no row's does. */
	hoverColumn(column: number): void {
		this.remember({ hoveredColumn: column, hoveredRow: null });
	}

	/** Closes whatever row is open. */
	closeExpansion(): void {
		this.publish({ expandedRow: null });
	}

	private binding(name: keyof typeof BINDINGS): unknown {
		if (name in this.told) {
			return this.told[name];
		}

		const given = this.props[name];

		if (given === undefined) {
			return this.own[name];
		}

		if (name !== 'filters') {
			return given;
		}

		// An object written inline is new on every paint, and new filters drop the rows they kept.
		if (this.heldFilters !== given && !equals(this.heldFilters, given)) {
			this.heldFilters = given;
		}

		return this.heldFilters;
	}

	private remember(changes: Partial<SheetState>): void {
		const state = this.state as unknown as Record<string, unknown>;
		let changed = false;

		for (const [name, value] of Object.entries(changes)) {
			if (name === 'keptRows') {
				this.keptFor = this.view.filters;
			}

			const same = MEASURED.has(name as keyof SheetState) ? equals(state[name], value) : Object.is(state[name], value);

			if (!same) {
				state[name] = value;
				this.written++;
				changed = true;
			}
		}

		if (changed) {
			this.repaint();
		}
	}

	private publish(changes: Partial<SheetBindings<TRow>>): void {
		for (const [key, value] of Object.entries(changes)) {
			const name = key as keyof typeof BINDINGS;

			if (Object.is(this.binding(name), value)) {
				continue;
			}

			this.told[name] = value;
			this.written++;

			if (name === 'filters') {
				this.heldFilters = value;
			}

			if (this.props[name] === undefined) {
				this.own[name] = value;
			}

			(this.props[BINDINGS[name][1]] as ((value: unknown) => void) | undefined)?.(value);
			this.repaint();
		}
	}

	private record(): SheetView<TRow> {
		const sources: Record<string, () => unknown> = {};

		for (const name of SETTINGS) {
			sources[name] = () => this.props[name] ?? DEFAULTS[name as keyof typeof DEFAULTS];
		}

		for (const name of Object.keys(BINDINGS) as (keyof typeof BINDINGS)[]) {
			sources[name] = () => this.binding(name);
		}

		for (const name of Object.keys(this.state) as (keyof SheetState)[]) {
			sources[name] = () => this.state[name];
		}

		sources['hasExpansion'] = () => !!this.props.expansion;
		sources['hasControls'] = () => this.hasControls;

		const view = {} as SheetView<TRow>;
		const written = () => this.written;
		const names = derived(view, written, (from) =>
			formulaNamesOf(from.names, (message) => {
				if (!isProduction()) {
					console.warn(message);
				}
			})
		);

		/* A filtered row stays on screen until the filters change, which is noticed on reading. */
		sources['keptRows'] = () => {
			if (this.keptFor !== view.filters) {
				this.keptFor = view.filters;
				(this.state as { keptRows: ReadonlySet<string> }).keptRows = new Set();
			}

			return this.state.keptRows;
		};

		const memo = <K extends keyof SheetView<TRow>>(name: K, compute: (from: SheetView<TRow>) => SheetView<TRow>[K]) => {
			sources[name as string] = derived(view, written, compute);
		};

		sources['keys'] = steadyKeys(derived(view, written, keysOf), () => view.rows);
		/* The texts can change with every column the same, so they are read again on each paint. */
		let named: { readonly at: number; readonly headers: readonly string[] } | null = null;
		sources['headers'] = () => {
			if (named?.at !== this.written) {
				const headers = headersOf(view, this.labelOf);
				named = { at: this.written, headers: named && equals(named.headers, headers) ? named.headers : headers };
			}

			return named.headers;
		};
		memo('bounds', boundsOf);
		memo('spanMap', (from) => buildSpanMap(from.spans));
		memo('grid', (from) => {
			const { rows, columns } = from;

			// A formula can point at any row, so a sheet that reads them needs every cell.
			if (!from.formulas) {
				return lazyLines(rows.length, (at) => columns.map((column) => column.cell(rows[at])));
			}

			return gridOf(from, () => {
				// `names` answers from its own cache: the prop is read here too, so new names are noticed.
				void from.names;

				return names();
			});
		});
		memo('appendGrid', appendGridOf);
		memo('range', rangeOf);
		memo('selection', selectionOf);
		memo('filtering', filteringOf);
		memo('filteredOut', filteredOutOf);
		memo('shownRows', shownRowsOf);
		memo('columnGroups', columnGroupsOf);
		memo('rowGroups', rowGroupsOf);
		memo('hiddenColumns', hiddenColumnsOf);
		memo('hiddenRows', hiddenRowsOf);
		memo('groupColumn', groupColumnOf);
		memo('summedColumns', summedColumnsOf);
		memo('bandsByRow', bandsByRowOf);
		memo('rowWindow', rowWindowOf);
		memo('columnWindow', columnWindowOf);
		memo('drawnRows', drawnRowsOf);
		memo('drawnColumns', drawnColumnsOf);
		memo('lastDrawnRow', lastDrawnRowOf);
		memo('menuEntries', menuEntriesOf);
		memo('suggestions', suggestionsOf);
		memo('pointedRange', pointedRangeOf);

		/* Cheap, or asking about the templates, which no dependency would notice changing. */
		sources['disjoint'] = () => view.selection.length > 1;
		sources['canMoveRows'] = () => view.reorderableRows && !view.filtering;
		sources['editingField'] = () => editingFieldOf(view, this.parts);
		sources['suggesting'] = () => view.suggestions.length > 0;
		sources['suggestionIndex'] = () => suggestionIndexOf(view);
		sources['writingFormula'] = () => writingFormulaOf(view);
		sources['pointing'] = () => !!view.pointAnchor;
		sources['rtl'] = () => view.resolvedDirection === 'rtl';

		const live = liveRecord<Record<string, unknown>>(sources);

		Object.defineProperties(view, Object.getOwnPropertyDescriptors(live));

		return view;
	}

	private host(): SheetHost<TRow> {
		return {
			view: () => this.view,
			remember: (changes) => this.remember(changes),
			publish: (changes) => this.publish(changes),
			emit: this.outputs(),
			parts: this.parts,
			element: () => this.root!,
			viewport: () => this.scroller,
			tokens: () => this.root?.querySelector<HTMLElement>('.hub-spreadsheet__tokens') ?? null,
			afterRender: (callback) => {
				this.queued.push(callback);
				// The scroll just asked for is not announced before the next paint, and that paint has to
				// draw the columns it brings into view: the work waiting for it may need one of them.
				if (this.view.virtual) this.sheet.measure.viewportScroll();
				this.repaint();
			},
			translate: (key) => this.labelOf(key)
		};
	}

	private outputs(): SheetOutputs<TRow> {
		const keep = (rows: readonly TRow[]) => this.sheet.sync.keepRows(rows.map((row) => this.view.rowKey(row)));

		return {
			commit: {
				emit: (change) => {
					keep([change.row]);
					this.props.onCommit?.(change);
				}
			},
			pasted: {
				emit: (paste) => {
					keep(paste.cells.map((cell) => cell.row));
					this.props.onPasted?.(paste);
				}
			},
			filled: {
				emit: (fill) => {
					keep(fill.cells.map((cell) => cell.row));
					this.props.onFilled?.(fill);
				}
			},
			cleared: {
				emit: (cells) => {
					keep(cells.map((cell) => cell.row));
					this.props.onCleared?.(cells);
				}
			},
			insertRequested: {
				emit: (request) => {
					this.sheet.sync.noteInsertRequest();
					this.props.onInsertRequested?.(request);
				}
			},
			opened: { emit: (cell) => this.props.onOpened?.(cell) },
			selectionChange: { emit: (range) => this.props.onSelectionChange?.(range) },
			deleteRequested: { emit: (request) => this.props.onDeleteRequested?.(request) },
			undoRequested: { emit: () => this.props.onUndoRequested?.() },
			redoRequested: { emit: () => this.props.onRedoRequested?.() },
			columnMoved: { emit: (move) => this.props.onColumnMoved?.(move) },
			rowMoved: { emit: (move) => this.props.onRowMoved?.(move) },
			mergeRequested: { emit: (request) => this.props.onMergeRequested?.(request) },
			selectionRangesChange: { emit: (ranges) => this.props.onSelectionRangesChange?.(ranges) },
			unmergeRequested: { emit: (anchors) => this.props.onUnmergeRequested?.(anchors) }
		};
	}
}

/** What a record keyed by column alias holds for one column, without reaching into its prototype. */
export function templateOf<T>(templates: Readonly<Record<string, T>> | undefined, key: string | undefined): T | undefined {
	return templates && key !== undefined && Object.prototype.hasOwnProperty.call(templates, key) ? templates[key] : undefined;
}

declare const process: { env: { NODE_ENV?: string } };

/** Bundlers replace the variable; where nothing does and there is no `process`, warnings stay on. */
function isProduction(): boolean {
	try {
		return process.env.NODE_ENV === 'production';
	} catch {
		return false;
	}
}
