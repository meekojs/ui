/** What a rounded size can hide at the end. */
export const ROUNDING = 1

/** Whether there is still something to scroll to that side: a positive `delta` goes to the end. */
export const hasRoom = (delta: number, position: number, shown: number, total: number) => (delta > 0 ? position + shown < total - ROUNDING : delta < 0 && position > 0)
