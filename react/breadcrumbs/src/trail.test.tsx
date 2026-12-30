import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
	createHubBreadcrumbs,
	HubBreadcrumbsProvider,
	useHubBreadcrumbs,
	type BreadcrumbItem,
	type HubBreadcrumbMatch
} from './index';

/* Angular walks the tree of its router; React is given the matches of the current route. The same
 * routes, as a router would match them. */

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

const docs: HubBreadcrumbMatch = { pathname: '/docs', handle: { breadcrumb: 'Docs' } };
const child = (path: string, breadcrumb: unknown, loaderData?: unknown): HubBreadcrumbMatch => ({
	pathname: `/docs/${path}`,
	handle: { breadcrumb },
	loaderData
});
const reports = child('reports', (data: { scope: string }) => `Reports (${data.scope})`, { scope: 'monthly' });
const handbook = child('handbook', { label: 'Handbook', href: '/files/handbook.pdf', download: 'handbook.pdf' });
const legacy = child('legacy', {
	label: 'Legacy portal',
	href: 'https://legacy.example.com/docs',
	target: '_blank',
	rel: 'nofollow'
});

let root: Root;
let latest: BreadcrumbItem[];
function Reader() {
	latest = useHubBreadcrumbs().breadcrumbs;
	return null;
}
const render = (node: ReactNode) => act(async () => root.render(node));
const navigate = (...matches: HubBreadcrumbMatch[]) =>
	render(
		<HubBreadcrumbsProvider matches={matches}>
			<Reader />
		</HubBreadcrumbsProvider>
	);

beforeEach(async () => {
	root = createRoot(document.createElement('div'));
	await render(<Reader />);
});
afterEach(() => act(async () => root.unmount()));

describe('a breadcrumb asked for before the first navigation', () => {
	it('does not throw when a route has not been activated yet', () => {
		/* A match with nothing declared, and no data yet. */
		expect(createHubBreadcrumbs([{ pathname: '/docs' }])).toEqual([]);
		expect(createHubBreadcrumbs([])).toEqual([]);
	});

	it('still reads a route that has been activated', () => {
		const trail = createHubBreadcrumbs([docs]);

		expect(trail.map((item) => item.label)).toEqual(['Docs']);
		expect(trail[0].url).toBe('/docs');
	});
});

describe('HubBreadcrumbsService', () => {
	it('should be created', () => {
		expect(latest).toEqual([]);
	});

	it('builds the trail from the routes that declare breadcrumb data', async () => {
		await navigate({ pathname: '/' }, docs, reports);

		expect(latest.map((item) => item.label)).toEqual(['Docs', 'Reports (monthly)']);
		expect(latest.map((item) => item.url)).toEqual(['/docs', '/docs/reports']);
	});

	it('publishes the current trail as a signal', async () => {
		expect(latest).toEqual([]);

		await navigate(docs, reports);
		expect(latest.map((item) => item.label)).toEqual(['Docs', 'Reports (monthly)']);

		await navigate(docs, handbook);
		expect(latest.map((item) => item.label)).toEqual(['Docs', 'Handbook']);
	});

	it('interpolates {key} placeholders from the resolved data', async () => {
		await navigate(docs, child('products/42', 'Product {name}', { resolvedData: { name: 'Widget' } }));

		expect(latest.at(-1)?.label).toBe('Product Widget');
	});

	it('carries href, target and rel from the object form', async () => {
		await navigate(docs, legacy);

		expect(latest.at(-1)).toMatchObject({
			label: 'Legacy portal',
			href: 'https://legacy.example.com/docs',
			target: '_blank',
			rel: 'nofollow'
		});
	});

	it('carries download from the object form', async () => {
		await navigate(docs, handbook);

		expect(latest.at(-1)).toMatchObject({ label: 'Handbook', href: '/files/handbook.pdf', download: 'handbook.pdf' });
	});

	it('leaves plain crumbs without external link metadata', async () => {
		await navigate(docs, reports);

		expect(latest[0].href).toBeUndefined();
		expect(latest[0].target).toBeUndefined();
	});
});
