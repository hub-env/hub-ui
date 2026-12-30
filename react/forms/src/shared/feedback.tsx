import { useContext, useRef, useState, type ReactNode } from 'react';
import { useHubLayoutEffect } from 'react-hub-ui-utils';
import { feedbackAnimationClasses } from '../../../../projects/forms/src/lib/shared/hub-error-display';
import { HUB_FORMS_CONFIG } from './config';
import type { HubFieldErrors } from './group-context';
import { messageNodes } from './message';

/** What `renderErrors` gets to paint an error. */
export interface HubErrorContext {
	/** What the error says of itself, such as `{ requiredLength: 8 }`. */
	$implicit: any;
	/** The same, by its name. */
	value: any;
}

/** How to paint some errors, by key. The rest keep their message. */
export type HubErrorRenderers = Record<string, ((context: HubErrorContext) => ReactNode) | undefined>;

/** Adds classes that animate an element and calls back when it has finished, or at once when nothing moves. */
function animate(element: HTMLElement, classes: string, done: () => void): () => void {
	const names = classes.split(/\s+/).filter(Boolean);
	let waiting = true;
	const finish = () => {
		if (!waiting) return;
		waiting = false;
		element.classList.remove(...names);
		done();
	};
	element.classList.add(...names);
	const running = names.length ? (element.getAnimations?.() ?? []) : [];
	if (!running.length) finish();
	else void Promise.allSettled(running.map((animation) => animation.finished)).then(finish);
	return () => {
		waiting = false;
		element.classList.remove(...names);
	};
}

interface FeedbackProps {
	shown: boolean;
	role: 'alert' | 'status';
	className: string;
	children: ReactNode;
}

/**
 * A message that is animated in and out with the classes of the configuration. While it leaves it
 * keeps what it said, because the error it tells of is already gone.
 */
export function Feedback({ shown, role, className, children }: FeedbackProps) {
	const { feedbackAnimation } = useContext(HUB_FORMS_CONFIG);
	const { enter, leave } = feedbackAnimationClasses(feedbackAnimation);
	const [present, setPresent] = useState(shown);
	const element = useRef<HTMLDivElement | null>(null);
	const said = useRef(children);
	if (shown && !present) setPresent(true);
	useHubLayoutEffect(() => {
		if (shown) said.current = children;
	});
	useHubLayoutEffect(() => {
		if (!element.current) return;
		if (shown) return animate(element.current, enter, () => undefined);
		return animate(element.current, leave, () => setPresent(false));
	}, [shown, enter, leave]);

	if (!shown && !present) return null;
	return (
		<div ref={element} className={className} role={role}>
			{shown ? children : said.current}
		</div>
	);
}

interface ErrorListProps {
	errors: HubFieldErrors | null;
	renderErrors?: HubErrorRenderers;
	messageOf: (key: string, value: any) => string;
	/** Shows the messages as they are, with their markup written out. */
	plain?: boolean;
}

/** The messages of some errors, always in the same order. */
export function ErrorList({ errors, renderErrors, messageOf, plain }: ErrorListProps) {
	return (
		<ul>
			{Object.keys(errors ?? {})
				.sort()
				.map((key) => {
					const value = errors![key];
					const render = plain ? undefined : renderErrors?.[key];
					const message = () => (plain ? messageOf(key, value) : messageNodes(messageOf(key, value)));
					return (
						<li key={key}>
							{render ? (
								render({ $implicit: value, value })
							) : (
								<span className="hub-field__feedback-text">{message()}</span>
							)}
						</li>
					);
				})}
		</ul>
	);
}

/** The errors of a field or of a group, under it. */
export function ErrorFeedback({ shown, ...list }: ErrorListProps & { shown: boolean }) {
	return (
		<Feedback shown={shown} role="alert" className="hub-field__feedback">
			<ErrorList {...list} />
		</Feedback>
	);
}
