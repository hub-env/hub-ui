import { SheetAppend } from './sheet-append';
import { SheetClipboard } from './sheet-clipboard';
import { SheetCursor } from './sheet-cursor';
import { SheetEditing } from './sheet-editing';
import { SheetFill } from './sheet-fill';
import { SheetFilters } from './sheet-filters';
import { SheetFormula } from './sheet-formula';
import { SheetKeyboard } from './sheet-keyboard';
import { SheetMeasure } from './sheet-measure';
import { SheetMenu } from './sheet-menu';
import { SheetMove } from './sheet-move';
import { SheetPointer } from './sheet-pointer';
import { SheetSync } from './sheet-sync';
import { SheetHost } from './sheet-types';

/**
 * Everything a sheet does, split by subject. The state, the painting and the DOM events stay with
 * whoever draws the sheet, which hands them over through the host.
 */
export class SheetEngine<TRow> {
	readonly append: SheetAppend<TRow>;
	readonly cursor: SheetCursor<TRow>;
	readonly editing: SheetEditing<TRow>;
	readonly formula: SheetFormula<TRow>;
	readonly keyboard: SheetKeyboard<TRow>;
	readonly pointer: SheetPointer<TRow>;
	readonly fill: SheetFill<TRow>;
	readonly clipboard: SheetClipboard<TRow>;
	readonly move: SheetMove<TRow>;
	readonly menu: SheetMenu<TRow>;
	readonly filters: SheetFilters<TRow>;
	readonly measure: SheetMeasure<TRow>;
	readonly sync: SheetSync<TRow>;

	constructor(host: SheetHost<TRow>) {
		this.append = new SheetAppend(host, this);
		this.cursor = new SheetCursor(host, this);
		this.editing = new SheetEditing(host, this);
		this.formula = new SheetFormula(host, this);
		this.keyboard = new SheetKeyboard(host, this);
		this.pointer = new SheetPointer(host, this);
		this.fill = new SheetFill(host, this);
		this.clipboard = new SheetClipboard(host, this);
		this.move = new SheetMove(host, this);
		this.menu = new SheetMenu(host, this);
		this.filters = new SheetFilters(host, this);
		this.measure = new SheetMeasure(host, this);
		this.sync = new SheetSync(host, this);
	}
}
