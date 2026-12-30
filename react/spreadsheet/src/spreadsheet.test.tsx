import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { vi } from 'vitest';
import { HubSpreadsheet, type HubSpreadsheetColumn, type HubSpreadsheetPaste, type HubSpreadsheetProps } from './index';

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
});
