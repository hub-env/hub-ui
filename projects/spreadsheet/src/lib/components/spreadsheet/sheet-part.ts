import type { SheetEngine } from './sheet-engine';
import { SheetHost, SheetView } from './sheet-types';

/** One subject of what a sheet does, reaching the others through the engine that holds them all. */
export abstract class SheetPart<TRow> {
	constructor(
		protected readonly host: SheetHost<TRow>,
		protected readonly sheet: SheetEngine<TRow>
	) {}

	protected get view(): SheetView<TRow> {
		return this.host.view();
	}
}
