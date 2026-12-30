import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode, type ReactNode } from 'react';
import {
	HubFileInput,
	HubFileUploaderProvider,
	useHubFileDrop,
	type HubFileInputHandle,
	type HubFileUploadContext,
	type HubFileUploader
} from '../index';

const note = new File(['one'], 'note.txt', { type: 'text/plain' });
const plan = new File(['two'], 'plan.txt', { type: 'text/plain' });
const later = () => act(() => new Promise<void>((done) => setTimeout(done)));
const control = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const take = (...files: File[]) => fireEvent.change(control(), { target: { files } });

/** What the form sends. The browser tells about it in an event that jsdom does not have. */
function entriesOf(): Array<[string, FormDataEntryValue]> {
	const form = document.querySelector('form')!;
	const formData = new FormData();
	form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
	return [...formData];
}

describe('HubFileInput', () => {
	it('gives one file, or a list with `multiple`', () => {
		const onValueChange = vi.fn();
		const { unmount } = render(<HubFileInput onValueChange={onValueChange} />);
		take(note);
		expect(onValueChange.mock.calls).toEqual([[note]]);
		unmount();

		render(<HubFileInput multiple onValueChange={onValueChange} />);
		take(note, plan);
		expect(onValueChange).toHaveBeenLastCalledWith([note, plan]);
	});

	it('sends its files with the form, and empties with it', () => {
		render(
			<form>
				<HubFileInput name="files" multiple />
			</form>
		);
		take(note, plan);
		expect(entriesOf().map(([name, file]) => [name, (file as File).name])).toEqual([
			['files', 'note.txt'],
			['files', 'plan.txt']
		]);
		act(() => document.querySelector('form')!.reset());
		expect(entriesOf()).toEqual([]);
	});

	it('shows the files it is given, and only those', () => {
		const ref = createRef<HubFileInputHandle>();
		const tree = (value: File[]) => <HubFileInput ref={ref} multiple value={value} />;
		const { rerender } = render(tree([note]));
		take(plan);
		expect(ref.current!.files.map((item) => item.file.name)).toEqual(['note.txt']);
		rerender(tree([plan]));
		expect(ref.current!.files.map((item) => item.file.name)).toEqual(['plan.txt']);
	});

	describe('with an uploader', () => {
		const withUploader = (upload: HubFileUploader['upload'], field: ReactNode) =>
			render(<HubFileUploaderProvider uploader={{ upload }}>{field}</HubFileUploaderProvider>);

		it('ends with what the promise gives, or with its error', async () => {
			const ref = createRef<HubFileInputHandle>();
			const upload = (file: File) => (file === note ? Promise.resolve({ id: 7 }) : Promise.reject(new Error('no')));
			withUploader(upload, <HubFileInput ref={ref} multiple />);
			take(note, plan);
			expect(ref.current!.uploading).toBe(true);
			await later();
			expect(ref.current!.uploading).toBe(false);
			expect(ref.current!.files.map((item) => item.status)).toEqual(['done', 'error']);
			expect(ref.current!.files[0].response).toEqual({ id: 7 });
		});

		it('aborts what is on its way when the file is removed or the field goes away', async () => {
			const signals: AbortSignal[] = [];
			const ref = createRef<HubFileInputHandle>();
			const upload = (_: File, { signal }: HubFileUploadContext) => {
				signals.push(signal);
				return new Promise(() => undefined);
			};
			const { unmount } = withUploader(upload, <HubFileInput ref={ref} multiple />);
			take(note, plan);
			act(() => ref.current!.remove(ref.current!.files[0].id));
			expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
			unmount();
			expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
		});

		it('sends each file once in strict mode', async () => {
			const upload = vi.fn(() => Promise.resolve());
			withUploader(
				upload,
				<StrictMode>
					<HubFileInput multiple />
				</StrictMode>
			);
			take(note, plan);
			await later();
			expect(upload).toHaveBeenCalledTimes(2);
		});
	});
});

describe('useHubFileDrop', () => {
	it('takes the files of a drop and leaves the page clean', () => {
		const onFilesDropped = vi.fn();
		function Page() {
			const { props } = useHubFileDrop('element', { accept: '.txt', onFilesDropped });
			return <section {...props} />;
		}
		const { container, unmount } = render(
			<StrictMode>
				<Page />
			</StrictMode>
		);
		const zone = container.querySelector('section')!;
		expect(document.querySelectorAll('hub-file-drop-overlay')).toHaveLength(1);
		fireEvent.drop(zone, { dataTransfer: { files: [note], types: ['Files'] } });
		expect(onFilesDropped.mock.calls).toEqual([[[note]]]);
		unmount();
		expect(document.querySelectorAll('hub-file-drop-overlay')).toHaveLength(0);
	});
});
