/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { ErrorHandler } from '@angular/core';
import type { Glue } from '../bench/stand-in';
import { TestBed } from '../bench/testing';
import { HubIconsProvider } from './src/index';

/* The tests put their own `ErrorHandler`; in React the same errors go to `onError`. */
const report = (error: unknown) => TestBed.inject(ErrorHandler).handleError(error);

const glue: Record<string, Glue> = {
	provideHubIcons: {
		provider: ([config], children) => (
			<HubIconsProvider {...config} onError={report}>
				{children}
			</HubIconsProvider>
		)
	}
};
export default glue;
