import { renderToString } from 'react-dom/server';
import { faPack, HubIcon, HubIconsProvider, useHubIcon } from './index';

function Decorated() {
	return <i {...useHubIcon('house', { label: 'Home' })} />;
}

describe('icons on the server', () => {
	it('draws the component and leaves the element of the hook ready', () => {
		const html = renderToString(
			<HubIconsProvider defaultPack="fa" packs={{ fa: faPack() }}>
				<HubIcon name="house" />
				<Decorated />
			</HubIconsProvider>
		);
		expect(html).toContain('<i class="hub-icon__glyph fa-solid fa-house" aria-hidden="true"></i>');
		expect(html).toContain('<i class="hub-icon" role="img" aria-label="Home"></i>');
	});
});
