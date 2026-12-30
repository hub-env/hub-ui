/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { forwardRef, useState, type ReactNode } from 'react';
import { Observable } from 'rxjs';
import type { HubStream } from 'react-hub-ui-utils';
import {
	HubToastContainer,
	HubToastProvider,
	type HubToastApi,
	type HubToastContainerProps,
	type HubToastData,
	type HubToastRef
} from './src/index';
import { ToastStack, ToastStackContext } from './src/stack';
import type { Glue } from '../bench/stand-in';

/** Each test has a stack of its own, as each Angular test has its own injector. */
function OwnStack({ children }: { children: ReactNode }) {
	const [stack] = useState(() => new ToastStack());
	return <ToastStackContext.Provider value={stack}>{children}</ToastStackContext.Provider>;
}

/** The tests read the lifecycle with rxjs, which subscribes with an observer. */
const observed = (stream: HubStream<void>) =>
	new Observable<void>((observer) => {
		const subscription = stream.subscribe(
			(value) => observer.next(value),
			() => observer.complete()
		);
		return () => subscription.unsubscribe();
	});

const handle = (ref: HubToastRef) => ({
	...ref,
	onShown: observed(ref.onShown),
	onHidden: observed(ref.onHidden),
	onTap: observed(ref.onTap)
});

function service(api: HubToastApi) {
	const calls = Object.fromEntries(
		(['success', 'error', 'warning', 'info', 'show'] as const).map((name) => [
			name,
			(...args: Parameters<HubToastApi['show']>) => handle((api[name] as HubToastApi['show'])(...args))
		])
	);
	const token = (toastId: number) => () => api.toasts.find((one) => one.toastId === toastId)!.restartToken;
	return { ...calls, toasts: () => api.toasts.map((one) => ({ ...one, restartToken: token(one.toastId) })) };
}

/*
 * The Angular test takes every container out of the page before the tree goes, its own included.
 * React removes only the outermost node of what it unmounts, so a wrapper keeps that from failing.
 */
const Wrapped = forwardRef<HTMLElement, HubToastContainerProps>(function Wrapped(props, ref) {
	return (
		<div>
			<HubToastContainer {...props} ref={ref} />
		</div>
	);
});

const glue: Record<string, Glue> = {
	HubToastContainerComponent: { react: Wrapped },
	provideToast: {
		provider: ([config], children) => (
			<OwnStack>
				<HubToastProvider {...config}>{children}</HubToastProvider>
			</OwnStack>
		)
	},
	HubToastService: { instance: (api: HubToastApi | undefined) => (api ? service(api) : {}) },
	HubToastComponent: {
		/* The test writes the restart token as a signal. */
		props: (props) => ({
			...props,
			data: { ...props['data'], restartToken: props['data'].restartToken() } satisfies HubToastData
		}),
		instance: (element: HTMLElement) => ({
			accentToken: () => element.style.getPropertyValue('--hub-toast-accent') || null,
			onTap: () => element.click()
		})
	}
};
export default glue;
