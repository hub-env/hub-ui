import { hubMergeProps } from './props';

describe('hubMergeProps', () => {
	it('keeps an empty value, which is not the same as none', () => {
		expect(hubMergeProps({ value: null }, { disabled: true })).toEqual({ value: null, disabled: true });
		expect(hubMergeProps({ value: 'a' }, { value: null })).toEqual({ value: null });
	});

	it('does not lose a prop to one that is not given', () => {
		expect(hubMergeProps({ title: 'Save' }, { title: undefined })).toEqual({ title: 'Save' });
	});

	it('calls every handler in order and joins classes, styles and refs', () => {
		const calls: string[] = [];
		const first = { current: null };
		const second = { current: null };
		const merged = hubMergeProps(
			{ className: 'a', style: { color: 'red' }, ref: first, onClick: () => calls.push('first') },
			{ className: 'b', style: { margin: 0 }, ref: second, onClick: () => calls.push('second') }
		);

		merged['onClick']();
		merged['ref']('element');

		expect(calls).toEqual(['first', 'second']);
		expect(merged).toMatchObject({ className: 'a b', style: { color: 'red', margin: 0 } });
		expect([first.current, second.current]).toEqual(['element', 'element']);
	});
});
