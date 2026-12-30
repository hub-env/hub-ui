import { createElement, Fragment, type ReactNode } from 'react';

const TAGS = new Set(
	(
		'a abbr b bdi bdo blockquote br code dd del dfn div dl dt em h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q ' +
		's samp small span strong sub sup time u ul var'
	).split(' ')
);
const ATTRIBUTES = new Set('alt class dir height href id lang rel role src target title width'.split(' '));
/** What these hold is code, not text to keep. */
const DROPPED = new Set(['script', 'style', 'template', 'iframe', 'object', 'noscript']);
/** Anything but `javascript:`, and no scheme hidden behind an entity. */
const SAFE_URL = /^(?!javascript:)(?:[a-z0-9+.-]+:|[^&:/?#]*(?:[/?#]|$))/i;

function attributesOf(element: Element): Record<string, string> {
	const props: Record<string, string> = {};
	for (const { name, value } of Array.from(element.attributes)) {
		if (!ATTRIBUTES.has(name) && !name.startsWith('aria-')) continue;
		if ((name === 'href' || name === 'src') && !SAFE_URL.test(value)) continue;
		props[name === 'class' ? 'className' : name] = value;
	}
	return props;
}

function paint(nodes: NodeListOf<ChildNode>): ReactNode[] {
	return Array.from(nodes).map((node, index) => {
		if (node.nodeType === 3) return node.textContent;
		if (node.nodeType !== 1) return null;
		const element = node as Element;
		if (DROPPED.has(element.localName)) return null;
		const children = paint(element.childNodes);
		if (!TAGS.has(element.localName)) return <Fragment key={index}>{children}</Fragment>;
		return createElement(element.localName, { key: index, ...attributesOf(element) }, ...children);
	});
}

/**
 * Paints a message that may carry HTML. Each element is made by React from a short list, so a
 * message that repeats what somebody typed cannot bring a script or a handler with it.
 *
 * @param html Text of the message.
 */
export function messageNodes(html: string): ReactNode {
	if (!/[<&]/.test(html)) return html;
	/* There is no parser on the server, where the text goes without its markup. */
	if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, '');
	return createElement(Fragment, null, ...paint(new DOMParser().parseFromString(html, 'text/html').body.childNodes));
}
