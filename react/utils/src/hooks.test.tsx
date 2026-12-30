import { act, render } from '@testing-library/react';
import { forwardRef, useState } from 'react';
import { useHubHandle } from './index';

interface CounterHandle {
	readonly count: number;
	add(step: number): number;
}

const Counter = forwardRef<CounterHandle, { times?: number }>(function Counter({ times = 1 }, ref) {
	const [count, setCount] = useState(0);
	useHubHandle(ref, {
		get count() {
			return count;
		},
		add: (step) => {
			setCount(count + step * times);
			return count + step * times;
		}
	});
	return <output>{count}</output>;
});

describe('useHubHandle', () => {
	it('gives the same object on every render, so it can be kept in a state', () => {
		const given: Array<CounterHandle | null> = [];
		let paints = 0;
		const Parent = () => {
			const [handle, setHandle] = useState<CounterHandle | null>(null);
			given.push(handle);
			paints++;
			return <Counter ref={setHandle} />;
		};
		render(<Parent />);
		expect(given).toEqual([null, expect.anything()]);

		act(() => void given[1]!.add(1));
		expect(paints).toBe(2);
	});

	it('gives the same object to a function that is new on every render', () => {
		const given = new Set<CounterHandle>();
		const { rerender } = render(<Counter ref={(handle) => void (handle && given.add(handle))} />);
		rerender(<Counter ref={(handle) => void (handle && given.add(handle))} />);
		expect(given.size).toBe(1);
	});

	it('acts on the last render, also through a method that was taken out before', () => {
		let handle!: CounterHandle;
		const keep = (given: CounterHandle | null) => {
			if (given) handle = given;
		};
		const { container, rerender } = render(<Counter ref={keep} />);
		const { add } = handle;
		act(() => void add(1));
		expect(handle.count).toBe(1);

		rerender(<Counter ref={keep} times={10} />);
		let answer = 0;
		act(() => {
			answer = add(2);
		});
		expect(answer).toBe(21);
		expect(container.textContent).toBe('21');
	});
});
