/** The server refused something and says why, in words for the user. */
export class ServerProblem extends Error {}

/** What to show after a failed call: the reason of the server, or else our own words. */
export const problemText = (error: unknown, otherwise: string): string => error instanceof ServerProblem ? error.message : otherwise;
