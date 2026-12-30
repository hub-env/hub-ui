import { act, render } from '@testing-library/react';
import { HubForm, HubFormsProvider, HubTextarea, type HubFeedbackAnimation } from '../index';

const errors = { required: true };

/** The classes that the message of a field and the one of a form have on their way in and on their way out. */
async function motion(feedbackAnimation?: HubFeedbackAnimation) {
	let finish = () => undefined as void;
	/* The browser of the tests animates nothing, so it is told that something moves until `finish()`. */
	const finished = new Promise<void>((done) => (finish = done));
	Element.prototype.getAnimations = () => [{ finished }] as unknown as Animation[];
	const tree = (wrong: boolean) => (
		<HubFormsProvider {...(feedbackAnimation === undefined ? {} : { feedbackAnimation })}>
			<HubForm group={{ errors: wrong ? { equal: true } : null, touched: true }}>
				<HubTextarea errors={wrong ? errors : null} touched />
			</HubForm>
		</HubFormsProvider>
	);
	const { container, rerender } = render(tree(false));
	const classesOf = (selector: string) =>
		[...(container.querySelector(selector)?.classList ?? [])].filter((name) => name !== 'hub-field__feedback').join(' ');
	const both = () => ({ field: classesOf('.hub-textarea > [role]'), form: classesOf('form > [role]') });
	rerender(tree(true));
	const enter = both();
	rerender(tree(false));
	const leave = both();
	const text = container.querySelector('form > [role]')!.textContent;
	await act(async () => finish());
	return { enter, leave, text, left: container.querySelectorAll('[role="alert"]').length };
}

describe('feedback motion', () => {
	afterEach(() => void delete (Element.prototype as Partial<Element>).getAnimations);

	describe('fields and containers', () => {
		it('animates fields and containers with collapse when nothing is configured', async () => {
			const { enter, leave, text, left } = await motion();

			expect(enter.field).toBe('hub-field__feedback--collapse-enter');
			expect(leave.form).toBe('hub-field__feedback--collapse-leave');
			/* It keeps its text while it leaves, and then it goes. */
			expect(text).toBe('The values do not match.');
			expect(left).toBe(0);
		});

		it('takes the preset from the config', async () => {
			const { enter, leave } = await motion('slide');
			const slide = (step: string) => `hub-field__feedback--slide-${step}`;

			expect(enter).toEqual({ field: slide('enter'), form: slide('enter') });
			expect(leave).toEqual({ field: slide('leave'), form: slide('leave') });
		});

		it('takes custom classes from the config', async () => {
			const { enter, leave } = await motion({ enter: 'app-error-in', leave: 'app-error-out' });

			expect(enter.field).toBe('app-error-in');
			expect(leave.field).toBe('app-error-out');
		});
	});
});
