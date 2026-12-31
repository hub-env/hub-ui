import {
	Children,
	forwardRef,
	Fragment,
	isValidElement,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type AnimationEvent,
	type CSSProperties,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactElement,
	type ReactNode
} from 'react';
import {
	HUB_TRANSLATION_PREFIX,
	HubHost,
	hubClassNames,
	hubTranslate,
	ucfirst,
	useHubHandle,
	useHubId,
	useHubLayoutEffect,
	useHubOverflowTooltip,
	useHubTranslation
} from 'react-hub-ui-utils';
import {
	StepperAnimationDirection,
	StepperLayout,
	type StepperNavVariant,
	type StepperOptions,
	type StepperStepChangeGuard
} from '../../../projects/stepper/src/lib/stepper/stepper-options';
import { isPathInOrder, railTarget, stepperAccent } from '../../../projects/stepper/src/lib/stepper/stepper.logic';
import { StepperContext, StepSlotContext, type StepperContextValue, type StepRegistration } from './context';
import { HubStep, type HubStepProps } from './step';
import type { HubStepperNavContext, HubStepperRender, HubStepState, HubStepTriggerContext } from './types';

export interface HubStepperProps extends HTMLAttributes<HTMLElement> {
	/** The `HubStep` steps, in order. */
	children?: ReactNode;
	/** Accent: a variant name or any CSS color. Primary without it. */
	variant?: string;
	/** Label of the back button, instead of the translated one. @default null */
	backLabel?: string | null;
	/** Label of the continue button, instead of the translated one. @default null */
	continueLabel?: string | null;
	/** Label of the submit button, instead of the translated one. @default null */
	submitLabel?: string | null;
	/** Cuts long titles of the rail and shows them whole in a tooltip. @default false */
	truncateTitles?: boolean;
	/** Accessible name of the rail. @default 'Steps' */
	railLabel?: string;
	/** Which rail is drawn. The track also refuses a forward jump over a step out of order. @default 'pills' */
	nav?: StepperNavVariant;
	/** Whether the row with the back, continue and submit buttons is painted. @default true */
	showControls?: boolean;
	/** Makes the track rail a progress indicator that cannot be clicked. @default false */
	railReadonly?: boolean;
	/** Text read on a track marker that is in order, instead of the translated one. @default null */
	inOrderLabel?: string | null;
	/**
	 * Asked before the active step changes, while it is still the one being left. `false`, a promise
	 * of `false` or a rejected promise cancels the move. @default null
	 */
	beforeStepChange?: StepperStepChangeGuard | null;
	/** Layout and direction. */
	options?: StepperOptions;
	/** Draws each trigger of the pills rail. Call `goTo` on the `ref` to move. */
	renderStepTrigger?: HubStepperRender<HubStepTriggerContext>;
	/** Draws the whole rail. */
	renderNav?: HubStepperRender<HubStepperNavContext>;
	/** A `HubPreviousButton` that takes the place of the built-in back button. */
	previousButton?: ReactNode;
	/** A `HubNextButton` that takes the place of the built-in continue button. */
	nextButton?: ReactNode;
	/** A `HubSubmitButton` that takes the place of the built-in submit button. */
	submitButton?: ReactNode;
	/** The last step was completed. */
	onCompleted?: () => void;
	/** The stepper moved back, to this index. */
	onPreviousStep?: (index: number) => void;
	/** The stepper moved forward, to this index. */
	onNextStep?: (index: number) => void;
}

/** What the `ref` of a stepper gives. */
export interface HubStepperHandle {
	/** The root element of the stepper. */
	element: HTMLElement;
	/** Position of the active step. */
	readonly currentIndex: number;
	/** The steps, in order. */
	readonly steps: HubStepState[];
	/** The active step, or `null` when there is none at that position. */
	readonly currentStep: HubStepState | null;
	/** The layout in use. */
	layout(): StepperLayout;
	/** Moves to the previous step. */
	goToPrevious(): void;
	/** Moves to the next step. */
	goToNext(): void;
	/** Moves to a step, when it allows it and `beforeStepChange` lets the move through. */
	goTo(index: number): void;
	/** Whether the step exists and is enabled. */
	canNavigateTo(index: number): boolean;
	/** Whether the step is done and sound. */
	isInOrder(index: number): boolean;
	/** Whether a jump to the step is allowed by the order of the steps before it. */
	isReachable(index: number): boolean;
	/** Calls `onCompleted`. */
	complete(): void;
}

/** The class that asks for the content transition, in either spelling. */
const ANIMATED = /(^|\s)(hub-)?stepper--animated(\s|$)/;

/** A title of the rail, with a tooltip while it is cut. */
function Title({ className, text }: { className: string; text: string }) {
	return (
		<span className={className} {...useHubOverflowTooltip<HTMLSpanElement>(text)}>
			{text}
		</span>
	);
}

/**
 * The children as a list with their keys, opening the fragments, so that steps grouped in one keep
 * the place where each was written.
 */
function flatten(children: ReactNode, prefix = ''): Array<[string, ReactNode]> {
	return Children.toArray(children).flatMap((child, at): Array<[string, ReactNode]> => {
		const key = `${prefix}${isValidElement(child) ? child.key : at}`;
		return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
			? flatten(child.props.children, `${key}/`)
			: [[key, child]];
	});
}

/** The steps written as elements, which is all the server knows before any of them registers. */
function written(children: ReactNode): Array<[string, StepRegistration]> {
	return flatten(children)
		.filter((entry): entry is [string, ReactElement<HubStepProps>] => isValidElement(entry[1]) && entry[1].type === HubStep)
		.map(([key, { props }], slot) => {
			const { title, disabled = false, valid = null } = props;
			return [key, { slot, title, disabled, valid }];
		});
}

const Arrow = ({ forward, rtl }: { forward: boolean; rtl: boolean }) => (
	<span className="hub-stepper__button-icon stepper__button-icon" aria-hidden="true">
		{forward === rtl ? '\u2190' : '\u2192'}
	</span>
);

const Tick = () => (
	<svg className="hub-stepper__track-tick" viewBox="0 0 16 16" focusable="false">
		<path
			d="M3.5 8.5l3 3 6-6"
			fill="none"
			stroke="currentColor"
			strokeWidth="2.4"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
);

/** The two spellings of a class of the stepper: the prefixed one and the one kept beside it. */
const both = (name: string, on: unknown = true) => !!on && `hub-stepper${name} stepper${name}`;

/**
 * Multi-step workflow with a rail, the content of the active step and the buttons that move between
 * them. The `ref` gives a {@link HubStepperHandle}.
 */
export const HubStepper = forwardRef<HubStepperHandle, HubStepperProps>(function HubStepper(
	{
		children,
		variant,
		backLabel = null,
		continueLabel = null,
		submitLabel = null,
		truncateTitles = false,
		railLabel = 'Steps',
		nav = 'pills',
		showControls = true,
		railReadonly = false,
		inOrderLabel = null,
		beforeStepChange = null,
		options,
		renderStepTrigger,
		renderNav,
		previousButton,
		nextButton,
		submitButton,
		onCompleted,
		onPreviousStep,
		onNextStep,
		className,
		style,
		...rest
	},
	ref
) {
	const id = useHubId('hub-stepper');
	const translation = useHubTranslation();
	const host = useRef<HTMLElement>(null);
	const frame = useRef(0);
	const [panel, setPanel] = useState<HTMLElement | null>(null);
	const [registry, setRegistry] = useState<ReadonlyMap<string, StepRegistration>>(() => new Map());
	const [current, setCurrent] = useState(0);
	const [animating, setAnimating] = useState(false);
	const [direction, setDirection] = useState(StepperAnimationDirection.Forward);
	const [focused, setFocused] = useState<number | null>(null);
	/* `null` until the first steps arrive: the one the stepper starts on counts as visited. */
	const [visited, setVisited] = useState<ReadonlySet<string> | null>(null);

	const layout = options?.layout ?? StepperLayout.Vertical;
	const rtl = options?.rtl ?? false;
	/* Read from the element, where the application may add the class by hand. */
	const isAnimated = () => ANIMATED.test(host.current?.className ?? className ?? '');
	const [animated, setAnimated] = useState(() => ANIMATED.test(className ?? ''));
	const trackReadonly = nav === 'track' && railReadonly;
	const orientation = layout === StepperLayout.Sidebar ? 'vertical' : 'horizontal';

	const entries = registry.size ? [...registry].sort(([, a], [, b]) => a.slot - b.slot) : written(children);
	const ids = entries.map(([key]) => key);
	const steps: HubStepState[] = entries.map(([key, { title, disabled, valid }], index) => {
		const seen = visited ? visited.has(key) : index === current;
		return { index, title, disabled, valid, visited: seen, inOrder: valid ?? seen };
	});

	/* Moves are asked for one after another, and from a promise, before React paints again. */
	const live = useRef({ steps, ids, current, visited });
	live.current = { steps, ids, current, visited };

	const inBounds = (index: number) => index >= 0 && index < live.current.steps.length;
	const canNavigateTo = (index: number) => inBounds(index) && !live.current.steps[index].disabled;
	const isInOrder = (index: number) => live.current.steps[index]?.inOrder ?? false;
	const isReachable = (index: number) => canNavigateTo(index) && isPathInOrder(live.current.current, index, isInOrder);
	const canActivate = (index: number) => (nav === 'track' ? isReachable(index) : canNavigateTo(index));

	function apply(index: number) {
		const { current: previous, ids: keys, visited: before } = live.current;
		if (index === previous || !canNavigateTo(index)) return;
		const seen = new Set(before ?? keys.slice(previous, previous + 1)).add(keys[index]);
		live.current = {
			...live.current,
			current: index,
			visited: seen,
			steps: live.current.steps.map((step) =>
				step.index === index ? { ...step, visited: true, inOrder: step.valid ?? true } : step
			)
		};
		setVisited(seen);
		setCurrent(index);
		setDirection(index > previous ? StepperAnimationDirection.Forward : StepperAnimationDirection.Backward);
		setFocused(null);
		cancelAnimationFrame(frame.current);
		setAnimating(false);
		if (isAnimated()) frame.current = requestAnimationFrame(() => setAnimating(true));
		(index > previous ? onNextStep : onPreviousStep)?.(index);
	}

	function goTo(index: number) {
		if (!canNavigateTo(index) || index === live.current.current) return;
		if (!beforeStepChange) {
			apply(index);
			return;
		}
		const answer = beforeStepChange({ from: live.current.current, to: index });
		if (answer instanceof Promise) {
			answer.then(
				/* The guard may answer long after: the move is made by the render of that moment, if any is left. */
				(allowed) => allowed !== false && mounted.current && latest.current.apply(index),
				() => undefined
			);
		} else if (answer !== false) {
			apply(index);
		}
	}

	const latest = useRef({ apply, goTo, isReachable, onCompleted });
	latest.current = { apply, goTo, isReachable, onCompleted };

	const goToPrevious = () => goTo(live.current.current - 1);
	const goToNext = () => goTo(live.current.current + 1);
	const complete = () => latest.current.onCompleted?.();

	useHubHandle(ref, {
		get element() {
			return host.current!;
		},
		get currentIndex() {
			return live.current.current;
		},
		get steps() {
			return live.current.steps;
		},
		get currentStep() {
			return live.current.steps[live.current.current] ?? null;
		},
		layout: () => layout,
		goToPrevious,
		goToNext,
		goTo,
		canNavigateTo,
		isInOrder,
		isReachable,
		complete
	});

	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			cancelAnimationFrame(frame.current);
		};
	}, []);

	/* The class arrives with `className`, which the render above cannot read back from the element yet. */
	useHubLayoutEffect(() => setAnimated(isAnimated()));

	useEffect(() => {
		const watcher = new MutationObserver(() => setAnimated(isAnimated()));
		watcher.observe(host.current!, { attributeFilter: ['class'] });
		return () => watcher.disconnect();
	}, []);

	/* The steps register before this runs, so the first one is known by then. */
	useHubLayoutEffect(() => {
		if (!visited && registry.size) setVisited(new Set(live.current.ids.slice(current, current + 1)));
	}, [visited, registry, current]);

	const register = useCallback((key: string, registration: StepRegistration) => {
		setRegistry((known) => new Map(known).set(key, registration));
	}, []);
	const unregister = useCallback((key: string) => {
		setRegistry((known) => {
			const next = new Map(known);
			next.delete(key);
			return next;
		});
	}, []);

	const context: StepperContextValue = {
		steps,
		ids,
		current,
		panel,
		register,
		unregister,
		goToNext: () => latest.current.goTo(live.current.current + 1),
		goToPrevious: () => latest.current.goTo(live.current.current - 1),
		complete,
		isReachable: (index) => latest.current.isReachable(index)
	};

	const label = (given: string | null, key: string) =>
		given ?? ucfirst(hubTranslate(translation, key, undefined, 'HUBUI.STEPPER'));

	const tabId = (index: number) => `${id}-tab-${index}`;
	const panelId = (index: number) => `${id}-panel-${index}`;
	const tabIndexFor = (index: number) => ((focused ?? current) === index ? 0 : -1);
	const titleOf = (step: HubStepState) => step.title ?? `Step ${step.index + 1}`;

	function onRailKeyDown(event: KeyboardEvent<HTMLElement>, index: number) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			if (canActivate(index)) goTo(index);
			return;
		}
		const target = railTarget(live.current.steps, event.key, index);
		if (target === null || target < 0) return;
		event.preventDefault();
		setFocused(target);
		/* Scoped to the rail, so a stepper inside a step adds no tabs. */
		const rail = host.current!.querySelector('.hub-stepper__nav') ?? host.current!;
		rail.querySelectorAll<HTMLElement>('.hub-stepper__nav-trigger, .stepper__nav-trigger, [role="tab"]')[target]?.focus();
	}

	/* Arrows, Home and End on a trigger of the application. Enter and Space are left to its own handler. */
	function onCustomTriggerKeyDown(event: KeyboardEvent<HTMLElement>, index: number) {
		if (!renderStepTrigger || event.defaultPrevented || event.key === 'Enter' || event.key === ' ') return;
		if ((event.target as Element).getAttribute('role') === 'tab') onRailKeyDown(event, index);
	}

	/** What the interactive triggers of both rails share. */
	const tabProps = (index: number, enabled: boolean) => ({
		type: 'button' as const,
		role: 'tab',
		id: tabId(index),
		'aria-selected': current === index,
		'aria-current': current === index ? ('step' as const) : undefined,
		'aria-controls': panelId(index),
		'aria-disabled': enabled ? undefined : true,
		tabIndex: tabIndexFor(index),
		disabled: !enabled,
		onClick: () => goTo(index),
		onKeyDown: (event: KeyboardEvent<HTMLElement>) => onRailKeyDown(event, index)
	});

	function trigger(step: HubStepState): ReactNode {
		const { index, title } = step;
		const enabled = canNavigateTo(index);
		if (renderStepTrigger) {
			return renderStepTrigger({
				step,
				title,
				index,
				isCurrent: current === index,
				isCompleted: index < current,
				disabled: !enabled,
				visited: step.visited,
				valid: step.valid,
				inOrder: step.inOrder,
				reachable: isReachable(index)
			});
		}
		return (
			<button
				{...tabProps(index, enabled)}
				className={hubClassNames(
					'hub-stepper__nav-trigger stepper__nav-trigger',
					both('__nav-trigger--current', current === index),
					both('__nav-trigger--completed', index < current)
				)}
			>
				<Title className="hub-stepper__nav-title stepper__nav-title" text={title || `Step ${index + 1}`} />
			</button>
		);
	}

	const trackDone = (index: number) => index !== current && isInOrder(index);

	function trackStep(step: HubStepState): ReactNode {
		const { index } = step;
		const state = [
			'hub-stepper__track-step',
			current === index && 'hub-stepper__track-step--current',
			!trackReadonly && step.visited && 'hub-stepper__track-step--visited',
			trackDone(index) && 'hub-stepper__track-step--in-order'
		];
		const body = (
			<>
				<span className="hub-stepper__track-marker" aria-hidden="true">
					<span className="hub-stepper__track-number">{index + 1}</span>
					{trackDone(index) && <Tick />}
				</span>
				<Title className="hub-stepper__track-title" text={titleOf(step)} />
				{trackDone(index) && <span className="hub-stepper__track-status">{label(inOrderLabel, 'IN_ORDER')}</span>}
			</>
		);
		/* A read-only rail is a progress indicator: no button and no tab stop. */
		return trackReadonly ? (
			<div
				className={hubClassNames(...state, 'hub-stepper__track-step--readonly')}
				aria-current={current === index ? 'step' : undefined}
			>
				{body}
			</div>
		) : (
			<button
				{...tabProps(index, isReachable(index))}
				className={hubClassNames(...state, step.valid === false && 'hub-stepper__track-step--out-of-order')}
			>
				{body}
			</button>
		);
	}

	const rail = () => {
		if (renderNav) return renderNav({ steps, currentIndex: current });
		if (nav === 'track') {
			return (
				<ol
					className="hub-stepper__track"
					role={trackReadonly ? undefined : 'tablist'}
					aria-orientation={trackReadonly ? undefined : orientation}
					aria-label={railLabel}
				>
					{steps.map((step) => (
						<li
							key={step.index}
							className={hubClassNames(
								'hub-stepper__track-item',
								step.index === steps.length - 1 && 'hub-stepper__track-item--last'
							)}
							role={trackReadonly ? undefined : 'presentation'}
						>
							{trackStep(step)}
							{step.index < steps.length - 1 && (
								<span
									className={hubClassNames(
										'hub-stepper__track-connector',
										trackDone(step.index) && 'hub-stepper__track-connector--in-order'
									)}
									aria-hidden="true"
								/>
							)}
						</li>
					))}
				</ol>
			);
		}
		return (
			<ul
				className="hub-stepper__nav-list stepper__nav-list"
				role="tablist"
				aria-orientation={orientation}
				aria-label={railLabel}
			>
				{steps.map((step) => (
					<li
						key={step.index}
						className="hub-stepper__nav-item stepper__nav-item"
						role="presentation"
						onKeyDown={(event) => onCustomTriggerKeyDown(event, step.index)}
					>
						{trigger(step)}
					</li>
				))}
			</ul>
		);
	};

	/** A built-in button of the controls row. */
	const control = (modifier: string, move: () => void, enabled: boolean, content: ReactNode) => (
		<button
			type="button"
			className={`hub-stepper__button hub-stepper__button--${modifier} stepper__button stepper__button--${modifier}`}
			onClick={move}
			disabled={!enabled}
		>
			{content}
		</button>
	);

	const accent = stepperAccent(variant);
	const last = steps.length - 1;

	return (
		<HUB_TRANSLATION_PREFIX.Provider value="HUBUI.STEPPER">
			<StepperContext.Provider value={context}>
				<HubHost
					as="hub-stepper"
					data-variant={variant}
					{...rest}
					ref={host}
					className={hubClassNames(
						'hub-stepper stepper',
						both('--layout-vertical', layout === StepperLayout.Vertical),
						both('--layout-sidebar', layout === StepperLayout.Sidebar),
						both('--rtl', rtl),
						both('--truncate-titles', truncateTitles),
						nav === 'track' && 'hub-stepper--nav-track',
						className
					)}
					style={accent ? ({ '--hub-stepper-accent': accent, ...style } as CSSProperties) : style}
				>
					<nav className="hub-stepper__nav stepper__nav">{rail()}</nav>
					<div
						className={hubClassNames(
							'hub-stepper__content stepper__content',
							both('__content--animated', animated),
							both('__content--animating', animating),
							both(`__content--${direction}`)
						)}
					>
						<div
							ref={setPanel}
							className="hub-stepper__content-panel stepper__content-panel"
							role={trackReadonly ? undefined : 'tabpanel'}
							id={panelId(current)}
							aria-labelledby={trackReadonly ? undefined : tabId(current)}
							onAnimationEnd={(event: AnimationEvent) => {
								if (event.target === event.currentTarget) setAnimating(false);
							}}
						>
							{flatten(children).map(([key, child], slot) => (
								<StepSlotContext.Provider key={key} value={slot}>
									{child}
								</StepSlotContext.Provider>
							))}
						</div>
					</div>
					{showControls && (
						<div className="hub-stepper__controls stepper__controls">
							{current > 0 &&
								(previousButton ??
									control(
										'back',
										goToPrevious,
										canNavigateTo(current - 1),
										<>
											<Arrow forward={false} rtl={rtl} /> {label(backLabel, 'BACK')}
										</>
									))}
							{current < last &&
								(nextButton ??
									control(
										'next',
										goToNext,
										isReachable(current + 1),
										<>
											{label(continueLabel, 'CONTINUE')} <Arrow forward rtl={rtl} />
										</>
									))}
							{current === last &&
								(submitButton ??
									control(
										'submit',
										complete,
										canNavigateTo(current) && isInOrder(current),
										label(submitLabel, 'SUBMIT')
									))}
						</div>
					)}
				</HubHost>
			</StepperContext.Provider>
		</HUB_TRANSLATION_PREFIX.Provider>
	);
});
