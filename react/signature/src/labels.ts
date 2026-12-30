import { useContext, useState } from 'react';
import { useHubLayoutEffect, useHubTranslation } from 'react-hub-ui-utils';
import {
	isSignatureLabelSource,
	mergeSignatureLabels,
	SIGNATURE_LABEL_KEYS,
	staticSignatureLabel,
	type HubSignatureLabels,
	type HubSignatureLabelSource,
	type HubSignatureResolvedLabels
} from '../../../projects/signature/src/lib/utils/signature-labels';
import { HUB_SIGNATURE_CONFIG } from './config';

type Key = keyof HubSignatureResolvedLabels;

/** The last text each stream has said, with the stream that said it. */
type Said = Partial<Record<Key, { source: HubSignatureLabelSource; text: string }>>;

/** The texts of one field, following the dictionary of the application and the streams it is given. */
export function useSignatureLabels(own: Partial<HubSignatureLabels>, ariaLabel: string): HubSignatureResolvedLabels {
	const config = useContext(HUB_SIGNATURE_CONFIG);
	const { getTranslation } = useHubTranslation();
	const labels = mergeSignatureLabels(config.labels, own, ariaLabel);
	const sources = SIGNATURE_LABEL_KEYS.map((key) => {
		const label = labels[key];
		return isSignatureLabelSource(label) ? label : undefined;
	});
	const [said, setSaid] = useState<Said>({});

	/* One dependency per slot: `labels` is often written in place, and its streams are what matters. */
	useHubLayoutEffect(() => {
		const subscriptions = sources.flatMap((source, index) => {
			const key = SIGNATURE_LABEL_KEYS[index];
			if (!source) return [];
			return source.subscribe((text) =>
				setSaid((before) =>
					before[key]?.source === source && before[key].text === text
						? before
						: { ...before, [key]: { source, text } }
				)
			);
		});
		return () => subscriptions.forEach((subscription) => subscription.unsubscribe());
	}, sources);

	const resolved = {} as HubSignatureResolvedLabels;
	SIGNATURE_LABEL_KEYS.forEach((key, index) => {
		const heard = said[key];
		resolved[key] =
			heard && heard.source === sources[index] ? heard.text : staticSignatureLabel(labels, key, getTranslation);
	});
	return resolved;
}
