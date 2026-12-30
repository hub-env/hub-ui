import { AvatarSource } from './avatar-source.enum';
import { Custom } from './custom';
import { CustomNoCache } from './custom-no-cache';
import { Facebook } from './facebook';
import { Github } from './github';
import { Gravatar } from './gravatar';
import { Initials } from './initials';
import { SourceCreator } from './source.creator';
import { Value } from './value';

/** The class that builds each kind of source. */
export function sourceCreators(disableSrcCache: boolean): { [key: string]: SourceCreator } {
	return {
		[AvatarSource.FACEBOOK]: Facebook,
		[AvatarSource.GRAVATAR]: Gravatar,
		[AvatarSource.CUSTOM]: disableSrcCache ? CustomNoCache : Custom,
		[AvatarSource.INITIALS]: Initials,
		[AvatarSource.VALUE]: Value,
		[AvatarSource.GITHUB]: Github
	};
}
