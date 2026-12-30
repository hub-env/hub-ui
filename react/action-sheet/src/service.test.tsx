import { act } from '@testing-library/react';
import { createHubActionSheet } from './service';

describe('action-sheet service', () => {
	it('dresses the sheet before focusing it, so the page does not scroll to the end of the body', () => {
		const focus = HTMLElement.prototype.focus;
		let dressed: boolean | undefined;
		HTMLElement.prototype.focus = function (this: HTMLElement) {
			const host = this.closest('hub-action-sheet');
			if (host) dressed = host.classList.contains('hub-action-sheet');
		};

		try {
			let ref!: ReturnType<ReturnType<typeof createHubActionSheet>['open']>;
			act(() => void (ref = createHubActionSheet({ animation: false }).open({ buttons: [{ text: 'Ok' }] })));
			expect(dressed).toBe(true);
			act(() => ref.dismiss());
		} finally {
			HTMLElement.prototype.focus = focus;
		}
	});
});
