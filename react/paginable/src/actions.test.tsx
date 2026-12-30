import { render } from '@testing-library/react';
import {
	HubPaginableActionsProvider,
	useHubPaginableActions,
	type HubPaginableActionsConfig,
	type HubPaginableActionsHandle,
	type PaginableActionButton,
	type PaginableTableDropdown
} from './index';
import type { HubPaginableButtonAction, HubPaginableMenuAction } from './index';
import type { TableRow, TableRowEvent } from './index';

type Actions = ReadonlyArray<PaginableActionButton | PaginableTableDropdown>;

const houseRow = { data: { companyId: null }, event: new MouseEvent('click') } as TableRowEvent;
const ownRow = { data: { companyId: 7 }, event: new MouseEvent('click') } as TableRowEvent;
const notOnHouseRows = (row: TableRow) => (row.data as any).companyId === null;

/** A text that arrives through a subscription. */
const streamOf = (value: string) => ({
	subscribe: (next: (value: string) => void) => {
		next(value);
		return { unsubscribe: () => undefined };
	}
});

function Cell({ actions, row }: { actions: Actions; row: TableRowEvent }) {
	return <div {...useHubPaginableActions(actions, { row })} />;
}

/** Draws the actions through an adapter that records every description it is handed. */
function paint() {
	const seen: HubPaginableActionsConfig[] = [];
	const create = vi.fn((_: Element, config: HubPaginableActionsConfig): HubPaginableActionsHandle => {
		seen.push(config);
		return { update: (next) => void seen.push(next), destroy: () => undefined };
	});
	const adapter = { create };
	const tree = (actions: Actions, row: TableRowEvent) => (
		<HubPaginableActionsProvider adapter={adapter}>
			<Cell actions={actions} row={row} />
		</HubPaginableActionsProvider>
	);
	const view = render(tree([], ownRow));
	const latest = () => seen[seen.length - 1];
	return {
		seen,
		create,
		latest,
		button: (index = 0) => latest().actions[index] as HubPaginableButtonAction,
		draw: (actions: Actions, row: TableRowEvent) => view.rerender(tree(actions, row))
	};
}

describe('row actions through an adapter', () => {
	it('describes a plain action with what the consumer declared', () => {
		const { draw, latest } = paint();
		draw(
			[{ icon: 'icon--ph--eye', tooltip: 'Preview', variant: 'soft', color: 'secondary', handler: () => undefined }],
			ownRow
		);

		expect(latest().actions.length).toBe(1);
		expect(latest().actions[0]).toEqual(
			expect.objectContaining({
				kind: 'button',
				icon: 'icon--ph--eye',
				tooltip: 'Preview',
				variant: 'soft',
				color: 'secondary',
				disabled: false
			})
		);
	});

	it('leaves out an action this row does not offer', () => {
		const { draw, latest } = paint();
		draw(
			[
				{ icon: 'icon--ph--eye', handler: () => undefined },
				{ icon: 'icon--ph--trash', hidden: notOnHouseRows, handler: () => undefined }
			],
			houseRow
		);

		expect(latest().actions.map((action: any) => action.icon)).toEqual(['icon--ph--eye']);
	});

	it('resolves a predicate into a plain boolean the adapter can draw', () => {
		const { draw, button } = paint();
		const actions = [{ icon: 'icon--ph--trash', disabled: notOnHouseRows, handler: () => undefined }];

		draw(actions, houseRow);
		expect(button().disabled).toBe(true);

		draw(actions, ownRow);
		expect(button().disabled).toBe(false);
	});

	it('forwards hold-to-confirm and its label to the adapter', () => {
		const { draw, button } = paint();
		draw(
			[
				{
					icon: 'icon--ph--trash',
					holdToConfirm: true,
					holdLabel: streamOf('Mantén pulsado'),
					handler: () => undefined
				},
				{ icon: 'icon--ph--eye', handler: () => undefined }
			],
			ownRow
		);

		expect(button(0)).toEqual(expect.objectContaining({ holdToConfirm: true, holdLabel: 'Mantén pulsado' }));
		expect(button(1).holdToConfirm).toBeUndefined();
	});

	it('resolves a label declared as a stream', () => {
		const { draw, latest } = paint();
		draw([{ icon: 'icon--ph--pencil', label: streamOf('Editar'), handler: () => undefined }], ownRow);

		expect(latest().actions[0].label).toBe('Editar');
	});

	it('describes a menu with the actions inside it', () => {
		const { draw, latest } = paint();
		draw(
			[
				{
					icon: 'icon--ph--dots-three-vertical',
					tooltip: 'More',
					position: 'end',
					buttons: [
						{ icon: 'icon--ph--pencil', label: 'Edit', disabled: notOnHouseRows, handler: () => undefined },
						{ icon: 'icon--ph--copy', label: 'Duplicate', handler: () => undefined }
					]
				}
			],
			houseRow
		);

		const menu = latest().actions[0] as HubPaginableMenuAction;

		expect(menu.kind).toBe('menu');
		expect(menu.placement).toBe('bottom-end');
		expect(menu.items.map((item) => item.label)).toEqual(['Edit', 'Duplicate']);
		expect(menu.items[0].disabled).toBe(true);
		expect(menu.items[1].disabled).toBe(false);
	});

	it('hides a menu item only on the rows it names', () => {
		const { draw, latest } = paint();
		const actions = [
			{
				buttons: [
					{ label: 'Edit', hidden: notOnHouseRows, handler: () => undefined },
					{ label: 'Duplicate', handler: () => undefined }
				]
			} as PaginableTableDropdown
		];
		const labels = () => (latest().actions[0] as HubPaginableMenuAction).items.map((item) => item.label);

		draw(actions, houseRow);
		expect(labels()).toEqual(['Duplicate']);

		draw(actions, ownRow);
		expect(labels()).toEqual(['Edit', 'Duplicate']);
	});

	it('runs the consumer handler against the row it was drawn for', () => {
		const { draw, button } = paint();
		let calledWith: TableRowEvent | null = null;
		draw([{ icon: 'icon--ph--eye', handler: (row: any) => (calledWith = row) }], ownRow);

		button().onSelect();

		expect(calledWith).toBe(ownRow);
	});

	it('does not run the handler of an action this row refuses', () => {
		const { draw, button } = paint();
		let ran = false;
		draw([{ icon: 'icon--ph--trash', disabled: notOnHouseRows, handler: () => (ran = true) }], houseRow);

		button().onSelect();

		expect(ran).toBe(false);
	});

	it('updates the existing actions instead of creating them again', () => {
		const { draw, button, seen, create } = paint();
		const actions = [{ icon: 'icon--ph--trash', disabled: notOnHouseRows, handler: () => undefined }];

		draw(actions, ownRow);
		const afterFirst = seen.length;

		draw(actions, houseRow);

		expect(seen.length).toBeGreaterThan(afterFirst);
		expect(create).toHaveBeenCalledTimes(1);
		expect(button().disabled).toBe(true);
	});
});
