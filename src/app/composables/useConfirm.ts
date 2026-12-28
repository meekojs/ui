import type { UIConfirmOptions } from '../types/ui'

import { showModal } from './useModal'
const confirm = async (options: UIConfirmOptions) => (await showModal({ ask: options, type: 'confirm' })) === true

/**
 * Asks before something that cannot be undone: `if (await confirm({ title: '¿Eliminar el pedido?', confirmLabel: 'Eliminar' }))`.
 * UIApp shows it. Better than asking is to do it and give a way to undo it: see `useToast`.
 */
export const useConfirm = () => confirm
