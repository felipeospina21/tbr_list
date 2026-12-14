export function normalizeHardcoverAuthorization(apiKey: string | undefined) {
	const normalizedApiKey = apiKey?.trim();

	if (!normalizedApiKey) {
		return "";
	}

	return normalizedApiKey.toLowerCase().startsWith("bearer ")
		? normalizedApiKey
		: `Bearer ${normalizedApiKey}`;
}
