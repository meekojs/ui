import type { UIFlowCard, UIFlowPosition } from '@meekojs/ui/runtime'

/** The same cards, with those that were moved in their new place. */
export const placeCards = <T extends UIFlowCard>(cards: readonly T[], positions: readonly UIFlowPosition[]): T[] => cards.map((card) => ({ ...card, ...positions.find(({ id }) => id === card.id) }))
