import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { AvatarConfig } from './avatar-config';
import { AvatarConfigService } from './avatar-config.service';
import { AVATAR_CONFIG } from './avatar-config.token';
import { HubAvatarService } from './avatar.service';
import { SourceFactory } from './sources/source.factory';

/**
 * Registers the avatar configuration for standalone applications.
 *
 * Standalone-friendly replacement for `AvatarModule.forRoot()`. Add it to your
 * `bootstrapApplication` providers (or a route's `providers`) to customise the
 * avatar source priority, colour palette or src-cache behaviour. Calling it is
 * optional — `<hub-avatar>` works out of the box with sensible defaults. In the providers of a
 * route it applies to the avatars under that route. A `HubAvatarService` of your own goes after it.
 *
 * ```ts
 * import { provideAvatar } from 'ng-hub-ui-avatar';
 *
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     provideAvatar({ sourcePriorityOrder: [AvatarSource.GRAVATAR, AvatarSource.INITIALS] })
 *   ]
 * });
 * ```
 *
 * @param config Optional avatar configuration.
 * @returns Environment providers to add to the application config.
 */
export function provideAvatar(config?: AvatarConfig): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: AVATAR_CONFIG,
			useValue: config ?? {}
		},
		// Those of the root have already read the configuration there, or that there is none.
		AvatarConfigService,
		HubAvatarService,
		SourceFactory
	]);
}
