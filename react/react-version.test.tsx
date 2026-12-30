import { render, screen } from '@testing-library/react';
import { StrictMode, useState, version } from 'react';
import { version as domVersion } from 'react-dom';
import { expect, it } from 'vitest';

const Counter = () => {
	const [count, setCount] = useState(0);
	return <button onClick={() => setCount(count + 1)}>{count}</button>;
};

/* Without this test a run "on React 18" could be using 19 and nobody would notice. */
it('runs on the version of React that was asked for', () => {
	render(
		<StrictMode>
			<Counter />
		</StrictMode>
	);
	expect(screen.getByRole('button').textContent).toBe('0');
	const wanted = process.env['REACT'] ?? '19';
	expect(version.split('.')[0]).toBe(wanted);
	expect(domVersion.split('.')[0]).toBe(wanted);
});
