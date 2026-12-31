import { act, render } from '@testing-library/react';
import { useState } from 'react';
import { createHubPaginable, createHubPaginableDefaults, HubPaginableStateOutlet, normalizeStateDefault } from './index';
import type { PaginableTableConfig } from './index';

const State = () => <span className="eager">eager</span>;
const Lazy = () => <span className="lazy">lazy</span>;
const Global = () => <span className="global">global</span>;
const Instance = () => <span className="instance">instance</span>;
const Message = ({ message }: { message?: string }) => <span className="with-inputs">{message}</span>;

describe('normalizeStateDefault', () => {
	it('returns null for null/undefined', () => {
		expect(normalizeStateDefault(null)).toBeNull();
		expect(normalizeStateDefault(undefined)).toBeNull();
	});

	it('treats a bare component class as an eager component', () => {
		expect(normalizeStateDefault(State)).toEqual({ component: State });
	});

	it('treats a plain function as a lazy loader', () => {
		const loader = () => Promise.resolve(Lazy);
		expect(normalizeStateDefault(loader)).toEqual({ loader });
	});

	it('keeps the input factory from a full descriptor with an eager component', () => {
		const inputs = () => ({ message: 'hi' });
		expect(normalizeStateDefault({ component: State, inputs })).toEqual({ component: State, inputs });
	});

	it('keeps the input factory from a descriptor with a lazy component', () => {
		const loader = () => Promise.resolve(Lazy);
		const inputs = () => ({ message: 'hi' });
		expect(normalizeStateDefault({ component: loader, inputs })).toEqual({ loader, inputs });
	});
});

const defaultsWith = (config: PaginableTableConfig) => createHubPaginableDefaults(createHubPaginable(config));

describe('HubPaginableDefaultsService', () => {
	it('exposes null signals when no states are configured', () => {
		const service = defaultsWith({});
		expect(service.loading()).toBeNull();
		expect(service.error()).toBeNull();
		expect(service.noResults()).toBeNull();
	});

	it('publishes eager components immediately, before preload', () => {
		expect(defaultsWith({ states: { loading: State } }).loading()?.component).toBe(State);
	});

	it('resolves lazy loaders only after preload', async () => {
		const service = defaultsWith({ states: { error: () => Promise.resolve(Lazy) } });
		expect(service.error()).toBeNull();

		await service.preload();
		expect(service.error()?.component).toBe(Lazy);
	});

	it('keeps the input factory through resolution', async () => {
		const inputs = () => ({ message: 'boom' });
		const service = defaultsWith({ states: { noResults: { component: () => Promise.resolve(Lazy), inputs } } });

		await service.preload();
		expect(service.noResults()).toEqual({ component: Lazy, inputs });
	});
});

const fallback = <span className="fallback">fallback</span>;

describe('HubPaginableStateOutlet', () => {
	it('holds whatever it paints in an element of its own', () => {
		const { container } = render(<HubPaginableStateOutlet fallback={fallback} />);
		expect(container.firstElementChild!.tagName).toBe('HUB-STATE-OUTLET');
	});

	it('renders the built-in fallback when nothing is provided', () => {
		const { container } = render(<HubPaginableStateOutlet fallback={fallback} />);
		expect(container.innerHTML).toContain('fallback');
	});

	it('renders the global default component over the fallback', () => {
		const { container } = render(<HubPaginableStateOutlet fallback={fallback} globalDefault={{ component: Global }} />);
		expect(container.innerHTML).toContain('global');
		expect(container.innerHTML).not.toContain('fallback');
	});

	it('renders the instance default over the global default', () => {
		const { container } = render(
			<HubPaginableStateOutlet fallback={fallback} globalDefault={{ component: Global }} instanceDefault={Instance} />
		);
		expect(container.innerHTML).toContain('instance');
		expect(container.innerHTML).not.toContain('global');
	});

	it('renders the local directive template over every component default', () => {
		const { container } = render(
			<HubPaginableStateOutlet
				fallback={fallback}
				globalDefault={{ component: Global }}
				instanceDefault={Instance}
				template={<span className="local">local</span>}
			/>
		);
		expect(container.innerHTML).toContain('local');
		expect(container.innerHTML).not.toContain('global');
		expect(container.innerHTML).not.toContain('instance');
	});

	it('passes inputs from the descriptor factory to the component', () => {
		const { container } = render(
			<HubPaginableStateOutlet
				fallback={fallback}
				globalDefault={{ component: Message, inputs: (ctx) => ({ message: ctx.error }) }}
				context={{ error: 'hello' }}
			/>
		);
		expect(container.innerHTML).toContain('hello');
	});

	it('falls back while a lazy instance default is pending, then swaps in', async () => {
		const { container } = render(
			<HubPaginableStateOutlet
				fallback={fallback}
				globalDefault={{ component: Global }}
				instanceDefault={() => Promise.resolve(Instance)}
			/>
		);
		expect(container.innerHTML).toContain('global');

		await act(async () => undefined);
		expect(container.innerHTML).toContain('instance');
	});
});

describe('a state after a minifier has renamed it', () => {
	/* A minified build calls a component `n` as readily as anything else. */
	const n = () => <span className="minified">minified</span>;
	const hooked = () => {
		const [text] = useState('hooked');
		return <span className="hooked">{text}</span>;
	};

	it('paints a component taken for a loader', async () => {
		const view = render(<HubPaginableStateOutlet instanceDefault={n} fallback="fallback" />);
		await act(async () => {});

		expect(view.container.querySelector('.minified')).not.toBeNull();
	});

	it('paints one that uses hooks', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const view = render(<HubPaginableStateOutlet instanceDefault={hooked} fallback="fallback" />);
		await act(async () => {});
		error.mockRestore();

		expect(view.container.querySelector('.hooked')).not.toBeNull();
	});

	it('gives it to the application defaults too', async () => {
		const service = defaultsWith({ states: { loading: n } });
		await service.preload();

		expect(service.loading()?.component).toBe(n);
	});

	it('still loads a loader that a minifier has given a capital', () => {
		/* The text a build leaves: the runner of these tests rewrites `import()` in its own. */
		const Loader = Object.assign(() => Promise.resolve(Lazy), { toString: () => '()=>import("./state.js")' });

		expect(normalizeStateDefault(Loader)).toEqual({ loader: Loader });
	});
});
