/**
 * The content an application gives for the parts of a board, painted by the board with the columns
 * and cards it holds.
 */
import { render } from '@testing-library/react';
import { HubBoard, type BoardColumn, type HubBoardCardContext, type HubBoardColumnContext } from './index';

type Template<C> = (context: C) => React.ReactNode;

/** The first element painted by a column template, for a board with that column alone. */
function paint(prop: 'renderColumnHeader' | 'renderColumnFooter', template: Template<HubBoardColumnContext>, column: any) {
	const part = prop === 'renderColumnHeader' ? 'header' : 'footer';
	const { container } = render(<HubBoard board={{ title: 'Board', columns: [column] }} {...{ [prop]: template }} />);
	return container.querySelector(`.hub-board__column-${part}`)!.firstElementChild as HTMLElement;
}

/** The first element painted by a card template. */
function paintCard(template: Template<HubBoardCardContext>, item: any, column: any = mockColumn) {
	const board = { title: 'Board', columns: [{ ...column, cards: [item] } as BoardColumn] };
	const { container } = render(<HubBoard board={board} renderCard={template} />);
	return container.querySelector('.hub-board__card-body')!.firstElementChild as HTMLElement;
}

const cards = (count: number) => Array.from({ length: count }, (_, id) => ({ id, title: `Card ${id}` }));

const mockColumn = {
	id: 1,
	title: 'Test Column',
	description: 'Test column description',
	cards: [
		{ id: 1, title: 'Card 1', data: { completed: true, priority: 'low' } },
		{ id: 2, title: 'Card 2', data: { completed: false, priority: 'high' } },
		{ id: 3, title: 'Card 3', data: { completed: true, priority: 'medium' } },
		{ id: 4, title: 'Card 4', data: { completed: false, priority: 'high' } }
	],
	disabled: false,
	data: { priority: 'High', owner: 'Jane Doe', lastUpdated: new Date('2024-01-15T10:30:00Z'), estimatedHours: 24 }
};
const disabledColumn = { id: 2, title: 'Disabled Column', cards: cards(1), disabled: true };
const emptyColumn = { id: 3, title: 'Empty Column', cards: [], disabled: false };

const header: Template<HubBoardColumnContext<any>> = ({ column }) => {
	const state = column as BoardColumn<any> & { disabled?: boolean };
	return (
		<div className="test-header-template" data-column-id={column.id}>
			<h3>{column.title}</h3>
			{column.description && <span>{column.description}</span>}
			<span className="card-count">{column.cards.length}</span>
			{state.disabled ? <span>Disabled</span> : <button type="button">Add Card</button>}
			{column.data && (
				<div>
					<span>{column.data.priority}</span>
					<span>{column.data.owner}</span>
				</div>
			)}
		</div>
	);
};
const simpleHeader = () => <div className="simple-header">Simple Column Header</div>;
const emptyHeader = () => <div className="empty-header" data-empty />;

const footer: Template<HubBoardColumnContext<any>> = ({ column }) => {
	const done = column.cards.filter((card) => card.data?.completed).length;
	const urgent = column.cards.filter((card) => card.data?.priority === 'high').length;
	return (
		<div className="test-footer-template" data-column-id={column.id}>
			<span className="total-cards">Total: {column.cards.length}</span>
			{done > 0 && <span> Completed: {done} </span>}
			{urgent > 0 && <span> High Priority: {urgent} </span>}
			{!column.disabled && <button type="button">Quick Add</button>}
			{column.cards.length > 0 && !column.disabled && <button type="button">Clear All</button>}
			{column.disabled && <span>Column Disabled</span>}
			{column.data && <small>Owner: {column.data.owner}</small>}
		</div>
	);
};
const simpleFooter = () => <div className="simple-footer">Simple Footer</div>;
const statsFooter: Template<HubBoardColumnContext<any>> = ({ column }) => (
	<div className="stats-footer">
		<span>{column.cards.length}</span>
		<span>Cards</span>
		{column.data?.estimatedHours && <span>{column.data.estimatedHours}h Hours</span>}
	</div>
);

const card: Template<HubBoardCardContext<any>> = ({ item, column }) => (
	<div className="test-card-template" data-card-title={item.title}>
		<h4>{item.title}</h4>
		<p>{item.description}</p>
		<span>Column: {column.title}</span>
		{item.data && <span>{item.data.priority}</span>}
	</div>
);
const simpleCard = () => <div className="simple-card">Simple template</div>;

const mockCard = { id: 1, title: 'Test Card', description: 'Test Description', data: { priority: 'High' } };

describe('HubBoardColumnHeaderDirective', () => {
	describe('Template Reference Behavior', () => {
		it('should provide access to template content through templateRef', () => {
			const element = paint('renderColumnHeader', header, mockColumn);
			expect(element.classList).toContain('test-header-template');
			expect(element.getAttribute('data-column-id')).toBe('1');
		});

		it('should render template with column context', () => {
			const { textContent } = paint('renderColumnHeader', header, { ...mockColumn, cards: cards(3) });
			for (const text of ['Test Column', 'Test column description', '3', 'Add Card', 'High', 'Jane Doe'])
				expect(textContent).toContain(text);
		});

		it('should handle disabled column state', () => {
			const { textContent } = paint('renderColumnHeader', header, disabledColumn);
			expect(textContent).toContain('Disabled Column');
			expect(textContent).toContain('Disabled');
			expect(textContent).not.toContain('Add Card');
		});

		it('should handle minimal column data', () => {
			const { textContent } = paint('renderColumnHeader', header, { id: 3, title: 'Minimal Column', cards: [] });
			expect(textContent).toContain('Minimal Column');
			expect(textContent).toContain('0');
		});
	});

	describe('Multiple Template Instances', () => {
		it('should create different embedded views from different template instances', () => {
			expect(paint('renderColumnHeader', header, mockColumn).classList).toContain('test-header-template');
			expect(paint('renderColumnHeader', simpleHeader, mockColumn).classList).toContain('simple-header');
			expect(paint('renderColumnHeader', emptyHeader, mockColumn).classList).toContain('empty-header');
		});
	});

	describe('Column Data Variations', () => {
		it('should handle column with empty cards array', () => {
			const { textContent } = paint('renderColumnHeader', header, { id: 4, title: 'Empty Column', cards: [] });
			expect(textContent).toContain('Empty Column');
			expect(textContent).toContain('0');
		});

		it('should handle column with large number of cards', () => {
			const column = { id: 5, title: 'Busy Column', cards: cards(100) };
			const { textContent } = paint('renderColumnHeader', header, column);
			expect(textContent).toContain('Busy Column');
			expect(textContent).toContain('100');
		});

		it('should handle column with special characters in title', () => {
			const column = { id: 6, title: 'Special <>&"` Column', description: '<script>alert("test")</script>', cards: [] };
			const element = paint('renderColumnHeader', header, column);
			expect(element.textContent).toContain('Special <>&"` Column');
			expect(element.querySelector('script')).toBeNull();
		});

		it('should handle column with complex nested data', () => {
			const column = { id: 7, title: 'Complex Column', cards: [], data: { metadata: { created: new Date() } } };
			expect(() => paint('renderColumnHeader', header, column)).not.toThrow();
		});
	});

	describe('Performance Considerations', () => {
		it('should handle rapid view creation without memory leaks', () => {
			const column = (id: number) => ({ id, title: `Dynamic Column ${id}`, cards: cards(id % 20) });
			const board = (id: number) => ({ title: 'Board', columns: [column(id)] });
			const view = render(<HubBoard board={board(0)} renderColumnHeader={header} />);
			for (let id = 1; id < 50; id++) view.rerender(<HubBoard board={board(id)} renderColumnHeader={header} />);
			expect(view.container.querySelectorAll('.test-header-template')).toHaveLength(1);
			expect(view.container.textContent).toContain('Dynamic Column 49');
		});
	});

	describe('Error Handling', () => {
		it('should handle column with safe circular reference', () => {
			const column = { id: 8, title: 'Safe Column', cards: [], data: { safe: true } as Record<string, unknown> };
			column.data['self'] = column;
			expect(() => paint('renderColumnHeader', header, column)).not.toThrow();
		});
	});
});

describe('HubBoardColumnFooterDirective', () => {
	describe('Template Reference Behavior', () => {
		it('should provide access to template content through templateRef', () => {
			const element = paint('renderColumnFooter', footer, mockColumn);
			expect(element.classList).toContain('test-footer-template');
			expect(element.getAttribute('data-column-id')).toBe('1');
		});

		it('should render template with column context and computed values', () => {
			const { textContent } = paint('renderColumnFooter', footer, mockColumn);
			for (const text of ['Total: 4', 'Completed: 2', 'High Priority: 2', 'Quick Add', 'Clear All', 'Jane Doe'])
				expect(textContent).toContain(text);
		});

		it('should handle disabled column state', () => {
			const { textContent } = paint('renderColumnFooter', footer, disabledColumn);
			expect(textContent).toContain('Total: 1');
			expect(textContent).toContain('Column Disabled');
			expect(textContent).not.toContain('Quick Add');
			expect(textContent).not.toContain('Clear All');
		});

		it('should handle empty column', () => {
			const { textContent } = paint('renderColumnFooter', footer, emptyColumn);
			expect(textContent).toContain('Total: 0');
			expect(textContent).not.toContain('Completed:');
			expect(textContent).not.toContain('High Priority:');
			expect(textContent).not.toContain('Clear All');
			expect(textContent).toContain('Quick Add');
		});
	});

	describe('Multiple Template Instances', () => {
		it('should create different embedded views from different template instances', () => {
			expect(paint('renderColumnFooter', footer, mockColumn).classList).toContain('test-footer-template');
			expect(paint('renderColumnFooter', simpleFooter, mockColumn).classList).toContain('simple-footer');
			expect(paint('renderColumnFooter', statsFooter, mockColumn).classList).toContain('stats-footer');
		});
	});

	describe('Footer Statistics and Calculations', () => {
		it('should correctly calculate completed cards', () => {
			const column = {
				id: 4,
				title: 'Stats Test Column',
				cards: [true, false, true, true, undefined].map((completed, id) => ({ id, title: '', data: { completed } }))
			};
			const { textContent } = paint('renderColumnFooter', footer, column);
			expect(textContent).toContain('Total: 5');
			expect(textContent).toContain('Completed: 3');
		});

		it('should handle cards without data property', () => {
			const { textContent } = paint('renderColumnFooter', footer, { id: 5, title: 'No Data Column', cards: cards(2) });
			expect(textContent).toContain('Total: 2');
			expect(textContent).not.toContain('Completed:');
			expect(textContent).not.toContain('High Priority:');
		});

		it('should show statistics footer with custom data', () => {
			const { textContent } = paint('renderColumnFooter', statsFooter, mockColumn);
			for (const text of ['4', 'Cards', '24h', 'Hours']) expect(textContent).toContain(text);
		});
	});

	describe('Column Data Variations', () => {
		it('should handle column with mixed card data types', () => {
			const data = [{ completed: true, priority: 'high' }, { completed: 'yes', priority: 1 }, null, undefined];
			const column = { id: 6, title: 'Mixed', cards: data.map((each, id) => ({ id, title: '', data: each })) };
			expect(() => paint('renderColumnFooter', footer, column)).not.toThrow();
		});
	});

	describe('Performance with Large Datasets', () => {
		it('should handle columns with many cards efficiently', () => {
			const element = paint('renderColumnFooter', footer, { id: 10, title: 'Large Column', cards: cards(1000) });
			expect(element.querySelector('.total-cards')!.textContent).toContain('Total: 1000');
		});
	});

	describe('Date and Formatting', () => {
		it('should handle date formatting in footer metadata', () => {
			const column = { ...mockColumn, data: { lastUpdated: new Date('2024-03-15T14:30:00Z') } };
			expect(() => paint('renderColumnFooter', footer, column)).not.toThrow();
		});
	});

	describe('Error Handling', () => {
		it('should handle column with safe metadata', () => {
			const column = { id: 11, title: 'Safe Column', cards: [], data: { owner: 'Test' } };
			expect(() => paint('renderColumnFooter', footer, column)).not.toThrow();
		});
	});
});

describe('HubCardTemplateDirective', () => {
	describe('Template Reference Behavior', () => {
		it('should provide access to template content through templateRef', () => {
			const element = paintCard(card, mockCard);
			expect(element.classList).toContain('test-card-template');
			expect(element.getAttribute('data-card-title')).toBe('Test Card');
		});

		it('should render template with context variables', () => {
			const { textContent } = paintCard(card, mockCard);
			for (const text of ['Test Card', 'Test Description', 'Column: Test Column', 'High'])
				expect(textContent).toContain(text);
		});
	});

	describe('Multiple Template Instances', () => {
		it('should create different embedded views from different template instances', () => {
			expect(paintCard(card, mockCard).classList).toContain('test-card-template');
			expect(paintCard(simpleCard, mockCard).classList).toContain('simple-card');
		});
	});

	describe('Template Context Types', () => {
		it('should work with different card data types', () => {
			const item = { title: 'String Card', data: 'Simple string' };
			expect(paintCard(card, item).textContent).toContain('String Card');
		});

		it('should handle null/undefined card data gracefully', () => {
			expect(() => paintCard(card, { title: 'Null Card', description: null, data: null })).not.toThrow();
		});
	});
});
