// Identifies a version of the published content, so an older draft cannot silently replace a newer one.
export const fingerprint = raw => JSON.stringify(raw ?? {});

export const STALE_MESSAGE = 'The website has newer content than this draft. Reload the admin, then choose which version to keep.';
