import { createContext, useContext, type AnchorHTMLAttributes, type Context, type ElementType, type ReactNode } from 'react';

/** What an in-app link receives. It has to pass the rest of the props, and the `ref`, to its `<a>`. */
export interface HubLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
	/** In-app destination. */
	href: string;
}

/*
 * More than one package carries this file, because some of them depend on no other. The context is
 * kept on the page and not in the module, so a single provider reaches the links of them all.
 */
const shared = globalThis as { [key: symbol]: Context<ElementType<HubLinkProps>> | undefined };
const LinkContext = (shared[Symbol.for('hub-ui.link')] ??= createContext<ElementType<HubLinkProps>>('a'));

export interface HubLinkProviderProps {
	/**
	 * Link of your router. With React Router:
	 * `forwardRef(({ href, ...props }, ref) => <Link {...props} ref={ref} to={href} />)`.
	 */
	component: ElementType<HubLinkProps>;
	/** Everything whose links go through it. */
	children?: ReactNode;
}

/** Makes the in-app links of the components inside it navigate with your router. */
export function HubLinkProvider({ component, children }: HubLinkProviderProps) {
	return <LinkContext.Provider value={component}>{children}</LinkContext.Provider>;
}

/** The link of the closest {@link HubLinkProvider}, or a plain `<a>`. */
export function useHubLink(): ElementType<HubLinkProps> {
	return useContext(LinkContext);
}
