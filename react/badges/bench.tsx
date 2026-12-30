/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { Glue } from '../bench/stand-in';

const glue: Record<string, Glue> = {
	HubChipComponent: { slots: { '[hubChipLeading]': 'leading' } }
};
export default glue;
