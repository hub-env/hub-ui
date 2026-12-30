export type {
	HubSignatureDrawEvent,
	HubSignaturePoint,
	HubSignatureStroke
} from '../../../projects/signature/src/lib/models/signature.types';
export {
	defaultHubSignatureConfig,
	defaultHubSignatureLabels
} from '../../../projects/signature/src/lib/utils/signature-labels';
export type {
	HubSignatureConfig,
	HubSignatureConfigOverride,
	HubSignatureLabel,
	HubSignatureLabels,
	HubSignatureLabelSource,
	HubSignatureResolvedLabels
} from '../../../projects/signature/src/lib/utils/signature-labels';
export * from './config';
export * from './signature';
