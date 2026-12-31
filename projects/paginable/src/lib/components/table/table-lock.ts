import { Directive, inject, InjectionToken, WritableSignal } from '@angular/core';

/**
 * Whether the table around is disabled. Each table provides its own; the paginator, the filter
 * dropdown and the adapter controls, which have no input for it, read it. Not exported.
 */
export const HUB_TABLE_LOCK = new InjectionToken<WritableSignal<boolean>>('HUB_TABLE_LOCK');

/**
 * Disables a button while the table that draws it is disabled. Outside a table it does nothing.
 * Kept in a directive so that the components that use it gain no member of their own.
 */
@Directive({
	selector: 'button[hubTableLock]',
	standalone: true,
	host: { '[attr.disabled]': "locked?.() ? '' : null" }
})
export class HubTableLockDirective {
	protected readonly locked = inject(HUB_TABLE_LOCK, { optional: true });
}
