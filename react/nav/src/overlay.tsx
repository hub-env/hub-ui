import { createElement, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useHubLayoutEffect, useHubOverlay, type OverlayRef } from 'react-hub-ui-utils';
import {
	NAV_OVERLAY_POSITIONS,
	type HubNavOverlayPlacement
} from '../../../projects/nav/src/components/nav-item-list/nav-list-logic';

/**
 * Paints a dropdown in the body, hanging from its entry, so no container clips it. It stays in the
 * tree of React, so it keeps the contexts of the nav.
 */
export function NavOverlayDropdown({
	origin,
	placement,
	panelClass,
	ownerId,
	children
}: {
	/** Element the dropdown hangs from. */
	origin: HTMLElement;
	/** Side of the origin to try first. */
	placement: HubNavOverlayPlacement;
	/** Classes of the container, separated by spaces. */
	panelClass: string;
	/** Id of the entry that owns the dropdown. */
	ownerId: string;
	/** The submenu. */
	children?: ReactNode;
}) {
	const overlay = useHubOverlay();
	const [open, setOpen] = useState<{ ref: OverlayRef; container: HTMLElement } | null>(null);

	useHubLayoutEffect(() => {
		const ref = overlay.create({
			hasBackdrop: false,
			panelClass: panelClass.split(' ').filter(Boolean),
			positionStrategy: overlay
				.position()
				.flexibleConnectedTo(origin)
				.withPositions([...NAV_OVERLAY_POSITIONS[placement]])
		});
		setOpen({ ref, container: ref.attach() });
		return () => ref.dispose();
	}, [overlay, origin, placement, panelClass]);

	/* The content has a size only once it is painted. */
	useHubLayoutEffect(() => open?.ref.updatePosition());

	return (
		open &&
		createPortal(
			createElement(
				'div',
				{
					className: 'hub-nav-dropdown',
					role: 'menu',
					'aria-orientation': 'vertical',
					'data-hub-nav-overlay-parent-id': ownerId
				},
				children
			),
			open.container
		)
	);
}
