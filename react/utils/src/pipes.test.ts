import { vi } from 'vitest';
import { runAngularSpec } from '../../angular-spec';

/** Dresses a function as the class of an Angular pipe, which is what its tests call. */
const pipe = async (name: 'hubIsObject' | 'hubIsString' | 'hubIsObservable' | 'ucfirst') => {
	const transform = (await import('./pipes'))[name];
	return class {
		transform = transform;
	};
};

vi.mock('../../../projects/utils/src/lib/pipes/is-object.pipe', async () => ({ IsObjectPipe: await pipe('hubIsObject') }));
vi.mock('../../../projects/utils/src/lib/pipes/is-string.pipe', async () => ({ IsStringPipe: await pipe('hubIsString') }));
vi.mock('../../../projects/utils/src/lib/pipes/is-observable.pipe', async () => ({
	IsObservablePipe: await pipe('hubIsObservable')
}));
vi.mock('../../../projects/utils/src/lib/pipes/ucfirst.pipe', async () => ({ UcfirstPipe: await pipe('ucfirst') }));

await runAngularSpec('utils/src/lib/pipes/is-object.pipe.spec.ts');
await runAngularSpec('utils/src/lib/pipes/is-string.pipe.spec.ts');
await runAngularSpec('utils/src/lib/pipes/is-observable.pipe.spec.ts');
await runAngularSpec('utils/src/lib/pipes/ucfirst.pipe.spec.ts');
