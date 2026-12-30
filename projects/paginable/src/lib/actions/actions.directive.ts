import { Directive, OnDestroy, afterNextRender, effect, inject, input, ViewContainerRef } from '@angular/core';
import { Observable, Subscription, combineLatest, isObservable, map, of } from 'rxjs';
import { TableRowEvent } from '../interfaces';
import { PaginableActionButton } from '../interfaces/paginable-action-button';
import { PaginableTableDropdown } from '../interfaces/paginable-table-dropdown';
import { HUB_PAGINABLE_ACTIONS } from './actions.token';
import { HubPaginableAction, HubPaginableActionsHandle, HubPaginableMenuPlacement } from './actions.types';
import {
	actionsConfig,
	buttonSources,
	describeButton,
	describeButtonAction,
	describeMenu,
	menuItems,
	menuSources
} from './actions.logic';

/** What a header declares in its `buttons`: single actions, menus, or both. */
type DeclaredAction = PaginableActionButton | PaginableTableDropdown;

/**
 * Draws one row's actions through the optional {@link HUB_PAGINABLE_ACTIONS} adapter.
 *
 * Place it on an `<ng-container>` inside the branch that runs only when an adapter is
 * present; the deprecated built-in markup stays in the `@else` branch. Everything the
 * adapter receives is already resolved against this row — hidden actions are gone,
 * disabled ones are plain booleans, Observable labels are strings — so an adapter never
 * has to know that a consumer may write a predicate, or a translation stream, where a
 * plain value would do.
 */
@Directive({
	selector: '[hubPaginableActions]'
})
export class HubPaginableActionsDirective<T = any> implements OnDestroy {
	/** The header's declarations, exactly as the consumer wrote them. */
	readonly actions = input.required<ReadonlyArray<DeclaredAction>>({
		alias: 'hubPaginableActions'
	});

	/** The row these actions act on. */
	readonly row = input<TableRowEvent<T>>();

	/** Whether the table is narrow enough to ask for one «more» trigger instead of every action. */
	readonly collapsed = input(false);

	/** Name of that trigger, already translated. */
	readonly moreLabel = input<string | undefined>(undefined);

	/** Where the folded menu opens, for a trigger that sits where the default side has no room. */
	readonly placement = input<HubPaginableMenuPlacement | undefined>(undefined);

	/**
	 * Runs an action instead of calling its handler with {@link row}. The batch bar needs it: a
	 * batch handler takes the selected records, which only the table holds, and there is no row.
	 */
	readonly invoke = input<((action: PaginableActionButton) => void) | null>(null);

	/** Refuses every action at once, as the batch bar does while nothing is selected. */
	readonly disabled = input(false);

	private readonly vcr = inject(ViewContainerRef);
	private readonly adapter = inject(HUB_PAGINABLE_ACTIONS, { optional: true });

	private handle: HubPaginableActionsHandle | null = null;
	private watching: Subscription | null = null;
	private rendered = false;

	constructor() {
		afterNextRender(() => {
			this.rendered = true;
			this.watch();
		});

		effect(() => {
			// Touch every input, so a new row, a new declaration or a change of width rebuilds the description.
			this.actions();
			this.row();
			this.collapsed();
			this.moreLabel();
			this.placement();
			this.invoke();
			this.disabled();
			if (this.rendered) {
				this.watch();
			}
		});
	}

	ngOnDestroy(): void {
		this.watching?.unsubscribe();
		this.handle?.destroy();
		this.handle = null;
	}

	/**
	 * Describes the cell and redraws it whenever any part of the description answers.
	 *
	 * Flags and labels may both be Observables — a predicate returning a stream, a title
	 * carrying a translation — so the cell is composed rather than read: each action
	 * becomes an Observable of its own resolved shape, and the cell is what they say
	 * together. The alternative, reading a flat list by index, breaks the first time an
	 * action gains a field.
	 */
	private watch(): void {
		if (!this.adapter) {
			return;
		}

		this.watching?.unsubscribe();

		const declared = this.actions() ?? [];
		const row = this.row();

		if (!declared.length) {
			this.push([]);
			return;
		}

		this.watching = combineLatest(declared.map((action) => this.describeAction(action, row))).subscribe((described) =>
			this.push(described)
		);
	}

	/** One declaration, resolved for this row, or `null` when it is hidden here. */
	private describeAction(action: DeclaredAction, row: TableRowEvent<T> | undefined): Observable<HubPaginableAction | null> {
		const items = menuItems(action);

		if (!items.length) {
			const button = action as PaginableActionButton;
			return combineLatest([this.describeItem(button, row), this.answer(button.holdLabel)]).pipe(
				map(([item, holdLabel]) => describeButtonAction(button, item, holdLabel as string | undefined))
			);
		}

		const menu = action as PaginableTableDropdown;
		return combineLatest([
			combineLatest(menuSources(menu, row).map((source) => this.answer(source))),
			combineLatest(items.map((item) => this.describeItem(item as PaginableActionButton, row)))
		]).pipe(map(([own, described]) => describeMenu(menu, own, described, this.disabled())));
	}

	/** One action, resolved, or `null` when this row does not offer it. */
	private describeItem(action: PaginableActionButton, row: TableRowEvent<T> | undefined) {
		const context = { row, invoke: this.invoke(), disabled: this.disabled() };

		return combineLatest(buttonSources(action, row).map((source) => this.answer(source))).pipe(
			map((values) => describeButton(action, values, context))
		);
	}

	/** Creates the actions on the first description and updates them thereafter. */
	private push(described: ReadonlyArray<HubPaginableAction | null>): void {
		const config = actionsConfig(described, {
			collapsed: this.collapsed(),
			moreLabel: this.moreLabel(),
			placement: this.placement()
		});

		if (this.handle) {
			this.handle.update(config);
			return;
		}

		this.handle = this.adapter!.create(this.vcr, config);
	}

	/** A flag or a text a consumer may have declared as a value or as a stream, always as a stream. */
	private answer(value: unknown): Observable<any> {
		return isObservable(value) ? value : of(value);
	}
}
