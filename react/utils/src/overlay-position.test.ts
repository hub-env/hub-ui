import { vi } from 'vitest';
import { runAngularSpec } from '../../angular-spec';

vi.mock('../../../projects/utils/src/lib/overlay/overlay-position', () => import('./overlay'));

await runAngularSpec('utils/src/lib/overlay/overlay-position.spec.ts');
