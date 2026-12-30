import {
	forwardRef,
	useContext,
	useEffect,
	useRef,
	useState,
	type AnchorHTMLAttributes,
	type ButtonHTMLAttributes,
	type ComponentPropsWithoutRef,
	type CSSProperties,
	type ElementType,
	type ForwardedRef,
	type ReactElement,
	type ReactNode,
	type Ref
} from 'react';
import {
	HubHost,
	hubClassNames,
	hubMergeRefs,
	resolveHubAccent,
	useHubEvent,
	useHubId,
	useHubLayoutEffect
} from 'react-hub-ui-utils';
import { BAR_FOLDED, BAR_SPLIT_MAIN } from '../../../projects/buttons/src/lib/components/button-bar/button-bar-dom';
import { HoldTimer, isHoldKey } from '../../../projects/buttons/src/lib/components/btn/hold-to-confirm';
import type { HubBtnSize, HubBtnVariant, HubSemanticColor } from '../../../projects/buttons/src/lib/models/button.types';
import { ButtonBarContext } from './button-bar-context';
import { useHubButtonColor } from './config';
import { useHubElementEvents } from './dom';

export interface HubButtonProps
	extends
		Omit<ButtonHTMLAttributes<HTMLElement>, 'color'>,
		Pick<AnchorHTMLAttributes<HTMLElement>, 'href' | 'target' | 'rel' | 'download'> {
	/**
	 * Element or component to draw as, such as `'button'`, `'a'` or the link of a router. It has
	 * to pass its `ref` to its root element. Without it the button is a `<hub-button>` element
	 * that announces itself as a button and answers to Enter and Space.
	 */
	as?: ElementType;
	/** Label and icons. */
	children?: ReactNode;
	/** Visual style. @default 'solid' */
	variant?: HubBtnVariant;
	/** Accent. Defaults to the one of {@link HubButtonsProvider}, or `primary`. */
	color?: HubSemanticColor;
	/** Size. @default 'md' */
	size?: HubBtnSize;
	/** Shows a spinner and leaves the button busy and disabled. @default false */
	loading?: boolean;
	/** Disables the button. @default false */
	disabled?: boolean;
	/**
	 * The button fills while it is held and {@link HubButtonProps.onHoldConfirmed} is called
	 * when the hold completes. `onClick` is never called in this mode. @default false
	 */
	holdToConfirm?: boolean;
	/** Milliseconds the button has to be held. @default 1500 */
	holdDuration?: number;
	/** Instruction read by assistive tech while the button asks for a hold. @default 'Hold to confirm' */
	holdLabel?: string;
	/** Called once when a hold lasts the whole duration. */
	onHoldConfirmed?: () => void;
}

/** Keeps the props of the element given in `as`, which forwarding the ref would lose. */
type HubButtonComponentType = <T extends ElementType = 'button'>(
	props: HubButtonProps & { as?: T; ref?: Ref<HTMLElement> } & Omit<ComponentPropsWithoutRef<T>, keyof HubButtonProps>
) => ReactElement | null;

function HubButtonRender(
	{
		as,
		children,
		variant = 'solid',
		color: colorProp,
		size = 'md',
		loading = false,
		disabled = false,
		holdToConfirm = false,
		holdDuration = 1500,
		holdLabel = 'Hold to confirm',
		onHoldConfirmed,
		className,
		style,
		...rest
	}: HubButtonProps & Record<string, unknown>,
	ref: ForwardedRef<HTMLElement>
) {
	const color = useHubButtonColor(colorProp);
	const isElementForm = as === undefined;
	const inert = disabled || loading;
	const [holding, setHolding] = useState(false);
	const host = useRef<HTMLElement | null>(null);

	const duration = useRef(holdDuration);
	duration.current = holdDuration;
	const isInert = useRef(inert);
	isInert.current = inert;
	const confirm = useHubEvent(onHoldConfirmed);
	const [hold] = useState(
		() =>
			new HoldTimer(
				setHolding,
				() => duration.current,
				() => {
					if (!isInert.current) confirm();
				}
			)
	);
	useEffect(() => () => hold.cancel(), [hold]);

	const startHold = () => {
		if (holdToConfirm && !isInert.current) hold.start();
	};
	const cancelHold = () => hold.cancel();
	const events = useHubElementEvents<HTMLElement>(
		{
			/* In hold mode the only way to the action is the hold, so the click goes nowhere. */
			click: (event: Event) => {
				if (!holdToConfirm) return;
				event.stopImmediatePropagation();
				event.preventDefault();
			},
			keydown: (event: KeyboardEvent) => {
				if (holdToConfirm && isHoldKey(event)) {
					/* A held key repeats keydown; only the first one starts the hold. */
					event.preventDefault();
					if (!event.repeat) startHold();
					return;
				}
				const isSpace = event.key === ' ' || event.key === 'Spacebar';
				if (!isElementForm || inert || !(event.key === 'Enter' || isSpace)) return;
				if (isSpace) event.preventDefault();
				(event.currentTarget as HTMLElement).click();
			},
			keyup: (event: KeyboardEvent) => {
				if (!holdToConfirm || !isHoldKey(event)) return;
				event.preventDefault();
				cancelHold();
			},
			pointerdown: (event: PointerEvent) => {
				if (event.button === 0) startHold();
			},
			pointerup: cancelHold,
			pointerleave: cancelHold,
			pointercancel: cancelHold,
			blur: cancelHold,
			/* A long press on touch opens the context menu, which would cancel the hold half way. */
			contextmenu: (event: Event) => {
				if (holdToConfirm) event.preventDefault();
			}
		},
		['click']
	);

	/* React writes a boolean attribute empty. The element says `disabled="true"`, as a stylesheet may expect. */
	useHubLayoutEffect(() => {
		if (!isElementForm && inert) host.current?.setAttribute('disabled', 'true');
	}, [isElementForm, inert]);

	const bar = useContext(ButtonBarContext);
	const id = useHubId('hub-button-bar');
	const register = bar?.register;
	useHubLayoutEffect(() => {
		if (!register || !host.current) return;
		return register({ id, element: host.current, variant, color, size, loading, disabled, holdToConfirm });
	}, [register, id, variant, color, size, loading, disabled, holdToConfirm]);
	const slot = bar?.slot(id);

	const classes = hubClassNames(
		'hub-btn',
		`hub-btn-${variant}`,
		/* Picks up the glass layer's values (ng-hub-ui-ds) on the appearances that use them. */
		variant !== 'link' && 'hub-glass-surface',
		`hub-btn-${color}`,
		`hub-btn-${size}`,
		loading && 'hub-btn-loading',
		disabled && 'hub-btn-disabled',
		holdToConfirm && 'hub-btn-hold',
		holding && 'hub-btn-holding',
		className,
		slot?.folded && BAR_FOLDED,
		slot?.splitMain && BAR_SPLIT_MAIN
	);
	const shared = {
		...rest,
		ref: hubMergeRefs<HTMLElement>(host, events, ref),
		'data-hub-button-bar-id': slot ? id : undefined,
		'aria-busy': loading ? ('true' as const) : undefined,
		'aria-description': holdToConfirm ? holdLabel : undefined,
		style: {
			'--hub-btn-accent': resolveHubAccent(color),
			'--hub-button-hold-duration': holdToConfirm ? `${holdDuration}ms` : undefined,
			...style,
			...(slot && { order: slot.order })
		} as CSSProperties
	};
	const content = (
		<>
			{loading && <span className="hub-btn__spinner" aria-hidden="true" />}
			{children}
		</>
	);

	if (isElementForm) {
		return (
			<HubHost
				as="hub-button"
				{...shared}
				className={classes}
				{...({ disabled: inert ? 'true' : undefined } as object)}
				aria-disabled={inert ? 'true' : undefined}
				role="button"
				tabIndex={inert ? -1 : 0}
			>
				{content}
			</HubHost>
		);
	}
	const Tag = as as ElementType;
	return (
		<Tag {...shared} className={classes} disabled={inert || undefined}>
			{content}
		</Tag>
	);
}

/**
 * Styled button. Draw it as a `<button>` or an `<a>` with `as` whenever you need the semantics
 * of those elements (focus, keyboard activation, form submission).
 *
 * Without `as` it reports `role="button"`, so it must not be nested inside another control.
 *
 * ```tsx
 * <HubButton as="button" type="button"><i className="bi bi-save" /> Save</HubButton>
 * <HubButton as="a" href="/help" variant="link">Help</HubButton>
 * ```
 */
export const HubButton = forwardRef(HubButtonRender) as unknown as HubButtonComponentType;
