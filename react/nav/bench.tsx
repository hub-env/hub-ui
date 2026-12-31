/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { forwardRef, useState, useSyncExternalStore, type ComponentType } from 'react';
import { useHubTranslation } from 'react-hub-ui-utils';
import { expect } from 'vitest';
import { settle } from '../bench/act';
import type { Glue } from '../bench/stand-in';
import { HubNavActiveHint } from './src/active-hint';
import {
	createHubNavConfig,
	createHubNavState,
	HUB_NAV_CONFIG,
	HubNav,
	HubNavItemComponent,
	HubNavItemList,
	HubNavPanel,
	type HubNavHandle
} from './src/index';
import { HubNavStateContext, type HubNavStateStore } from './src/state';
import { HubNavMobilePanel } from './src/mobile-panel';
import { HubNavToggler } from './src/toggler';

/** The application of one test has a configuration of its own. */
const useTestConfig = () => useState(createHubNavConfig)[0];

/*
 * A test that lists the state service among its providers shares one state with the part it mounts.
 * A bare class there wraps nothing on the bench, so the parts mounted alone get it here.
 */
let shared: [test: string, state: HubNavStateStore] | null = null;
const useTestState = (): HubNavStateStore => {
	const test = String(expect.getState().currentTestName);
	if (shared?.[0] !== test) shared = [test, createHubNavState()];
	const state = shared[1];
	state.translate = useHubTranslation().getTranslation;
	useSyncExternalStore(state.subscribe, state.snapshot, state.snapshot);
	return state;
};
const alone = (Part: ComponentType<any>, name: string) => {
	const Alone = forwardRef<unknown, Record<string, unknown>>((props, ref) => (
		<HubNavStateContext.Provider value={useTestState()}>
			<Part {...props} ref={ref} />
		</HubNavStateContext.Provider>
	));
	return { react: Object.assign(Alone, { displayName: name }) };
};

/** The state as the tests read it: every value of it is called, and what changes it paints. */
const called = (state: any) =>
	new Proxy(state, {
		get: (target, name) => {
			const value = target[name];
			if (typeof value === 'function') return (...args: unknown[]) => settle(() => value.apply(target, args));
			return () => target[name];
		}
	});

/** A template of the nav is one of its props. */
const template = (prop: string): Glue => ({
	fill: (props, content) => {
		props[prop] = content;
	}
});

const glue: Record<string, Glue> = {
	HubNavStateService: { create: () => createHubNavState(), react: useTestState },
	HubNavConfigService: { react: useTestConfig },
	HUB_NAV_CONFIG: {
		provider: ([config], children) => <HUB_NAV_CONFIG.Provider value={config}>{children}</HUB_NAV_CONFIG.Provider>
	},
	HubNavComponent: {
		react: Object.assign(HubNav, { name: 'HubNav' }),
		instance: (handle: HubNavHandle) => ({
			state: handle && called(handle.state),
			hasPanels: () => handle.state.panelCount > 0,
			isCollapsed: () => handle.state.collapsed
		})
	},
	/* The short name is the one of the type of an entry. */
	HubNavItemComponent: alone(HubNavItemComponent, 'HubNavItemComponent'),
	HubNavItemListComponent: alone(HubNavItemList, 'HubNavItemList'),
	HubNavPanelComponent: alone(HubNavPanel, 'HubNavPanel'),
	HubNavItemTemplateDirective: template('itemTemplate'),
	HubNavItemIconDirective: template('iconTemplate'),
	HubNavTogglerComponent: {
		...alone(HubNavToggler, 'HubNavToggler'),
		instance: (element: HTMLElement) => ({
			isOpen: () => element.querySelector('button')!.getAttribute('aria-expanded') === 'true'
		})
	},
	HubNavMobilePanelComponent: alone(HubNavMobilePanel, 'HubNavMobilePanel'),
	HubNavActiveHintComponent: alone(HubNavActiveHint, 'HubNavActiveHint')
};
export default glue;
