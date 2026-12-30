export type * from '../../../projects/avatar/src/lib/avatar-config';
export * from '../../../projects/avatar/src/lib/avatar-defaults';
export * from '../../../projects/avatar/src/lib/avatar-size';
export type { HubAvatarBadgeColor } from '../../../projects/avatar/src/lib/avatar-view';
export * from '../../../projects/avatar/src/lib/sources/avatar-source.enum';
export type * from '../../../projects/avatar/src/lib/sources/source';
export * from './avatar';
export {
	createHubAvatar,
	HubAvatarProvider,
	useHubAvatar,
	type HubAvatarProviderProps,
	type HubAvatarRequest,
	type HubAvatarService,
	type HubAvatarServiceOverride
} from './service';
