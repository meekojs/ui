import type { FormField } from '@meekojs/meeko/framework'
import type { UIContainerGutter, UIContainerSize, UIContainerTag } from '@meekojs/ui'

import type * as App from '../../dist/app/components/public/App/Index.d.meeko.ts'
import type * as InternalModal from '../../dist/app/components/public/App/internal/ModalInstance.d.meeko.ts'
import type * as Button from '../../dist/app/components/public/Button/Index.d.meeko.ts'
import type * as Card from '../../dist/app/components/public/Card/Index.d.meeko.ts'
import type * as Checkbox from '../../dist/app/components/public/Checkbox/Index.d.meeko.ts'
import type * as Container from '../../dist/app/components/public/Container/Index.d.meeko.ts'
import type * as Field from '../../dist/app/components/public/Field/Index.d.meeko.ts'
import type * as Input from '../../dist/app/components/public/Input/Index.d.meeko.ts'
import type * as Modal from '../../dist/app/components/public/Modal/Index.d.meeko.ts'
import type * as RadioGroup from '../../dist/app/components/public/RadioGroup/Index.d.meeko.ts'
import type * as Slider from '../../dist/app/components/public/Slider/Index.d.meeko.ts'
import type * as Table from '../../dist/app/components/public/Table/Index.d.meeko.ts'

type Components = [App.ComponentProps, Button.ComponentProps, Card.ComponentProps, Field.ComponentProps, Input.ComponentProps, Modal.ComponentProps, Table.ComponentProps<{ id: number }>, InternalModal.ComponentProps]
const modal: Modal.ComponentProps = {
	title: 'Confirm',
	onClose: (reason) => {
		const checked: 'escape' | 'backdrop' | 'button' | 'native' = reason
		void checked
	},
}
const wrong: Modal.ComponentProps = {
	title: 'Confirm',
	// @ts-expect-error The event argument remains typed after declaration relocation.
	onClose: (reason: number) => {
		void reason
	},
}
export type { Components }
void [modal, wrong]
const container: Container.ComponentProps = { width: '4k', gutter: 'md', as: 'section', label: 'Projects' }
const size: UIContainerSize = 'full'
const gutter: UIContainerGutter = 'none'
const tag: UIContainerTag = 'main'
// @ts-expect-error Unsupported widths are rejected by the shipped declaration.
const invalidContainerWidth: Container.ComponentProps = { width: '8k' }
// @ts-expect-error `size` was removed in 3.0: use `width`.
const removedContainerSize: Container.ComponentProps = { size: 'md' }
// @ts-expect-error Only structural tags supported by the component are accepted.
const invalidContainerTag: Container.ComponentProps = { as: 'button' }
// @ts-expect-error Gutters use the public finite size contract.
const invalidContainerGutter: Container.ComponentProps = { gutter: 24 }
void [container, size, gutter, tag, invalidContainerWidth, removedContainerSize, invalidContainerTag, invalidContainerGutter]

// `bind:field` takes useForm's `form.field('x')`: a field of the control's value type, also an optional checkbox.
declare const email: FormField<string>
declare const terms: FormField<boolean | undefined>
declare const accepted: FormField<boolean>
declare const plan: FormField<'free' | 'pro'>
declare const volume: FormField<number>
const emailInput: Input.ComponentProps = { field: email, type: 'email' }
const emailField: Field.ComponentProps = { field: email, label: 'Correo' }
const ownField: Field.ComponentProps = { id: 'own', label: 'Correo' }
const termsBox: Checkbox.ComponentProps = { field: terms, label: 'Acepto' }
const acceptedBox: Checkbox.ComponentProps = { field: accepted, label: 'Acepto' }
const planGroup: RadioGroup.ComponentProps = { field: plan, legend: 'Plan', options: [] }
const volumeSlider: Slider.ComponentProps = { field: volume, label: 'Volumen' }
// @ts-expect-error A <UIField> needs the control's id: `id` or `field`.
const anonymousField: Field.ComponentProps = { label: 'Correo' }
// @ts-expect-error The field of a text input holds text.
const numberInput: Input.ComponentProps = { field: volume }
void [emailInput, emailField, ownField, termsBox, acceptedBox, planGroup, volumeSlider, anonymousField, numberInput]
