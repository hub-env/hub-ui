import { Directive, TemplateRef, inject } from '@angular/core';

/** What a `hubTableCard` template receives for each record. */
export interface HubTableCardContext<T = any> {
	/** The record, so `let-row` binds it. */
	$implicit: T;
	/** Position of the record within the rows on screen. */
	index: number;
}

/**
 * Marks the `<ng-template>` that composes one card when `<hub-table>` draws its records as a list
 * or a grid. The table keeps the selection box and the row actions around it, and the row click
 * keeps working, so the template only describes the record.
 *
 * ```html
 * <hub-table [list]="'sm'" [grid]="'lg'" [headers]="headers" [data]="rows">
 *   <ng-template hubTableCard let-row let-index="index">
 *     <strong>{{ row.name }}</strong>
 *   </ng-template>
 * </hub-table>
 * ```
 */
@Directive({
	selector: 'ng-template[hubTableCard]',
	standalone: true
})
export class HubTableCardDirective<T = any> {
	/** The projected template, drawn once per record. */
	readonly templateRef = inject<TemplateRef<HubTableCardContext<T>>>(TemplateRef);

	/** Types `let-row` and `index` inside the template. */
	static ngTemplateContextGuard<T>(
		_directive: HubTableCardDirective<T>,
		_context: unknown
	): _context is HubTableCardContext<T> {
		return true;
	}
}
