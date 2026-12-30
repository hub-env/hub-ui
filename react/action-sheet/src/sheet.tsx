import {
	forwardRef,
	useImperativeHandle,
	useEffect,
	useRef,
	useState,
	type CSSProperties,
	type ForwardedRef,
	type HTMLAttributes,
	type PointerEvent,
	type RefObject
} from 'react';
import { useHubId, useHubLayoutEffect } from '../../utils/src/hooks';
import { HubHost } from '../../utils/src/host';
import {
	customSheetAccent,
	findCancelButton,
	focusFirstSheetAction,
	groupActions,
	MIN_DRAG_THRESHOLD,
	playSheetExit,
	settleUnlessRefused,
	sheetDragOffset,
	startSheetDrag,
	toClassList,
	wrapSheetTab,
	type HubResolvedActionSheetOptions
} from '../../../projects/action-sheet/src/lib/components/action-sheet/action-sheet-view';
import type {
	HubActionSheetButton,
	HubActionSheetDismissReason
} from '../../../projects/action-sheet/src/lib/models/action-sheet.types';
import type { HubActionSheetRef } from './ref';

export interface HubActionSheetComponentProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Content and behaviour of the sheet, already merged with the defaults. */
	options: HubResolvedActionSheetOptions<any>;
	/** The handle the sheet answers to. */
	sheetRef: HubActionSheetRef<any>;
}

/** What the `ref` of a sheet gives. */
export interface HubActionSheetHandle {
	/** The root element. */
	element: HTMLElement;
	/** Plays the closing animation and calls `done` once it is over. */
	playExit(done: () => void): void;
}

const join = (...names: unknown[]): string => names.filter(Boolean).join(' ');

/**
 * What a sheet does and paints inside its root element, whoever made that element.
 *
 * @param host The root element.
 * @returns The classes and the accent of the root, what goes inside, and its handle.
 */
function useSheet(
	host: RefObject<HTMLElement | null>,
	options: HubResolvedActionSheetOptions<any>,
	sheetRef: HubActionSheetRef<any>,
	ref: ForwardedRef<HubActionSheetHandle>
) {
	const headerId = useHubId('hub-action-sheet-header');
	/* Kept in a ref as well, because a drag reads it before React has painted again. */
	const drag = useRef({ active: false, start: 0, offset: 0, threshold: MIN_DRAG_THRESHOLD });
	const [painted, setPainted] = useState({ dragging: false, offset: 0 });
	const paint = () => setPainted({ dragging: drag.current.active, offset: drag.current.offset });

	const cancel = findCancelButton(options.buttons);
	const accent = customSheetAccent(options.variant);

	const dismissBy = (reason: HubActionSheetDismissReason) =>
		void settleUnlessRefused(cancel?.handler, () => sheetRef.settle({ role: reason }));

	useHubLayoutEffect(() => focusFirstSheetAction(host.current!), [host]);

	useImperativeHandle(
		ref,
		() => ({
			get element() {
				return host.current!;
			},
			playExit: (done: () => void) => playSheetExit(host.current!, options.animation, done)
		}),
		[options.animation]
	);

	/* On the document, so the keys work wherever the focus has gone. */
	const onKey = useRef<(event: KeyboardEvent) => void>(() => undefined);
	useHubLayoutEffect(() => {
		onKey.current = (event) => {
			if (event.altKey || event.ctrlKey || event.metaKey) return;
			if (event.key === 'Tab') wrapSheetTab(event, host.current!);
			else if ((event.key === 'Escape' || event.key === 'Esc') && !event.shiftKey && options.keyboard)
				dismissBy('escape');
		};
	});
	useEffect(() => {
		const listener = (event: KeyboardEvent) => onKey.current(event);
		document.addEventListener('keydown', listener);
		return () => document.removeEventListener('keydown', listener);
	}, []);

	const onDragStart = (event: PointerEvent) => {
		if (!options.swipeToClose || event.button !== 0) return;
		const threshold = startSheetDrag(event.nativeEvent, host.current!);
		drag.current = { active: true, start: event.clientY, offset: 0, threshold };
		paint();
	};
	const onDragMove = (event: PointerEvent) => {
		if (!drag.current.active) return;
		drag.current.offset = sheetDragOffset(event.clientY - drag.current.start);
		paint();
	};
	const onDragEnd = () => {
		const { active, offset, threshold } = drag.current;
		if (!active) return;
		drag.current = { ...drag.current, active: false, offset: 0 };
		paint();
		if (offset >= threshold) dismissBy('swipe');
	};

	const action = (button: HubActionSheetButton, key?: number) => (
		<button
			key={key}
			type="button"
			className={join(
				'hub-action-sheet__action',
				['destructive', 'cancel', 'selected'].includes(button.role ?? '') && `hub-action-sheet__action--${button.role}`,
				...toClassList(button.cssClass)
			)}
			disabled={button.disabled ?? false}
			aria-current={button.role === 'selected' ? true : undefined}
			onClick={() => {
				if (!button.disabled)
					void settleUnlessRefused(button.handler, () => sheetRef.settle({ role: button.role, data: button.data }));
			}}
		>
			{button.icon && <i className={`hub-action-sheet__icon ${button.icon}`} aria-hidden="true" />}
			<span className="hub-action-sheet__label">{button.text}</span>
		</button>
	);

	const classes = [
		'hub-action-sheet',
		options.animation && 'hub-action-sheet--animated',
		painted.dragging && 'hub-action-sheet--dragging'
	];
	const body = (
		<>
			<div
				className="hub-action-sheet__backdrop"
				onClick={() => {
					if (options.backdropDismiss) dismissBy('backdrop');
				}}
			/>
			<div
				className={join('hub-action-sheet__sheet', 'hub-glass-surface', ...toClassList(options.panelClass))}
				role="dialog"
				aria-modal="true"
				tabIndex={-1}
				aria-labelledby={options.header ? headerId : undefined}
				aria-label={options.header ? undefined : options.ariaLabel}
				style={painted.offset ? { transform: `translateY(${painted.offset}px)` } : undefined}
			>
				{options.swipeToClose && (
					<div
						className="hub-action-sheet__grip"
						onPointerDown={onDragStart}
						onPointerMove={onDragMove}
						onPointerUp={onDragEnd}
						onPointerCancel={onDragEnd}
					>
						<span className="hub-action-sheet__handle" aria-hidden="true" />
					</div>
				)}
				{(options.header || options.subHeader) && (
					<header className="hub-action-sheet__heading">
						{options.header && (
							<h2 className="hub-action-sheet__header" id={headerId}>
								{options.header}
							</h2>
						)}
						{options.subHeader && <p className="hub-action-sheet__sub-header">{options.subHeader}</p>}
					</header>
				)}
				<div className="hub-action-sheet__body">
					{groupActions(options.buttons, cancel).map((group, index) => (
						<div key={index} className="hub-action-sheet__group">
							{group.title && <p className="hub-action-sheet__group-title">{group.title}</p>}
							{group.buttons.map(action)}
						</div>
					))}
				</div>
				{cancel && <div className="hub-action-sheet__cancel">{action(cancel)}</div>}
			</div>
		</>
	);

	return { classes, accent, body };
}

/**
 * The sheet itself. Open it with `useHubActionSheet().open()`, which puts it on the page and takes
 * it away.
 *
 * @deprecated Mounted by hand it resolves its result and stays on screen.
 */
export const HubActionSheetComponent = forwardRef<HubActionSheetHandle, HubActionSheetComponentProps>(
	function HubActionSheetComponent({ options, sheetRef, className, style, ...rest }, ref) {
		const host = useRef<HTMLElement>(null);
		const { classes, accent, body } = useSheet(host, options, sheetRef, ref);
		return (
			<HubHost
				as="hub-action-sheet"
				{...rest}
				ref={host}
				className={join(...classes, className)}
				data-variant={options.variant ?? undefined}
				style={{ ...(accent && { '--hub-action-sheet-accent': accent }), ...style } as CSSProperties}
			>
				{body}
			</HubHost>
		);
	}
);

/**
 * The sheet of the service, painted inside an element the service puts on the page and takes away
 * itself, so that removing it from outside does no harm.
 */
export const HostedActionSheet = forwardRef<
	HubActionSheetHandle,
	Pick<HubActionSheetComponentProps, 'options' | 'sheetRef'> & { host: HTMLElement }
>(function HostedActionSheet({ host, options, sheetRef }, ref) {
	const root = useRef<HTMLElement | null>(host);
	/* Ahead of the focus below: an element that is not fixed yet would take the page down to it. */
	useHubLayoutEffect(() => host.classList.add('hub-action-sheet'), [host]);
	const { classes, accent, body } = useSheet(root, options, sheetRef, ref);

	/* One by one, so the class that the closing animation adds is left alone. */
	useHubLayoutEffect(() => {
		host.classList.add(...classes.filter((name): name is string => Boolean(name)));
		host.classList.toggle('hub-action-sheet--dragging', classes.includes('hub-action-sheet--dragging'));
		if (options.variant !== undefined) host.setAttribute('data-variant', options.variant);
		if (accent) host.style.setProperty('--hub-action-sheet-accent', accent);
	});

	return body;
});
