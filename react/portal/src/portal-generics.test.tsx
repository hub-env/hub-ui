import { act, forwardRef, useImperativeHandle } from 'react';
import { createHubPortal } from './index';

const PortalContent = forwardRef<{ label: string }>(function PortalContent(_, ref) {
	useImperativeHandle(ref, () => ({ label: 'content' }), []);
	return <p>generic portal content</p>;
});

describe('portal generics', () => {
	afterEach(async () => {
		await act(async () => createHubPortal().dismissAll());
	});

	it('infers the content component from the class handed to toggle()', async () => {
		let ref!: ReturnType<typeof open>;
		const open = () => createHubPortal().toggle(PortalContent, { animation: false });
		await act(async () => {
			ref = open();
		});

		expect(ref.componentInstance).toEqual({ label: 'content' });
	});
});
