import {
	createContext,
	forwardRef,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
	type CSSProperties,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, resolveHubAccent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { hubLoadingBarModifiers } from '../../../projects/loading/src/lib/components/loading-bar/loading-bar-classes';
import { HUB_LOADING_BAR_DEFAULT_CONFIG, hubLoadingBarTrickle } from '../../../projects/loading/src/lib/loading-bar-defaults';
import type {
	HubLoadingBarConfig,
	HubLoadingBarMode,
	HubLoadingBarPlacement
} from '../../../projects/loading/src/lib/models/loading-bar.types';
import { LoadingBarContext, LoadingBarState } from './bar-service';
import { onServer, withGiven } from './internal';

export { HUB_LOADING_BAR_DEFAULT_CONFIG, hubLoadingBarTrickle };

/** The defaults of the bars inside. */
export const HUB_LOADING_BAR_CONFIG = createContext<HubLoadingBarConfig>(HUB_LOADING_BAR_DEFAULT_CONFIG);

export interface HubLoadingBarProviderProps extends Partial<HubLoadingBarConfig> {
	/** Your application. */
	children?: ReactNode;
	/**
	 * Gives what is inside a bar of its own, with its own count of callers, instead of the one of the
	 * page. It starts from the defaults of the closest provider. @default false
	 */
	isolated?: boolean;
}

/**
 * Sets the defaults of the loading bar: its pace, accent and label. The page has one bar, so put it
 * once, around the application: the pace also applies to what starts it from outside React. A part
 * of the page that reports its own work asks for an `isolated` one.
 */
export function HubLoadingBarProvider({ children, isolated = false, ...overrides }: HubLoadingBarProviderProps) {
	const inherited = useContext(HUB_LOADING_BAR_CONFIG);
	const shared = useContext(LoadingBarContext);
	const [own] = useState(() => new LoadingBarState());
	const state = isolated ? own : shared;
	const config = withGiven(isolated ? inherited : HUB_LOADING_BAR_DEFAULT_CONFIG, overrides);
	/* Nothing can stop the timers of a bar once its provider is gone. */
	useEffect(() => () => own.engine.dispose(), [own]);
	/* Written while rendering too: a child may start the bar in an effect, which runs before ours. */
	useMemo(() => (state.config = config), [state, config]);
	/* Before any effect of a child, and without going back to the defaults in between. */
	const written = useRef(config);
	useHubLayoutEffect(() => {
		state.config = written.current = config;
	}, [state, config]);
	/* A provider that replaces this one has written its own by now, which stays. */
	useEffect(
		() => () => {
			if (state.config === written.current) state.config = HUB_LOADING_BAR_DEFAULT_CONFIG;
		},
		[state]
	);
	const provided = <HUB_LOADING_BAR_CONFIG.Provider value={config}>{children}</HUB_LOADING_BAR_CONFIG.Provider>;
	return <LoadingBarContext.Provider value={state}>{provided}</LoadingBarContext.Provider>;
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
	const followed = useSyncExternalStore(state.subscribe, state.progress, onServer(state.progress, 0));
	const followedVisible = useSyncExternalStore(state.subscribe, state.isVisible, onServer(state.isVisible, false));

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
