/**
 * Escapes regex metacharacters in user-supplied text before it's used to
 * build a `new RegExp(...)`. Without this, a search/filter query built
 * straight from req.query is a ReDoS vector (a crafted pattern like
 * `(a+)+$` can hang the single-threaded Node event loop) and lets a
 * user's input carry unintended regex semantics into a database query.
 */
export const escapeRegExp = (input: string): string =>
  input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
