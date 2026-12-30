import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HubBadge } from './badge';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

describe('HubBadge', () => {
	it('renders the same root as Angular, with textual ARIA', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const onSelected = vi.fn();
		await act(async () =>
			createRoot(host).render(
				<HubBadge interactive active color="brand" onSelected={onSelected}>
					Hi
				</HubBadge>
			)
		);
		const badge = host.firstElementChild!;
		expect(badge.localName).toBe('hub-badge');
		expect(badge.className).toBe(
			'hub-badge hub-badge--solid hub-badge--md hub-badge--pill hub-badge--interactive hub-badge--active'
		);
		expect((badge as HTMLElement).style.getPropertyValue('--hub-badge-accent')).toBe('var(--hub-sys-color-brand, brand)');
		const action = badge.querySelector('[role=button]')!;
		expect(action.getAttribute('aria-pressed')).toBe('true');
		await act(async () => action.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
		expect(onSelected).toHaveBeenCalledOnce();
	});
	it('renders on the server', () => {
		expect(renderToString(<HubBadge removable>Tag</HubBadge>)).toContain('<hub-badge');
	});
});
