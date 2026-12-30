import type { UIToastPlace } from '@meekojs/ui/runtime'

const place = signal<UIToastPlace>('bottom-right')

/** Where UIApp shows the notices, to try them all in the page of `useToast`. */
export const useLabToastPlace = () => place
