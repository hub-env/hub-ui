import { act, createContext, forwardRef, StrictMode, useContext, useImperativeHandle, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HubOutletProvider } from 'react-hub-ui-utils';
import { PortalDismissReasons, useHubActivePortal, useHubPortal, type HubPortal, type HubPortalRef } from './index';

const Theme = createContext('none');
let portal: HubPortal;
let change: (step: number) => void;
let root: Root;
let host: HTMLElement;

function Opener() {
	portal = useHubPortal();
	return (
		<button type="button" className="opener">
			Open
		</button>
	);
}

/** Content whose header, body and footer all change after the window has shared them out. */
function Steps() {
	const [step, setStep] = useState(1);
	change = setStep;
	const theme = useContext(Theme);
	return (
		<>
			<div className="head">Step {step}</div>
			{step > 1 && <p className="extra">{theme}</p>}
			<p className="always">{useHubActivePortal() ? 'inside' : 'outside'}</p>
			{step < 3 && (
				<div className="foot">
					{step === 2 && <b>new</b>}
					<button type="button" data-close="portal">
						Done
					</button>
				</div>
			)}
		</>
	);
}

const text = (selector: string) => document.querySelector(selector)?.textContent;
const run = (work: () => unknown) =>
	act(async () => {
		work();
		await new Promise((done) => setTimeout(done));
	});

beforeEach(async () => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
	await run(() =>
		root.render(
			<StrictMode>
				<Theme.Provider value="dark">
					<HubOutletProvider>
						<Opener />
					</HubOutletProvider>
				</Theme.Provider>
			</StrictMode>
		)
	);
});

afterEach(async () => {
	await run(() => portal.dismissAll());
	await run(() => root.unmount());
	host.remove();
});

describe('react portal', () => {
	it('gives a new list of open portals every time', async () => {
		const lists: HubPortalRef[][] = [];
		const subscription = portal.activeInstances.subscribe((open) => lists.push(open));
		await run(() => portal.open('One', { animation: false }));
		await run(() => portal.dismissAll());
		subscription.unsubscribe();
		expect(lists.map((open) => open.length)).toEqual([1, 0]);
		expect(lists[0]).not.toBe(lists[1]);
	});

	it('keeps the slots right while the content changes', async () => {
		const opener = host.querySelector<HTMLElement>('.opener')!;
		opener.focus();
		let closed = false;
		await run(() => {
			const ref = portal.open(Steps, { animation: false, headerSelector: '.head', footerSelector: '.foot' });
			ref.closed.subscribe(() => (closed = true));
		});
		expect(text('.portal-header')).toBe('Step 1');
		expect(text('.portal-footer')).toBe('Done');
		expect(host.getAttribute('aria-hidden')).toBe('true');

		await run(() => change(2));
		expect(text('.portal-header')).toBe('Step 2');
		expect(text('.portal-body')).toBe('darkinside');
		expect(text('.portal-footer')).toBe('newDone');

		await run(() => document.querySelector<HTMLElement>('[data-close="portal"]')!.click());
		await run(() => undefined);
		expect(closed).toBe(true);
		expect(document.querySelector('.portal')).toBeNull();
		expect(document.body.classList.contains('hub-portal-open')).toBe(false);
		expect(host.hasAttribute('aria-hidden')).toBe(false);
		expect(document.activeElement).toBe(opener);
	});

	it('follows a footer that leaves and comes back', async () => {
		await run(() => portal.open(Steps, { animation: false, headerSelector: '.head', footerSelector: '.foot' }));
		await run(() => change(2));
		await run(() => change(3));
		expect(text('.portal-footer')).toBe('');
		await run(() => change(1));
		expect(text('.portal-body')).toBe('inside');
		expect(text('.portal-footer')).toBe('Done');
	});

	it('gives the reference of a component and keeps it through updates', async () => {
		const Field = forwardRef<{ name: string }>(function Field(_, ref) {
			useImperativeHandle(ref, () => ({ name: 'field' }), []);
			return <input />;
		});
		let ref!: HubPortalRef<{ name: string }>;
		let shown = 0;
		await run(() => {
			ref = portal.open(Field, { animation: false });
			ref.shown.subscribe(() => shown++);
		});
		const window = document.querySelector('.portal')!;
		expect(shown).toBe(1);
		expect(ref.componentInstance).toEqual({ name: 'field' });
		expect(document.activeElement).toBe(window.querySelector('input'));

		await run(() => ref.update({ windowClass: 'wide' }));
		expect([...window.classList].sort()).toEqual(['d-block', 'portal', 'show', 'wide']);
		await run(() => ref.update({ windowClass: 'narrow' }));
		expect(window.classList.contains('wide')).toBe(false);
		expect(window.classList.contains('show')).toBe(true);
	});

	it('toggles one portal for another and asks before dismissing', async () => {
		let allow = false;
		let reason: unknown;
		await run(() => {
			portal.open(({ close }) => <button onClick={() => close()}>one</button>, { animation: false });
		});
		await run(() => {
			const ref = portal.toggle('two', { animation: false, beforeDismiss: () => allow });
			ref.result.catch((why) => (reason = why));
		});
		expect([...document.querySelectorAll('.portal-content')].map((one) => one.textContent)).toEqual(['two']);

		const escape = () =>
			document
				.querySelector('.portal-content')!
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		await run(escape);
		expect(portal.hasOpenPortals()).toBe(true);
		allow = true;
		await run(escape);
		expect(reason).toBe(PortalDismissReasons.ESC);
		expect(portal.hasOpenPortals()).toBe(false);
	});

	it('adds nothing when a portal is closed before its turn', async () => {
		await run(() => portal.open('one', { animation: false }));
		await run(() => portal.toggle('two', { animation: false }).close());
		expect(document.querySelector('.portal')).toBeNull();
		expect(portal.hasOpenPortals()).toBe(false);
	});

	it('takes its windows away when the outlet unmounts', async () => {
		let dismissed = false;
		await run(() => portal.open('orphan', { animation: false }).result.catch(() => (dismissed = true)));
		await run(() => root.render(null));
		await run(() => undefined);
		expect(document.querySelector('.portal')).toBeNull();
		expect(document.body.classList.contains('hub-portal-open')).toBe(false);
		expect(dismissed).toBe(true);
	});
});
