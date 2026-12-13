/**
 * Welcome Bonus Tracker limits (owner decisions 5 and 6, #20). Plain constants with no I/O, so the
 * parser, repository, page and client island all share one source of truth.
 */
export const MAX_TRACKERS_PER_USER = 20;
export const MAX_LABEL_LENGTH = 60;
export const MAX_DEADLINE_YEARS = 2;
