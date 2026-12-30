import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HubLoadingBar, HubLoadingBarProvider } from './bar';
import { createHubLoadingBar, useHubLoadingBar, type HubLoadingBarApi } from './bar-service';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

describe('HubLoadingBarProvider with isolated', () => {
	it('keeps its own callers and inherits the defaults around it', async () => {
		const host = document.createElement('div');
		const root = createRoot(host);
		let own: HubLoadingBarApi | undefined;
		function Inner() {
			own = useHubLoadingBar();
			return <HubLoadingBar />;
		}
		await act(async () =>
			root.render(
				<HubLoadingBarProvider delay={0} ariaLabel="Page">
					<HubLoadingBar />
					<HubLoadingBarProvider isolated>
						<Inner />
					</HubLoadingBarProvider>
				</HubLoadingBarProvider>
			)
		);

		await act(async () => own!.start());

		const [page, inner] = host.querySelectorAll('hub-loading-bar');
		expect(inner.classList.contains('hub-loading-bar--visible')).toBe(true);
		expect(inner.getAttribute('aria-label')).toBe('Page');
		expect(page.classList.contains('hub-loading-bar--visible')).toBe(false);
		expect(createHubLoadingBar().isActive).toBe(false);

		await act(async () => root.unmount());
	});
});
