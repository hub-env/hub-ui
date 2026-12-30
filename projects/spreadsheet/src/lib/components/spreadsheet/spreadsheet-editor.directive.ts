import { Directive, TemplateRef, inject, input } from '@angular/core';
import type { HubSpreadsheetEditorContext } from './sheet-contexts';

export type { HubSpreadsheetEditorContext };

/**
 * Replaces the editor of one column with a template of your own.
 *
 * The sheet ships editors for the kinds it knows — a field for text and figures, a list for a
 * column with options, a date field, a checkbox — and this is how a column gets something else:
 * a `hub-select` with a search box, a picker of your own, anything that can report a value.
 *
 * ```html
 * <hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey">
 *   <ng-template hubSpreadsheetEditor="supplier" let-value let-ctx="commit">
 *     <hub-select [options]="suppliers()" [ngModel]="value" (ngModelChange)="ctx($event)" />
 *   </ng-template>
 * </hub-spreadsheet>
 * ```
 *
 * The template reports a value through `commit`, or walks away through `cancel`. The sheet closes it
 * too, the way it closes its own editor: `Escape` closes it as it was, unless a list inside it was
 * open (`aria-expanded="true"`), which Escape closes first; `Tab` commits what `draft` holds and
 * moves sideways; and focus going anywhere else does the same without moving. Focus that stays in
 * the editor, or goes into the popup one of its controls names through `aria-controls` or
 * `aria-owns` — a list hanging on `<body>`, as `hub-select` draws it — keeps it open, so a picker
 * still takes as many clicks as it needs. Every other key is the editor's: the grid neither moves
 * nor types on it, `Enter` included.
 */
@Directive({
	selector: '[hubSpreadsheetEditor]',
	standalone: true
})
export class HubSpreadsheetEditorDirective<TRow = unknown> {
	/** The alias of the column this editor belongs to. */
	readonly column = input.required<string>({ alias: 'hubSpreadsheetEditor' });

	/**
	 * The same rows the sheet is given, only so the compiler knows what a row is here.
	 *
	 * Nothing reads it. A template is compiled on its own, with no way of knowing which sheet will
	 * mount it, so `let-row` arrives as `unknown` and every use of it needs a cast. Handing the
	 * rows over is how Angular's own structural directives solve this, and it costs one binding.
	 */
	readonly rows = input<readonly TRow[]>([], { alias: 'hubSpreadsheetEditorRows' });

	readonly template = inject<TemplateRef<HubSpreadsheetEditorContext<TRow>>>(TemplateRef);

	/** Lets Angular narrow `let-` bindings inside the template to the real context type. */
	static ngTemplateContextGuard<TRow>(
		_directive: HubSpreadsheetEditorDirective<TRow>,
		_context: unknown
	): _context is HubSpreadsheetEditorContext<TRow> {
		return true;
	}
}
