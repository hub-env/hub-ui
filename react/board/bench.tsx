/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { Glue } from '../bench/stand-in';

/** A template of the board is a render prop of it. */
const template = (prop: string): Glue => ({
	fill: (props, content) => {
		props[prop] = content;
	}
});

const glue: Record<string, Glue> = {
	HubCardTemplateDirective: template('renderCard'),
	HubBoardColumnHeaderDirective: template('renderColumnHeader'),
	HubBoardColumnFooterDirective: template('renderColumnFooter'),
	HubBoardColumnEmptyDirective: template('renderColumnEmpty'),
	HubBoardColumnDropDirective: template('renderColumnDrop'),
	HubCardDragPreviewDirective: template('renderCardDragPreview')
};
export default glue;
