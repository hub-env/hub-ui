import { createHubLoadingBar, hubLoadingBarInterceptor, withoutHubLoadingBar } from './index';

/* Angular intercepts its HTTP client; React wraps `fetch`. The same cases, with requests the test
 * answers itself. */

const bar = createHubLoadingBar();
let requests: Array<{ answer(status?: number): Promise<void>; fail(): Promise<void> }>;

const settled = () => new Promise<void>((done) => setTimeout(done));
const backend: typeof fetch = (_, init) =>
	new Promise((resolve, reject) => {
		init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
		requests.push({
			answer: (status = 200) => (resolve(new Response('[]', { status })), settled()),
			fail: () => (reject(new TypeError('Failed to fetch')), settled())
		});
	});
const api = hubLoadingBarInterceptor(backend);

describe('hubLoadingBarInterceptor', () => {
	beforeEach(() => (requests = []));
	afterEach(() => bar.reset());

	it('holds the bar open for the lifetime of a request', async () => {
		void api('/api/orders');
		expect(bar.isActive).toBe(true);

		await requests[0].answer();

		expect(bar.isActive).toBe(false);
	});

	it('counts parallel requests, so the first to land does not release the bar', async () => {
		void api('/api/orders');
		void api('/api/customers');

		await requests[0].answer();
		expect(bar.isActive).toBe(true);

		await requests[1].answer();
		expect(bar.isActive).toBe(false);
	});

	it('releases the bar when a request fails', async () => {
		const failed = api('/api/orders').catch((error: Error) => error.message);

		await requests[0].fail();

		expect(await failed).toBe('Failed to fetch');
		expect(bar.isActive).toBe(false);
	});

	it('releases the bar when a request is cancelled', async () => {
		const controller = new AbortController();
		const cancelled = api('/api/orders', { signal: controller.signal }).catch((error: Error) => error.name);

		controller.abort();

		expect(await cancelled).toBe('AbortError');
		expect(bar.isActive).toBe(false);
	});

	it('ignores a request opted out with withoutHubLoadingBar', async () => {
		void api('/api/notifications', withoutHubLoadingBar());

		expect(bar.isActive).toBe(false);

		await requests[0].answer();
	});
});
