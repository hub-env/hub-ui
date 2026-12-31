import { forwardRef, useContext, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useHubHandle, useHubId, useHubLayoutEffect } from 'react-hub-ui-utils';
import { StepSlotContext, useStepper } from './context';

export interface HubStepProps {
	/** Title shown in the rail. Without one the rail says "Step N". */
	title?: string;
	/** Stops the step from being activated. @default false */
	disabled?: boolean;
	/**
	 * Your verdict on the data of the step: `true` when it passes, `false` when it does not, `null`
	 * when nothing has been said. @default null
	 */
	valid?: boolean | null;
	/** Content of the step. It stays mounted, and keeps its state, while another step is active. */
	children?: ReactNode;
}

/** What the `ref` of a step gives. */
export interface HubStepHandle {
	/** Box of the content. It is out of the page while the step is not the active one. */
	element: HTMLElement;
	/** Whether the step can be navigated to. */
	isAccessible(): boolean;
}

const CONTENT = 'hub-step__content step__content';

const never = () => () => undefined;

/** `false` on the server and while React hydrates its HTML. */
const useIsClient = () =>
	useSyncExternalStore(
		never,
		() => true,
		() => false
	);

/** One step of a `HubStepper`: its title, its state and its content. */
export const HubStep = forwardRef<HubStepHandle, HubStepProps>(function HubStep(
	{ title, disabled = false, valid = null, children },
	ref
) {
	const stepper = useStepper('HubStep');
	const slot = useContext(StepSlotContext);
	const id = useHubId('hub-step');
	const client = useIsClient();
	const position = stepper.ids.indexOf(id);
	/* Before it has registered, and on the server, a step is where it was written. */
	const index = position < 0 ? slot : position;
	const active = index === stepper.current;

	/* The content is painted out of the page and moved in, so it survives while another step shows. */
	const [box] = useState(() => (typeof document === 'undefined' ? null : document.createElement('div')));
	const inline = useRef<HTMLDivElement>(null);

	const { register, unregister, panel } = stepper;
	useHubLayoutEffect(() => register(id, { slot, title, disabled, valid }), [register, id, slot, title, disabled, valid]);
	useHubLayoutEffect(() => () => unregister(id), [unregister, id]);

	useHubLayoutEffect(() => {
		if (!box) return;
		box.className = CONTENT;
		box.setAttribute('data-step-index', String(index));
		if (title === undefined) box.removeAttribute('aria-label');
		else box.setAttribute('aria-label', title);
	}, [box, index, title]);

	/* One content takes the place of the other. With the panel empty in between, the page could scroll by itself. */
	/* Checked on every paint: a step that mounts before it has its place may have taken the panel. */
	useHubLayoutEffect(() => {
		if (!client || !box || !active || !panel || box.parentNode === panel) return;
		const previous = [...panel.children].find((child) => child.classList.contains('hub-step__content'));
		if (previous) previous.replaceWith(box);
		else panel.appendChild(box);
	});
	useHubLayoutEffect(() => () => box?.remove(), [box]);

	useHubHandle(ref, {
		get element() {
			return (client ? box : inline.current)!;
		},
		isAccessible: () => !disabled
	});

	if (client && box) return createPortal(children, box);
	return active ? (
		<div ref={inline} className={CONTENT} data-step-index={index} aria-label={title}>
			{children}
		</div>
	) : null;
});
