import { isClientError } from '@meekojs/meeko/framework'

/**
 * A "no" that the server gives on purpose, such as an `ApiError` with a 409: it is said to who asked, and it is not a
 * failure to report. `HTTP_ERROR` is the code of a response without one, which did not come from the app.
 */
export const isRefusal = (failure: unknown) => isClientError(failure) && failure.status >= 400 && failure.status < 500 && failure.code !== 'HTTP_ERROR'
