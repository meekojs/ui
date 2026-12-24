import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'
import type { UIChoiceOwnProps } from '../Checkbox/types'

/**
 * Interruptor para un ajuste de sí o no que se aplica al momento, como activar las notificaciones. Para aceptar algo o
 * marcar de una lista, `UICheckbox`.
 *
 * Tiene el mismo contrato que `<UICheckbox>`, sin estado mixto: un modelo booleano, `field` para `useForm` y un mensaje
 * de `error` debajo del texto, que con `hideLabel` o `describedBy` no repite el del campo. Los demás atributos, como
 * `name`, llegan al `<input>`.
 *
 * **Accesibilidad.** Es un `<input type="checkbox" role="switch">` dentro de su `<label>`. `label` es su nombre y
 * `description` y el error, su descripción; el error se anuncia como `alert`.
 *
 * @example `<UISwitch label="Notificaciones" />`
 * @example `<UISwitch label="Notificaciones" hideLabel model="on" />`
 */
export type UISwitchProps = Omit<ElementAttributes<'input'>, 'type' | 'checked' | 'class' | 'size'> & UIPartProps<'base' | 'input' | 'content' | 'description' | 'error', UIChoiceOwnProps>
