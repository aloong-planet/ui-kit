import { Toggle, type ToggleProps } from '@aloong-planet/ui'

const command = { children: 'Bold' } satisfies ToggleProps

export const examples = <>
  <Toggle {...command} />
  <Toggle {...command} pressed onPressedChange={(pressed: boolean) => void pressed} />
  <Toggle {...command} defaultPressed disabled className="w-24" />
  {/* @ts-expect-error A toggle needs a visible label. */}
  <Toggle />
  {/* @ts-expect-error The label is plain text. */}
  <Toggle><strong>Bold</strong></Toggle>
  {/* @ts-expect-error Only one owner can control the pressed state. */}
  <Toggle {...command} pressed={false} defaultPressed />
</>
