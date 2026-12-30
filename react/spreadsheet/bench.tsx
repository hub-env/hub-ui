/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { Glue } from '../bench/stand-in';
import { HubSpreadsheetControlsProvider } from './src/index';

/** A template of one column becomes an entry of the render prop keyed by its alias. */
const template = (prop: string, alias: string): Glue => ({
	fill: (props, content, inputs) => {
		props[prop] = { ...props[prop], [inputs[alias]]: content };
	}
});

const glue: Record<string, Glue> = {
	HubSpreadsheetCellDirective: {
		fill: (props, content, inputs) => {
			const key = inputs['hubSpreadsheetCell'];
			props['renderCell'] = { ...props['renderCell'], [key]: content };
			if (inputs['hubSpreadsheetCellAction'] !== undefined)
				props['cellAction'] = { ...props['cellAction'], [key]: inputs['hubSpreadsheetCellAction'] };
		}
	},
	HubSpreadsheetEditorDirective: template('renderEditor', 'hubSpreadsheetEditor'),
	HubSpreadsheetHeaderDirective: template('renderHeader', 'hubSpreadsheetHeader'),
	/* The adapter of a test reads the anchor Angular hands it; in React it gets the box of the editor. */
	provideHubSpreadsheetControls: {
		provider: ([adapter], children) => (
			<HubSpreadsheetControlsProvider
				adapter={{
					create: (box, config) => adapter.create({ element: { nativeElement: { parentElement: box } } }, config)
				}}
			>
				{children}
			</HubSpreadsheetControlsProvider>
		)
	}
};
export default glue;
