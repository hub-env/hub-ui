import { forwardRef, type ForwardedRef } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import { useHubNavState } from './state';

/** The hamburger button that shows and hides the mobile menu. */
export const HubNavToggler = forwardRef(function HubNavToggler(
	{
		isOpen = false,
		onToggle
	}: {
		/** Whether the mobile menu is open. */
		isOpen?: boolean;
		/** Called when the button is pressed. */
		onToggle?: () => void;
	},
	ref: ForwardedRef<HTMLElement>
) {
	const { labels } = useHubNavState();

	return (
		<HubHost ref={ref} as="hub-nav-toggler" className="hub-nav-toggler">
			<button
				type="button"
				className={hubClassNames('hub-nav-toggler__button', isOpen && 'hub-nav-toggler__button--open')}
				aria-expanded={isOpen}
				aria-label={labels.toggleNavigation}
				onClick={onToggle}
			>
				<span className="hub-nav-toggler__icon">
					<span className="hub-nav-toggler__bar" />
					<span className="hub-nav-toggler__bar" />
					<span className="hub-nav-toggler__bar" />
				</span>
			</button>
		</HubHost>
	);
});
