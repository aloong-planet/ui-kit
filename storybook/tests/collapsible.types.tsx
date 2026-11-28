import { Collapsible, type CollapsibleProps } from '@aloong-planet/ui'

const disclosure = { label: 'Details', children: <p>Notes</p> } satisfies CollapsibleProps

export const examples = <>
  <Collapsible {...disclosure} open onOpenChange={(open: boolean) => void open} />
  <Collapsible {...disclosure} defaultOpen disabled className="details" />
  {/* @ts-expect-error The button needs a visible name. */}
  <Collapsible>Notes</Collapsible>
  {/* @ts-expect-error The disclosure needs content. */}
  <Collapsible label="Details" />
  {/* @ts-expect-error The label is text. */}
  <Collapsible label={<b>Details</b>}>Notes</Collapsible>
  {/* @ts-expect-error A disclosure has only one owner of its state. */}
  <Collapsible {...disclosure} open defaultOpen />
</>
