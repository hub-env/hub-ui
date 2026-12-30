/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { createElement, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useState } from 'react';
import { useHubOutlet } from 'react-hub-ui-utils';
import { modalService, type HubModal } from './src/modal';
import { useHubModalConfig } from './src/config';
import { dressModalBackdrop } from './src/session';
import { ModalStack } from './src/stack';
import { dressModalWindow, ModalWindow, revealModalElement } from './src/window';
import type { HubModalContent } from './src/types';
import { metadata } from '../bench/core';
import type { Glue } from '../bench/stand-in';
import { HostView } from '../bench/template';

/** A component the test wrote, as content: its template, and its instance for whoever holds the `ref`. */
function contentFrom(type: any): HubModalContent {
	return forwardRef(function TestContent(_, ref) {
		const [view] = useState(() => new HostView(type, () => new type()));
		useImperativeHandle(ref, () => view.instance, [view]);
		useLayoutEffect(() => view.settle(), [view]);
		return <>{view.render()}</>;
	});
}

const adapt = (content: any) => (metadata.has(content) ? contentFrom(content) : content);

/** Each test has a stack of its own, as each Angular test has its own injector. */
function useBenchModal(): HubModal {
	const config = useHubModalConfig();
	const outlet = useHubOutlet();
	const [stack] = useState(() => new ModalStack());
	useEffect(() => () => stack.destroy(), [stack]);
	const [service] = useState(() => modalService(config, stack, outlet));
	return service;
}

/** The window on its own, with the element the stack would give it. */
const StandaloneWindow = forwardRef<HTMLElement | null, Record<string, any>>(function StandaloneWindow(props, ref) {
	const [host, setHost] = useState<HTMLElement | null>(null);
	useImperativeHandle<HTMLElement | null, HTMLElement | null>(ref, () => host, [host]);
	useLayoutEffect(() => {
		if (host) dressModalWindow(host, props);
	});
	const nothing = () => undefined;
	/* A window that no stack made has a header and a footer, as the Angular one does. */
	const options = { headerSelector: '[hubModalHeader]', ...props };
	const inside = host && (
		<ModalWindow options={options} host={host} modal={{ close: nothing, dismiss: nothing }} onDismiss={nothing} />
	);
	return createElement('hub-modal-window', { ref: setHost }, inside);
});

/** The backdrop on its own, shown as the stack shows it. */
const StandaloneBackdrop = forwardRef<HTMLElement | null, Record<string, any>>(function StandaloneBackdrop(props, ref) {
	const [host, setHost] = useState<HTMLElement | null>(null);
	useImperativeHandle<HTMLElement | null, HTMLElement | null>(ref, () => host, [host]);
	useLayoutEffect(() => {
		if (!host) return;
		dressModalBackdrop(host, props);
		revealModalElement(host, props['animation'] ?? true);
	});
	return createElement('hub-modal-backdrop', { ref: setHost });
});

/** Options with no default, which a configuration that nobody touched does not have at all. */
const UNSET = [
	'ariaLabelledBy',
	'ariaDescribedBy',
	'backdropClass',
	'beforeDismiss',
	'centered',
	'container',
	'injector',
	'scrollable',
	'size',
	'windowClass'
];

const glue: Record<string, Glue> = {
	HubModalConfig: {
		instance: (config: Record<string, unknown> | undefined) =>
			Object.fromEntries(UNSET.map((name) => [name, config?.[name]]))
	},
	HubModal: {
		react: useBenchModal,
		instance: (modal: HubModal | undefined) =>
			modal ? { open: (content: any, options?: object) => modal.open(adapt(content), options) } : {}
	},
	HubModalWindow: { react: StandaloneWindow },
	HubModalBackdrop: { react: StandaloneBackdrop }
};
export default glue;
