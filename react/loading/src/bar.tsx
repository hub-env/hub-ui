import {
	createContext,
	forwardRef,
	useContext,
	useEffect,
	useMemo,
	useSyncExternalStore,
	type CSSProperties,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, resolveHubAccent } from 'react-hub-ui-utils';
import { hubLoadingBarModifiers } from '../../../projects/loading/src/lib/components/loading-bar/loading-bar-classes';
import { HUB_LOADING_BAR_DEFAULT_CONFIG, hubLoadingBarTrickle } from '../../../projects/loading/src/lib/loading-bar-defaults';
import type {
	HubLoadingBarConfig,
	HubLoadingBarMode,
	HubLoadingBarPlacement
} from '../../../projects/loading/src/lib/models/loading-bar.types';
import { LoadingBarContext } from './bar-service';

export { HUB_LOADING_BAR_DEFAULT_CONFIG, hubLoadingBarTrickle };

/** The defaults of the bars inside. */
export const HUB_LOADING_BAR_CONFIG = createContext<HubLoadingBarConfig>(HUB_LOADING_BAR_DEFAULT_CONFIG);

export interface HubLoadingBarProviderProps extends Partial<HubLoadingBarConfig> {
	/** Your application. */
	children?: ReactNode;
}

/**
 * Sets the defaults of the loading bar: its pace, accent and label. There is one bar per page, so
 * put it once, around the application: the pace also applies to what starts it from outside React.
 */
export function HubLoadingBarProvider({ children, ...overrides }: HubLoadingBarProviderProps) {
	const state = useContext(LoadingBarContext);
	const config = { ...HUB_LOADING_BAR_DEFAULT_CONFIG, ...overrides };
	/* Written while rendering too: a child may start the bar in an effect, which runs before ours. */
	useMemo(() => (state.config = config), [state, config]);
	useEffect(() => {
		state.config = config;
		return () => void (state.config = HUB_LOADING_BAR_DEFAULT_CONFIG);
	}, [state, config]);
	return <HUB_LOADING_BAR_CONFIG.Provider value={config}>{children}</HUB_LOADING_BAR_CONFIG.Provider>;
}

export interface HubLoadingBarProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
	/** Placement. `overlay` needs a positioned ancestor; `fixed` pins it to the window. @default 'inline' */
	mode?: HubLoadingBarMode;
	/** Edge of the `overlay` and `fixed` modes. @default 'top' */
	placement?: HubLoadingBarPlacement;
	/** Leave it out to follow the service; a number draws that value and `null` hides the bar. */
	progress?: number | null;
	/** Sweeps back and forth instead of filling. @default false */
	indeterminate?: boolean;
	/** Glow on the leading edge. @default true */
	glow?: boolean;
	/** Semantic name, CSS colour or `var(...)` reference. @default null */
	color?: string | null;
	/** Accessible name of the progress bar. @default 'Loading' */
	ariaLabel?: string;
}

/** The thin strip that reports the progress of the page. */
export const HubLoadingBar = forwardRef<HTMLElement, HubLoadingBarProps>(function HubLoadingBar(props, ref) {
	const config = useContext(HUB_LOADING_BAR_CONFIG);
	const {
		mode = 'inline',
		placement = 'top',
		progress,
		indeterminate = false,
		glow = config.glow,
		color = config.color,
		ariaLabel = config.ariaLabel,
		className,
		style,
		...rest
	} = props;

	const state = useContext(LoadingBarContext);
	const followed = useSyncExternalStore(state.subscribe, state.progress, state.progress);
	const followedVisible = useSyncExternalStore(state.subscribe, state.isVisible, state.isVisible);

	const manual = progress !== undefined;
	const value = manual ? (progress ?? 0) : followed;
	const visible = manual ? progress !== null : followedVisible;
	const accent = resolveHubAccent(color);

	return (
		<HubHost
			role="progressbar"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-label={ariaLabel}
			/* Only a real value is announced: what the service trickles is invented. */
			aria-valuenow={visible && manual && !indeterminate ? value : undefined}
			aria-hidden={visible ? undefined : 'true'}
			{...rest}
			as="hub-loading-bar"
			ref={ref}
			className={hubClassNames(
				'hub-loading-bar',
				hubLoadingBarModifiers(mode, placement, indeterminate, glow),
				visible && 'hub-loading-bar--visible',
				className
			)}
			style={
				{
					...style,
					'--hub-loading-bar-progress': `${value}%`,
					...(accent && { '--hub-loading-bar-accent': accent })
				} as CSSProperties
			}
		>
			<span className="hub-loading-bar__indicator" />
		</HubHost>
	);
});
