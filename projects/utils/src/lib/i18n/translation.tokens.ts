import { InjectionToken } from '@angular/core';
import type { HubTranslationConfig } from './translation-core';

export type { HubTranslationConfig } from './translation-core';

export const HUB_TRANSLATION_CONFIG = new InjectionToken<HubTranslationConfig>('HUB_TRANSLATION_CONFIG');

/** Optional library namespace resolved before legacy unscoped translation keys. */
export const HUB_TRANSLATION_PREFIX = new InjectionToken<string>('HUB_TRANSLATION_PREFIX');
