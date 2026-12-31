import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { act, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { HUB_FIELD_FEEDBACK } from 'react-hub-ui-utils';
import { vi } from 'vitest';
import {
	arSpreadsheetLocale,
	deSpreadsheetLocale,
	enSpreadsheetLocale,
	esSpreadsheetLocale,
	frSpreadsheetLocale,
	HubSpreadsheet,
	HubSpreadsheetControlsProvider,
	jaSpreadsheetLocale,
	parseClipboardTable,
	ruSpreadsheetLocale,
	serialiseClipboardTable,
	zhSpreadsheetLocale,
	type HubSpreadsheetColumn,
	type HubSpreadsheetControlsAdapter,
	type HubSpreadsheetPaste,
	type HubSpreadsheetProps
} from './index';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

interface Line {
	id: string;
	product: string;
}

const lines: Line[] = [
	{ id: 'a', product: 'Tornillo' },
	{ id: 'b', product: 'Arandela' },
	{ id: 'c', product: 'Tuerca' }
];

const columns: HubSpreadsheetColumn<Line>[] = [
	{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) }
];

let host: HTMLElement;
let root: Root;

beforeEach(() => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});

afterEach(async () => {
	await act(async () => root.unmount());
	host.remove();
});

const render = (node: React.ReactNode) => act(async () => root.render(node));
const cell = (row: number, col: number) => host.querySelector<HTMLElement>(`[data-cell="${row}-${col}"]`)!;
const mouse = (target: HTMLElement, type: string) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));

describe('HubSpreadsheetComponent', () => {
	/* The generated stylesheet scopes by class where Angular adds an attribute to every element. */
	describe('the cursor never spills out of its cell', () => {
		let css: string;

		beforeAll(() => {
			execFileSync('node', ['react/styles.mjs', 'spreadsheet'], { stdio: 'ignore' });
			css = readFileSync('dist/react/spreadsheet/styles.css', 'utf8');
			/* Compiling the stylesheet takes longer than a hook is given on a busy machine. */
		}, 60_000);

		/** The body of the rule that dresses a class by itself, however many times its selector repeats it. */
		function ruleOf(name: string): string {
			const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, selector]) =>
				new RegExp(`^(\\.${name})+$`).test(selector.replace(/\/\*[\s\S]*?\*\//g, '').trim())
			);

			return found?.[2] ?? '';
		}

		it('lays the editor over the cell borders, so the mark is the same thickness all round', () => {
			for (const editor of ['hub-spreadsheet__editor', 'hub-spreadsheet__custom-editor']) {
				const rule = ruleOf(editor);

				expect(rule).toContain('--hub-spreadsheet-cell-edge-block');
				expect(rule).toContain('--hub-spreadsheet-cell-edge-inline');
				expect(rule).not.toMatch(/inline-size:\s*100%/);
			}
		});
	});

	describe('column kinds and their editors', () => {
		let css: string;

		beforeAll(() => {
			execFileSync('node', ['react/styles.mjs', 'spreadsheet'], { stdio: 'ignore' });
			css = readFileSync('dist/react/spreadsheet/styles.css', 'utf8');
		}, 60_000);

		it('shows that mark only on the cell in hand or under the pointer', () => {
			const hidden = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, selector]) =>
				/(^|\s)(\.hub-spreadsheet__affordance)+\s*$/.test(selector.trim())
			);

			expect(hidden?.[2]).toContain('opacity: 0');
			expect(css).toMatch(/hub-spreadsheet__cell[^{]*:hover[^{]*hub-spreadsheet__affordance/);
			expect(css).toMatch(/hub-spreadsheet__cell--active[^{]*hub-spreadsheet__affordance/);
		});
	});

	describe('the clipboard', () => {
		describe('a block longer than the sheet', () => {
			it('asks for the rows it runs past and is pasted whole once they arrive', async () => {
				const inserts: unknown[] = [];
				const pastes: HubSpreadsheetPaste<Line>[] = [];

				/* An owner that keeps the rows in state and adds them as it is asked. */
				function Owner() {
					const [rows, setRows] = useState(lines);

					return (
						<HubSpreadsheet
							rows={rows}
							columns={columns}
							rowKey={(line) => line.id}
							structure={{ insertRows: true }}
							onInsertRequested={(request) => {
								inserts.push(request);
								setRows((held) => [
									...held,
									...Array.from({ length: request.count }, (_, i) => ({ id: `n${i}`, product: '' }))
								]);
							}}
							onPasted={(paste) => pastes.push(paste)}
						/>
					);
				}

				await render(<Owner />);
				await act(async () => mouse(cell(2, 0), 'mousedown'));

				const paste = new Event('paste', { bubbles: true, cancelable: true });

				Object.defineProperty(paste, 'clipboardData', {
					value: {
						getData: (type: string) => (type === 'text/plain' ? 'Uno\nDos\nTres\nCuatro' : ''),
						setData: vi.fn()
					}
				});
				await act(async () => void host.querySelector('.hub-spreadsheet__sink')!.dispatchEvent(paste));

				expect(inserts).toEqual([{ axis: 'row', at: 3, count: 3 }]);
				expect(pastes).toHaveLength(1);
				expect(pastes[0].cells.map((c) => [c.coords.row, c.value])).toEqual([
					[2, 'Uno'],
					[3, 'Dos'],
					[4, 'Tres'],
					[5, 'Cuatro']
				]);
				expect(pastes[0].skipped).toBe(0);
			});
		});
	});

	describe('an editor supplied by the host, closed like the sheet’s own', () => {
		it('is not handed the focus back to the cell by the clicks that opened it', async () => {
			const renderEditor: HubSpreadsheetProps<Line>['renderEditor'] = { product: () => <input className="mine" /> };

			await render(
				<HubSpreadsheet rows={lines} columns={columns} rowKey={(line) => line.id} renderEditor={renderEditor} />
			);

			const cellFocus = vi.spyOn(cell(0, 0), 'focus');

			/* In one go, so what each click asks for runs after the paint that opens the editor. */
			await act(async () => {
				mouse(cell(0, 0), 'mousedown');
				mouse(cell(0, 0), 'mouseup');
				mouse(cell(0, 0), 'dblclick');
			});

			expect(cellFocus).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(host.querySelector('input.mine'));
		});
	});

	describe('where the focus ends up', () => {
		it('stays on the cell when a control inside it is pressed', async () => {
			vi.useFakeTimers();

			await render(
				<HubSpreadsheet
					rows={lines}
					columns={columns}
					rowKey={(line) => line.id}
					renderCell={{ product: () => <button type="button">Open</button> }}
				/>
			);

			const button = cell(1, 0).querySelector('button')!;

			await act(async () => void mouse(button, 'mousedown'));
			// What a browser does once the press has been handled.
			await act(async () => button.focus());
			await act(async () => void vi.runAllTimers());

			expect(document.activeElement).toBe(cell(1, 0));
			vi.useRealTimers();
		});

		it('reaches a column that a virtual sheet had not drawn yet', async () => {
			const scrolled = new WeakMap<Element, number>();
			const spies = [
				vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300),
				vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(200),
				vi
					.spyOn(Element.prototype, 'getBoundingClientRect')
					.mockReturnValue({ width: 100, height: 30, top: 0, left: 0, right: 100, bottom: 30 } as DOMRect)
			];

			Object.defineProperty(HTMLElement.prototype, 'scrollLeft', {
				configurable: true,
				get(this: Element) {
					return scrolled.get(this) ?? 0;
				},
				set(this: Element, value: number) {
					scrolled.set(this, value);
				}
			});

			const wide: HubSpreadsheetColumn<Line>[] = Array.from({ length: 40 }, (_, at) => ({
				key: `c${at}`,
				header: `C${at}`,
				cell: (row) => ({ value: row.product })
			}));

			await render(<HubSpreadsheet rows={lines} columns={wide} rowKey={(line) => line.id} virtual />);
			await act(async () => void mouse(cell(0, 0), 'mousedown'));
			expect(cell(0, 39)).toBeNull();

			await act(async () => void cell(0, 0).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })));

			expect(document.activeElement).toBe(cell(0, 39));
			delete (HTMLElement.prototype as { scrollLeft?: number }).scrollLeft;
			spies.forEach((spy) => spy.mockRestore());
		});
	});

	describe('a control adapter', () => {
		it('paints in the outlet it is given, which reads the contexts of the sheet', async () => {
			const Probe = () => <em>{useContext(HUB_FIELD_FEEDBACK)}</em>;
			const adapter: HubSpreadsheetControlsAdapter = {
				create(container, _config, outlet) {
					const entry = outlet!.open(<Probe />, container);

					return { setValue: () => {}, destroy: () => entry.close() };
				}
			};
			const listed: HubSpreadsheetColumn<Line>[] = [
				{ ...columns[0], kind: 'select', options: [{ value: 'Tornillo', label: 'Tornillo' }] }
			];

			await render(
				<HubSpreadsheetControlsProvider adapter={adapter}>
					<HubSpreadsheet rows={lines} columns={listed} rowKey={(line) => line.id} />
				</HubSpreadsheetControlsProvider>
			);
			await act(async () => void mouse(cell(0, 0), 'mousedown'));
			await act(async () => void mouse(cell(0, 0), 'dblclick'));

			expect(host.querySelector('em')?.textContent).toBe('tooltip');
		});
	});

	describe('the contexts of the render props', () => {
		it('give the value and the column under their own names', async () => {
			await render(
				<HubSpreadsheet
					rows={lines}
					columns={columns}
					rowKey={(line) => line.id}
					renderCell={{ product: ({ value }) => <b>{String(value)}</b> }}
					renderHeader={{ product: ({ column }) => <i>{column.header}</i> }}
					renderEditor={{ product: ({ value }) => <input className="mine" defaultValue={String(value)} /> }}
				/>
			);

			expect(host.querySelector('b')!.textContent).toBe('Tornillo');
			expect(host.querySelector('i')!.textContent).toBe('Producto');

			await act(async () => void mouse(cell(1, 0), 'mousedown'));
			await act(async () => void mouse(cell(1, 0), 'dblclick'));

			expect(host.querySelector<HTMLInputElement>('input.mine')!.value).toBe('Arandela');
		});
	});

	describe('what React changes under a mounted sheet', () => {
		const rowKey = (line: Line) => line.id;
		const open = async (row: number) => {
			await act(async () => void mouse(cell(row, 0), 'mousedown'));
			await act(async () => void mouse(cell(row, 0), 'dblclick'));
		};

		it('works formulas out again when only the named values change', async () => {
			const priced: HubSpreadsheetColumn<Line>[] = [{ ...columns[0], cell: () => ({ value: '=Vat*100' }) }];
			const rows = [lines[0]];
			const at = (Vat: number) => (
				<HubSpreadsheet rows={rows} columns={priced} rowKey={rowKey} formulas names={{ Vat }} />
			);

			await render(at(2));
			expect(cell(0, 0).textContent).toBe('200');

			await render(at(3));
			expect(cell(0, 0).textContent).toBe('300');
		});

		it('asks the columns of a virtual sheet only about the rows it draws', async () => {
			const many = Array.from({ length: 2000 }, (_, at) => ({ id: `r${at}`, product: `P${at}` }));
			const asked = new Set<string>();
			const watched: HubSpreadsheetColumn<Line>[] = [
				{ ...columns[0], cell: (row) => (asked.add(row.id), { value: row.product, editable: true }) }
			];
			const at = (rows: Line[]) => <HubSpreadsheet rows={rows} columns={watched} rowKey={rowKey} virtual />;

			await render(at(many));
			asked.clear();
			await render(at(many.map((row, index) => (index ? row : { ...row, product: 'New' }))));

			expect(cell(0, 0).textContent).toBe('New');
			expect(asked.size).toBeLessThan(200);
		});

		it('keeps an edited row on screen while filters written inline say the same', async () => {
			const filterable: HubSpreadsheetColumn<Line>[] = [{ ...columns[0], filterable: true }];

			function Owner() {
				const [rows, setRows] = useState(lines);

				return (
					<HubSpreadsheet
						rows={rows}
						columns={filterable}
						rowKey={rowKey}
						filters={{ product: { contains: 'Tor' } }}
						onCommit={(change) =>
							setRows((held) =>
								held.map((line) =>
									line.id === change.row.id ? { ...line, product: String(change.value) } : line
								)
							)
						}
					/>
				);
			}

			await render(<Owner />);
			await open(0);

			const input = host.querySelector<HTMLInputElement>('input.hub-spreadsheet__editor')!;

			input.value = 'Clavo';
			await act(async () => void input.dispatchEvent(new Event('input', { bubbles: true })));
			await act(async () => void input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));

			expect(cell(0, 0)?.textContent).toBe('Clavo');
		});

		it('leaves the clipboard of what a cell paints in a portal alone', async () => {
			const outside = document.body.appendChild(document.createElement('div'));

			await render(
				<HubSpreadsheet
					rows={lines}
					columns={columns}
					rowKey={rowKey}
					renderCell={{
						product: ({ row }) => (row.id === 'b' ? createPortal(<input />, outside) : row.product)
					}}
				/>
			);
			await act(async () => void mouse(cell(0, 0), 'mousedown'));

			for (const type of ['copy', 'cut']) {
				const event = new Event(type, { bubbles: true, cancelable: true });
				const setData = vi.fn();

				Object.defineProperty(event, 'clipboardData', { value: { getData: () => '', setData } });
				await act(async () => void outside.querySelector('input')!.dispatchEvent(event));

				expect(event.defaultPrevented).toBe(false);
				expect(setData).not.toHaveBeenCalled();
			}

			outside.remove();
		});

		it('survives rows taken away from under an open list of a sheet with formulas', async () => {
			const listed: HubSpreadsheetColumn<Line>[] = [
				{ ...columns[0], kind: 'select', options: [{ value: 'Tuerca', label: 'Tuerca' }] }
			];
			const adapter: HubSpreadsheetControlsAdapter = {
				create: () => ({ setValue: () => {}, destroy: () => {} })
			};
			const at = (rows: Line[]) => (
				<HubSpreadsheetControlsProvider adapter={adapter}>
					<HubSpreadsheet rows={rows} columns={listed} rowKey={rowKey} formulas />
				</HubSpreadsheetControlsProvider>
			);

			await render(at(lines));
			await open(2);
			await render(at(lines.slice(0, 1)));

			expect(host.querySelectorAll('td[data-cell]')).toHaveLength(1);
		});
	});

	describe('what a sheet does, one feature at a time', () => {
		const rowKey = (line: Line) => line.id;
		const text: HubSpreadsheetColumn<Line> = columns[0];
		const sheet = (props: Partial<HubSpreadsheetProps<Line>> = {}) =>
			render(<HubSpreadsheet rows={lines} columns={columns} rowKey={rowKey} {...props} />);
		const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}) =>
			act(async () => {
				target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
			});
		const pick = (row: number, col: number) =>
			act(async () => {
				mouse(cell(row, col), 'mousedown');
				mouse(cell(row, col), 'mouseup');
			});
		const current = () => host.querySelector('.hub-spreadsheet__cell--active')?.getAttribute('data-cell');
		const selected = () => [...host.querySelectorAll('[aria-selected="true"]')].map((one) => one.getAttribute('data-cell'));
		const two: HubSpreadsheetColumn<Line>[] = [text, { ...text, key: 'again', header: 'Otra' }];

		it('draws the secondary line under the value and mutes the cell that asks for it', async () => {
			await sheet({
				columns: [{ ...text, cell: (row) => ({ value: row.product, secondary: 'ref ' + row.id, muted: true }) }]
			});

			expect(cell(0, 0).querySelector('.hub-spreadsheet__secondary')!.textContent).toBe('ref a');
			expect(cell(0, 0).className).toContain('hub-spreadsheet__cell--muted');
		});

		it('prints the header of a column marked translate as it is given when there is no text for it', async () => {
			await sheet({ columns: [{ ...text, header: 'LINES.PRODUCT', translate: true }] });

			expect(host.querySelector('th')!.textContent!.trim()).toBe('LINES.PRODUCT');
		});

		it('writes text, numbers and currency columns, and aligns them and floors their width as asked', async () => {
			await sheet({
				columns: [
					text,
					{ key: 'n', header: 'N', kind: 'number', align: 'center', cell: () => ({ value: 1.5 }) },
					{ key: 'c', header: 'C', kind: 'currency', align: 'end', minWidth: '8rem', cell: () => ({ value: 2 }) }
				]
			});

			expect([0, 1, 2].map((col) => cell(0, col).textContent)).toEqual(['Tornillo', '1.5', '2']);
			expect(cell(0, 1).className).toContain('hub-spreadsheet__cell--center');
			expect(cell(0, 2).className).toContain('hub-spreadsheet__cell--end');
			expect(host.querySelectorAll('th')[2].style.minWidth).toBe('8rem');
		});

		it('hides a header from sight while it keeps naming its column', async () => {
			await sheet({ columns: [{ ...text, headerHidden: true }] });

			const title = host.querySelector('th span')!;

			expect(title.className).toBe('hub-spreadsheet__header-text--hidden');
			expect(title.textContent!.trim()).toBe('Producto');
		});

		it('travels pageSize rows with Page Down and Page Up, and to the ends of a row with Home and End', async () => {
			await sheet({ columns: two, pageSize: 2 });
			await pick(0, 0);

			await press(cell(0, 0), 'PageDown');
			expect(current()).toBe('2-0');
			await press(cell(2, 0), 'PageUp');
			expect(current()).toBe('0-0');
			await press(cell(0, 0), 'End');
			expect(current()).toBe('0-1');
			await press(cell(0, 1), 'Home');
			expect(current()).toBe('0-0');
		});

		it('falls onto the next row with Tab at the edge', async () => {
			await sheet({ columns: two });
			await pick(0, 1);
			await press(cell(0, 1), 'Tab');

			expect(current()).toBe('1-0');
		});

		it('commits and moves right with Tab in its own editor', async () => {
			const commits: unknown[] = [];

			await sheet({ columns: two, onCommit: (change) => commits.push(change.value) });
			await pick(0, 0);
			await press(cell(0, 0), 'F2');

			const input = host.querySelector<HTMLInputElement>('input.hub-spreadsheet__editor')!;

			input.value = 'Clavo';
			await act(async () => void input.dispatchEvent(new Event('input', { bubbles: true })));
			await press(input, 'Tab');

			expect(commits).toEqual(['Clavo']);
			expect(current()).toBe('0-1');
		});

		it('leaves the Enter of an input method alone when its only mark is the key code 229', async () => {
			await sheet();
			await pick(0, 0);
			await press(cell(0, 0), 'F2');

			const input = host.querySelector<HTMLInputElement>('input.hub-spreadsheet__editor')!;

			await press(input, 'Enter', { keyCode: 229 });

			expect(host.querySelector('input.hub-spreadsheet__editor')).toBe(input);
		});

		it('stretches the selection as the pointer is dragged', async () => {
			await sheet({ columns: two });
			await act(async () => void mouse(cell(0, 0), 'mousedown'));
			await act(async () => void cell(1, 1).dispatchEvent(new MouseEvent('mouseenter')));
			await act(async () => void mouse(cell(1, 1), 'mouseup'));

			expect(selected()).toEqual(['0-0', '0-1', '1-0', '1-1']);
		});

		it('picks the column with Ctrl+Space and the row with Shift+Space', async () => {
			await sheet({ columns: two });
			await pick(1, 0);
			await press(cell(1, 0), ' ', { ctrlKey: true });
			expect(selected()).toEqual(['0-0', '1-0', '2-0']);

			await pick(1, 0);
			await press(cell(1, 0), ' ', { shiftKey: true });
			expect(selected()).toEqual(['1-0', '1-1']);
		});

		it('quotes tabs and line breaks on the way out and reads them back', () => {
			const rows = [['a\tb', 'c\nd', 'say "x"']];
			const { text: plain } = serialiseClipboardTable(rows);

			expect(parseClipboardTable({ text: plain, html: '' }).map((line) => line.map((one) => one.text))).toEqual(rows);
		});

		it('brings the labels of the menu in eight languages, none of them short', () => {
			const all = [
				enSpreadsheetLocale,
				esSpreadsheetLocale,
				frSpreadsheetLocale,
				deSpreadsheetLocale,
				ruSpreadsheetLocale,
				jaSpreadsheetLocale,
				zhSpreadsheetLocale,
				arSpreadsheetLocale
			];

			expect(all.map((one) => one.lang)).toEqual(['en', 'es', 'fr', 'de', 'ru', 'ja', 'zh', 'ar']);

			for (const one of all) {
				expect(Object.keys(one.data)).toEqual(Object.keys(enSpreadsheetLocale.data));
			}
		});

		it('writes and reads files with code of its own, importing no other package', () => {
			const folder = 'projects/spreadsheet/src/lib/exchange/';

			for (const file of ['zip', 'unzip', 'xlsx', 'xlsx-read', 'csv', 'download']) {
				const imported = [...readFileSync(folder + file + '.ts', 'utf8').matchAll(/from '([^']+)'/g)];

				expect(imported.map(([, from]) => from).filter((from) => !from.startsWith('.'))).toEqual([]);
			}
		});

		describe('the stylesheet', () => {
			let css: string;

			beforeAll(() => {
				execFileSync('node', ['react/styles.mjs', 'spreadsheet'], { stdio: 'ignore' });
				css = readFileSync('dist/react/spreadsheet/styles.css', 'utf8');
			}, 60_000);

			it('draws the cursor and the selection only while the sheet holds the focus', () => {
				expect(css).toMatch(/hub-spreadsheet[^{}]*:focus-within[^{}]*hub-spreadsheet__cell--active/);
			});

			it('takes its variables from the table ones and the design system, so an ancestor can theme it', () => {
				expect(new Set(css.match(/--hub-spreadsheet-[a-z0-9-]+/g)).size).toBeGreaterThanOrEqual(69);
				/* The design system is what a dark theme changes. */
				expect(css).toContain('var(--hub-spreadsheet-bg, var(--hub-table-bg, var(--hub-sys-surface-page');
				expect(css).toContain('var(--hub-spreadsheet-color, var(--hub-table-color, var(--hub-sys-text-body');
				/* Nothing declares one on the sheet itself, which would win over an ancestor. */
				expect(css).not.toMatch(/(^|[;{])\s*--hub-spreadsheet-(bg|color)\s*:/);
			});

			it('brings a Sass mixin that writes only what it is given', async () => {
				const sass = await import('sass');
				const made = sass.compileString(
					"@use 'index' as sheet; .lines { @include sheet.hub-spreadsheet-theme($bg: red); }",
					{ loadPaths: ['dist/react/spreadsheet/styles'] }
				);

				expect(made.css.replace(/\s+/g, ' ')).toBe('.lines { --hub-spreadsheet-bg: red; }');
			}, 60_000);
		});
	});
});
