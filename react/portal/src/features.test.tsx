import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HubOutletProvider } from 'react-hub-ui-utils';
import { useHubPortal, type HubPortal, type HubPortalRef } from './index';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

let portal: HubPortal;
let root: Root;
let host: HTMLElement;

function Opener() {
	portal = useHubPortal();
	return <div id="in-app" />;
}
const run = (work: () => unknown) =>
	act(async () => {
		work();
		await new Promise((done) => setTimeout(done, 10));
	});
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;

beforeEach(async () => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
	await run(() =>
		root.render(
			<HubOutletProvider>
				<Opener />
			</HubOutletProvider>
		)
	);
});
afterEach(async () => {
	await run(() => portal.dismissAll());
	await run(() => root.unmount());
	host.remove();
});

describe('features of the portal', () => {
	it('goes to the body, to the element of a selector or to the element given', async () => {
		await run(() => portal.open('body', { animation: false }));
		await run(() => portal.open('selector', { animation: false, container: '#in-app' }));
		const element = host.appendChild(document.createElement('section'));
		await run(() => portal.open('element', { animation: false, container: element }));
		const parents = [...document.querySelectorAll('.portal')].map((window) => [
			window.textContent,
			window.parentElement!.id || window.parentElement!.localName
		]);
		expect(parents.sort()).toEqual([
			['body', 'body'],
			['element', 'section'],
			['selector', 'in-app']
		]);
		expect(() => portal.open('lost', { container: '#nowhere' })).toThrow('was not found');
	});

	it('stops the page from scrolling until the last portal is gone', async () => {
		let first!: HubPortalRef;
		let second!: HubPortalRef;
		await run(() => (first = portal.open('one', { animation: false })));
		await run(() => (second = portal.open('two', { animation: false })));
		expect(document.body.style.overflow).toBe('hidden');
		await run(() => first.close());
		expect(document.body.style.overflow).toBe('hidden');
		await run(() => second.close());
		expect(document.body.style.overflow).toBe('');
	});

	/* Building the sheet starts another process, which takes long on a busy machine. */
	let sheet: string;
	beforeAll(() => {
		const folder = mkdtempSync(path.join(tmpdir(), 'hub-portal-'));
		execFileSync('node', ['react/styles.mjs', 'portal'], { stdio: 'ignore', env: { ...process.env, OUT: folder } });
		sheet = readFileSync(path.join(folder, 'react/portal/styles.css'), 'utf8');
		rmSync(folder, { recursive: true, force: true });
	}, 60_000);

	it('lets the body of a scrollable portal scroll', async () => {
		await run(() => portal.open(<div className="portal-body">Long</div>, { animation: false, scrollable: true }));
		expect(find('.portal-dialog').classList).toContain('portal-dialog-scrollable');
		expect(sheet).toMatch(/\.portal-dialog-scrollable \.portal-body \{[^}]*overflow-y: auto/);
	});

	it('focuses the element marked for it, else the first one that can, and returns the focus', async () => {
		const opener = host.appendChild(document.createElement('button'));
		opener.focus();
		let ref!: HubPortalRef;
		const marked = { hubautofocus: '' };
		await run(
			() =>
				(ref = portal.open(
					<>
						<input name="first" />
						<input name="marked" {...marked} />
					</>,
					{ animation: false }
				))
		);
		expect(document.activeElement!.getAttribute('name')).toBe('marked');
		await run(() => ref.close());
		expect(document.activeElement).toBe(opener);
		await run(() => portal.open(<input name="only" />, { animation: false }));
		expect(document.activeElement!.getAttribute('name')).toBe('only');
	});

	it('closes with a result and dismisses with a reason, telling every subscriber in order', async () => {
		const said: unknown[] = [];
		const open = () => {
			const ref = portal.open('content', { animation: false });
			ref.shown.subscribe(() => said.push('shown'));
			ref.closed.subscribe((result) => said.push(['closed', result]));
			ref.dismissed.subscribe((reason) => said.push(['dismissed', reason]));
			ref.hidden.subscribe(() => said.push('hidden'));
			ref.result.then(
				(result) => said.push(['resolved', result]),
				(reason) => said.push(['rejected', reason])
			);
			return ref;
		};
		let ref!: HubPortalRef;
		await run(() => (ref = open()));
		await run(() => ref.close('saved'));
		expect(said).toEqual(['shown', ['closed', 'saved'], 'hidden', ['resolved', 'saved']]);
		said.length = 0;
		await run(() => (ref = open()));
		await run(() => ref.dismiss('no'));
		expect(said).toEqual(['shown', ['dismissed', 'no'], 'hidden', ['rejected', 'no']]);
	});

	it('dismisses and closes from the elements of its own selectors', async () => {
		const content = (
			<>
				<button type="button" className="no">
					No
				</button>
				<button type="button" className="yes">
					Yes
				</button>
			</>
		);
		const said: string[] = [];
		const open = () =>
			portal.open(content, { animation: false, dismissSelector: '.no', closeSelector: '.yes' }).result.then(
				() => said.push('closed'),
				() => said.push('dismissed')
			);
		await run(open);
		await run(() => find('.no').click());
		await run(open);
		await run(() => find('.yes').click());
		expect(said).toEqual(['dismissed', 'closed']);
		expect(portal.hasOpenPortals()).toBe(false);
	});

	it('asks beforeDismiss, which may answer later', async () => {
		let answer!: (allow: boolean) => void;
		let ref!: HubPortalRef;
		await run(
			() =>
				(ref = portal.open('guarded', {
					animation: false,
					beforeDismiss: () => new Promise<boolean>((done) => (answer = done))
				}))
		);
		await run(() => ref.dismiss());
		await run(() => answer(false));
		expect(portal.hasOpenPortals()).toBe(true);
		await run(() => ref.dismiss());
		await run(() => answer(true));
		expect(portal.hasOpenPortals()).toBe(false);
	});
});
