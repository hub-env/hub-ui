/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { Glue } from '../bench/stand-in';
import { HubSignatureProvider } from './src/index';

const glue: Record<string, Glue> = {
	HubSignatureComponent: {
		states: true,
		instance: ({ element }) => ({
			handleBlur: () => element.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
		})
	},
	HUB_SIGNATURE_CONFIG: {
		provider: ([config], children) => <HubSignatureProvider {...config}>{children}</HubSignatureProvider>
	}
};
export default glue;
