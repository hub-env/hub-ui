/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { iconClasses, resolveIcon } from '../../projects/paginable/src/lib/components/icon/icon-classes';
import { paginatorControls } from '../../projects/paginable/src/lib/components/paginator/paginator-logic';
import type { Glue } from '../bench/stand-in';
import { HubPaginableProvider, HubTableTooltipProvider } from './src/index';

const icon: Glue = {
	instance: (_, props) => {
		const { type, value, variant } = resolveIcon(props['config']);
		return {
			type: () => type,
			value: () => value,
			variant: () => variant,
			classlist: () => iconClasses(value, type),
			content: () => (type === 'material' ? value : null)
		};
	}
};

/** The methods a test calls on the paginator to ask where its arrows lead. */
const paginator: Glue = {
	instance: (_, props) => {
		const controls = () => paginatorControls(props['page'] ?? 1, props['numberOfPages'], !!props['rtl']);
		const arrows = Object.fromEntries(
			(['first', 'previous', 'next', 'last'] as const).flatMap((name) => {
				const label = name[0].toUpperCase() + name.slice(1);
				return [
					[`get${label}ControlTarget`, () => controls()[name].target],
					[`is${label}ControlDisabled`, () => controls()[name].disabled]
				];
			})
		);
		return { ...arrows, isRtl: () => !!props['rtl'], hasKnownLastPage: () => controls().hasKnownLastPage };
	}
};

const glue: Record<string, Glue> = {
	HubPaginableIconComponent: icon,
	HubIconComponent: icon,
	HubPaginatorComponent: paginator,
	PaginatorComponent: paginator,
	provideHubTableTooltip: {
		provider: (args, children) => <HubTableTooltipProvider adapter={args[0]}>{children}</HubTableTooltipProvider>
	},
	providePaginable: {
		provider: (args, children) => <HubPaginableProvider config={args[0]}>{children}</HubPaginableProvider>
	}
};

export default glue;
