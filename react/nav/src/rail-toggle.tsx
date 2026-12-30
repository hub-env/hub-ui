import { forwardRef, type ForwardedRef } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import { useHubNavState } from './state';

/** The button of a vertical nav that turns the icon rail on and off. */
export const HubNavRailToggle = forwardRef(function HubNavRailToggle(
	{
		onToggle
	}: {
		/** Called when the button is pressed. */
		onToggle?: () => void;
	},
	ref: ForwardedRef<HTMLElement>
) {
	const { railActive, labels } = useHubNavState();

	return (
		<HubHost ref={ref} as="hub-nav-rail-toggle" className="hub-nav-rail-toggle">
			<button
				type="button"
				className={hubClassNames('hub-nav-rail-toggle__button', railActive && 'hub-nav-rail-toggle__button--rail')}
				aria-expanded={!railActive}
				aria-label={railActive ? labels.expandNavigation : labels.collapseNavigation}
				onClick={onToggle}
			>
				<span className="hub-nav-rail-toggle__icon" aria-hidden="true" />
			</button>
		</HubHost>
	);
});
