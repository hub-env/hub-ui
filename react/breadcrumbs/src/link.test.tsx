import { forwardRef } from 'react';
import { renderToString } from 'react-dom/server';
import { HubLinkProvider as LinkProviderOfUtils } from 'react-hub-ui-utils';
import { HubBreadcrumb, HubLinkProvider, type HubLinkProps } from './index';

const RouterLink = forwardRef<HTMLAnchorElement, HubLinkProps>(function RouterLink(props, ref) {
	return <a {...props} ref={ref} data-router="" />;
});

describe.each([
	['its own provider', HubLinkProvider],
	['the provider of utils', LinkProviderOfUtils]
])('the links of a breadcrumb with %s', (_, Provider) => {
	const items = [{ label: 'Home', url: '/home' }, { label: 'Legacy', href: 'https://legacy.example.com' }, { label: 'Here' }];

	it('send the in-app destinations, and only those, through the link provider', () => {
		const html = renderToString(
			<Provider component={RouterLink}>
				<HubBreadcrumb items={items} />
			</Provider>
		);

		expect(html.match(/data-router/g)).toHaveLength(1);
		expect(html).toContain('href="/home" class="hub-breadcrumb__link" data-router');
	});

	it('are plain anchors without one, on the server too', () => {
		const html = renderToString(<HubBreadcrumb items={items} />);

		expect(html).toContain('href="/home"');
		expect(html).not.toContain('data-router');
	});
});
