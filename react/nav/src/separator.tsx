import { forwardRef, type HTMLAttributes } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';

/** Props of {@link HubNavSeparator}: those of its element. */
export type HubNavSeparatorProps = HTMLAttributes<HTMLElement>;

/** A rule between groups of entries. A horizontal bar hides it. */
export const HubNavSeparator = forwardRef<HTMLElement, HubNavSeparatorProps>(function HubNavSeparator(
	{ className, ...rest },
	ref
) {
	return (
		<HubHost
			role="separator"
			{...rest}
			as="hub-nav-separator"
			ref={ref}
			className={hubClassNames('hub-nav-separator', className)}
		/>
	);
});
