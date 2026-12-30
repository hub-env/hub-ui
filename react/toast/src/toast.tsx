import {
	forwardRef,
	useEffect,
	useState,
	type CSSProperties,
	type HTMLAttributes,
	type MouseEvent as ReactMouseEvent
} from 'react';
import { HubHost, hubClassNames, resolveHubAccent, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { HubToastCountdown } from '../../../projects/toast/src/lib/components/toast/toast-countdown';
import { hubToastCustomType, isUrgentHubToast } from '../../../projects/toast/src/lib/components/toast/toast-type';
import type { HubToastData } from './types';

export interface HubToastProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** The toast to paint. */
	data: HubToastData;
	/** Called with the id of the toast when it asks to be removed. */
	onClosed?: (toastId: number) => void;
}

/**
 * One notification, with its own auto-dismiss countdown. `useHubToast` paints it for you; use it on
 * its own only to build a container of your own.
 */
export const HubToast = forwardRef<HTMLElement, HubToastProps>(function HubToast(
	{ data, onClosed, className, style, onClick, ...rest },
	ref
) {
	const { config, toastId, restartToken, onShown$, onTap$ } = data;
	const [progress, setProgress] = useState(100);
	const close = useHubEvent(onClosed);
	const expire = useHubEvent(() => {
		countdown.stop();
		close(toastId);
	});
	const [countdown] = useState(() => new HubToastCountdown(setProgress, expire));

	useHubLayoutEffect(() => {
		countdown.restart(config);
		return () => countdown.stop();
	}, [countdown, config, toastId, restartToken]);

	/* A second run of the effect, as StrictMode makes, must not report the toast twice. */
	const [shown] = useState(() => new WeakSet<object>());
	useEffect(() => {
		if (shown.has(onShown$)) return;
		shown.add(onShown$);
		onShown$.next();
	}, [shown, onShown$]);

	const tap = (event: ReactMouseEvent<HTMLElement>) => {
		onClick?.(event);
		onTap$.next();
		if (config.tapToDismiss) expire();
	};

	const custom = hubToastCustomType(data.type);
	const urgent = isUrgentHubToast(data.type);

	return (
		<HubHost
			{...rest}
			as="hub-toast"
			ref={ref}
			className={hubClassNames('hub-toast', 'hub-glass-surface', className)}
			style={custom ? ({ ...style, '--hub-toast-accent': resolveHubAccent(custom) } as CSSProperties) : style}
			role={urgent ? 'alert' : 'status'}
			aria-live={urgent ? 'assertive' : 'polite'}
			aria-atomic="true"
			data-type={data.type}
			onClick={tap}
		>
			<div
				className="hub-toast__body"
				onMouseEnter={() => countdown.pause(config)}
				onMouseLeave={() => countdown.resume(config)}
			>
				{data.title ? <div className="hub-toast__title">{data.title}</div> : null}
				<div className="hub-toast__message">{data.message}</div>
			</div>
			{config.closeButton && (
				<button
					type="button"
					className="hub-toast__close"
					aria-label={config.closeButtonAriaLabel}
					onClick={(event) => {
						event.stopPropagation();
						expire();
					}}
				>
					<span aria-hidden="true">×</span>
				</button>
			)}
			{config.progressBar && (
				<div
					className="hub-toast__progress"
					role="progressbar"
					aria-valuenow={progress}
					aria-valuemin={0}
					aria-valuemax={100}
				>
					<div className="hub-toast__progress-bar" style={{ width: `${progress}%` }} />
				</div>
			)}
		</HubHost>
	);
});
