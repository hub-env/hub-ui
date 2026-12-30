import { fireEvent, render } from '@testing-library/react';
import { HubDropdown, HubPaginableTableDropdown, type PaginableActionButton, type TableRow, type TableRowEvent } from './index';
import { MenuFilter } from './menu-filter';

const houseRow = { data: { companyId: null }, event: new MouseEvent('click') } as TableRowEvent;
const ownRow = { data: { companyId: 7 }, event: new MouseEvent('click') } as TableRowEvent;
const notOnHouseRows = (row: TableRow) => (row.data as any).companyId === null;

/** Opens the menu of one row and gives the entry drawn for the action, if it was. */
function entry(action: PaginableActionButton, row: TableRowEvent): HTMLButtonElement | null {
	const view = render(<HubPaginableTableDropdown row={row} options={{ buttons: [action] }} />);
	fireEvent.click(view.container.querySelector('button')!);
	const found = document.querySelector<HTMLButtonElement>('.hub-table-dropdown__item');
	view.unmount();
	return found;
}

describe('dropdown item state', () => {
	it('reads a boolean disabled', () => {
		expect(entry({ disabled: true }, houseRow)!.disabled).toBe(true);
	});

	it('asks a predicate about the row it is on', () => {
		expect(entry({ disabled: notOnHouseRows }, houseRow)!.disabled).toBe(true);
		expect(entry({ disabled: notOnHouseRows }, ownRow)!.disabled).toBe(false);
	});

	it('leaves an item alone when it says nothing', () => {
		expect(entry({}, ownRow)!.disabled).toBe(false);
	});

	it('does not hide every row just because hidden is a function', () => {
		expect(entry({ hidden: notOnHouseRows }, houseRow)).toBeNull();
		expect(entry({ hidden: notOnHouseRows }, ownRow)).not.toBeNull();
	});
});

describe('MenuFilterComponent', () => {
	it('writes the fallback into the form when the control holds nothing', () => {
		const onValueChange = vi.fn();
		const { container } = render(
			<MenuFilter header={{ filter: { type: 'text' } }} value={null} onValueChange={onValueChange} />
		);
		const selects = [...container.querySelectorAll('select')];

		expect(selects.map((select) => select.selectedIndex)).toEqual([0, 0]);
		expect(container.querySelectorAll('.hub-filter__rule')).toHaveLength(1);
		expect(container.querySelector('input')!.value).toBe('');
	});
});

describe('the legacy row-actions menu dresses itself', () => {
	const toggle = (color?: string) =>
		render(<HubPaginableTableDropdown options={{ buttons: [], color }} />).container.querySelector<HTMLElement>(
			'.hub-table-dropdown__toggle'
		)!;

	it('resolves the trigger colour through the design system', () => {
		const button = toggle('primary');
		expect(button.style.color).toBe('var(--hub-sys-color-primary, primary)');
		expect(button.classList).toContain('hub-table-dropdown__toggle--clear');
	});

	it('resolves the default trigger colour to a token the design system actually emits', () => {
		expect(toggle().style.color).toBe('var(--hub-sys-color-neutral, neutral)');
	});

	it('marks an item the consumer did not class with a default of its own', () => {
		expect([...entry({}, ownRow)!.classList]).toEqual(['hub-table-dropdown__item', 'hub-table-dropdown__item--default']);
	});
});

/** Opens a dropdown and gives its panel. */
function panel(): Element {
	const { container } = render(<HubDropdown button="Open" content={<li>Item</li>} />);
	fireEvent.click(container.querySelector('.hub-dropdown__toggle')!);
	return document.querySelector('.hub-dropdown__menu')!;
}

describe('the dropdown dresses itself', () => {
	it('gives its panel a name of its own instead of Bootstrap two', () => {
		const menu = panel();
		expect(menu.classList).not.toContain('dropdown-menu');
		expect(menu.classList).not.toContain('show');
	});
});

describe('paginable dropdown glass layer', () => {
	it('marks the dropdown panel as a glass surface', () => {
		expect(panel().classList).toContain('hub-glass-surface');
	});
});
