import { createElement, useEffect, useState, type ReactNode } from 'react';
import type { PaginableStateContext } from '../../../projects/paginable/src/lib/interfaces/paginable-state-context';
import { loadStateComponent, normalizeStateDefault } from './services';
import type { PaginableStateDefault, ResolvedStateDefault } from './types';

/** Props of {@link HubPaginableStateOutlet}. */
export interface HubPaginableStateOutletProps {
	/** Content written for this instance. It wins over every default. */
	template?: ReactNode;
	/** Default of this instance. */
	instanceDefault?: PaginableStateDefault | null;
	/** Default of the application. */
	globalDefault?: ResolvedStateDefault | null;
	/** What is painted when there is nothing else. */
	fallback: ReactNode;
	/** What the props factory of a default receives. */
	context?: PaginableStateContext;
}

/** Paints one state of a table or a list: its own content, a default component or the fallback. */
export function HubPaginableStateOutlet({
	template,
	instanceDefault,
	globalDefault,
	fallback,
	context = {}
}: HubPaginableStateOutletProps) {
	const normalized = normalizeStateDefault(instanceDefault);
	const loader = normalized?.loader;
	const [loaded, setLoaded] = useState<ResolvedStateDefault['component'] | null>(null);
	/* A loader written inline is a new function on every render: its source is what identifies it. */
	const source = loader?.toString();

	useEffect(() => {
		let current = true;
		setLoaded(null);
		if (loader) loadStateComponent(loader).then((component) => current && setLoaded(() => component));
		return () => void (current = false);
	}, [source]);

	/* The element a stylesheet or a test finds the state by. */
	const host = (content: ReactNode) => createElement('hub-state-outlet', null, content);

	if (template) return host(template);

	const component = normalized?.component ?? (loader ? loaded : null);
	const chosen: ResolvedStateDefault | null | undefined = component
		? { component, inputs: normalized?.inputs }
		: globalDefault;
	if (!chosen) return host(fallback);

	const Chosen = chosen.component;
	return host(<Chosen {...chosen.inputs?.(context)} />);
}
