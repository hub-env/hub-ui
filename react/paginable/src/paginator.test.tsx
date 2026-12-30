import { fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { HubPaginableIcon, HubPaginator } from './index';

const current = (container: HTMLElement) => container.querySelector('[aria-current="page"]')?.textContent;

describe('HubPaginatorComponent', () => {
	describe('Component Creation and Initialization', () => {
		it('should have undefined numberOfPages by default', () => {
			const { container } = render(<HubPaginator />);
			/* Without a total there is no arrow to the last page. */
			expect(container.querySelector('.hub-paginator__icon--angle-double-right')).toBeNull();
		});
	});

	describe('Integration with Host Component', () => {
		it('should update page in host component when paginator page changes', () => {
			let kept = 1;
			function Host() {
				const [page, setPage] = useState(1);
				kept = page;
				return <HubPaginator page={page} onPageChange={setPage} numberOfPages={10} />;
			}
			const { getByText } = render(<Host />);
			fireEvent.click(getByText('2'));
			fireEvent.click(getByText('3'));
			expect(kept).toBe(3);
		});
	});

	describe('Component Lifecycle', () => {
		it('should cleanup properly when destroyed', () => {
			const { container, unmount } = render(<HubPaginator />);
			expect(current(container)).toBe('1');

			unmount();
			expect(container.innerHTML).toBe('');
		});
	});
});

describe('icon name collision with ng-hub-ui-icons', () => {
	it('leaves the hub-icon element to ng-hub-ui-icons', () => {
		const { container } = render(<HubPaginableIcon config={{ type: 'font-awesome', value: 'fa-home' }} />);
		expect(container.querySelector('hub-paginable-icon')).not.toBeNull();
		expect(container.querySelector('hub-icon')).toBeNull();
	});
});
