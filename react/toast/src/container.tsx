import { forwardRef, useContext, useEffect, useSyncExternalStore, type HTMLAttributes } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import type { HubToastPosition } from '../../../projects/toast/src/lib/models/toast-config.types';
import { hubToastStackOrder } from '../../../projects/toast/src/lib/services/toast-stack';
import { ToastStackContext, type ToastStack } from './stack';
import { HubToast } from './toast';

/** The toasts of one corner, without the element around them. */
function ToastList({ stack, position }: { stack: ToastStack; position: string }) {
	const all = useSyncExternalStore(stack.subscribe, stack.toasts, stack.toasts);
	const toasts = all.filter((toast) => toast.config.positionClass === position);
	const order = hubToastStackOrder(toasts);
	return toasts.map((toast) => (
		<HubToast key={toast.toastId} data={toast} style={{ zIndex: order.get(toast.toastId) }} onClosed={stack.remove} />
	));
}

export interface HubToastContainerProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Corner it anchors to, and whose toasts it paints. @default 'toast-top-right' */
	position?: HubToastPosition | (string & {});
}

/**
 * The fixed corner that paints the toasts of one position. `useHubToast` puts one in the body for
 * each position it needs, so you do not have to write it.
 */
export const HubToastContainer = forwardRef<HTMLElement, HubToastContainerProps>(function HubToastContainer(
	{ position = 'toast-top-right', className, ...rest },
	ref
) {
	const stack = useContext(ToastStackContext);
	return (
		<HubHost
			{...rest}
			as="hub-toast-container"
			ref={ref}
			className={hubClassNames('hub-toast-container', position, className)}
		>
			<ToastList stack={stack} position={position} />
		</HubHost>
	);
});

/** A container the stack put in the body by itself. It takes its element with it when it goes. */
export function MountedToastContainer({ stack, position, host }: { stack: ToastStack; position: string; host: HTMLElement }) {
	useEffect(() => {
		stack.containers.set(position, host);
		if (!host.isConnected) document.body.appendChild(host);
		return () => {
			stack.containers.delete(position);
			host.remove();
		};
	}, [stack, position, host]);
	return <ToastList stack={stack} position={position} />;
}
