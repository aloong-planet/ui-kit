// text-field::REQ-004/AC-01, type-checked by `pnpm typecheck`, never run: each use marked `@ts-expect-error` breaks one
// rule and fails the type check, and the first uses keep every rule while passing the props an app needs.
import { TextArea, type TextAreaProps } from '@aloong-planet/ui'
import { createRef, type KeyboardEvent } from 'react'

declare const summary: string
declare const setSummary: (value: string) => void
declare const send: (event: KeyboardEvent<HTMLTextAreaElement>) => void

const area = { label: 'Summary' } satisfies TextAreaProps

export const examples = <>
  <TextArea {...area} />
  <TextArea
    {...area}
    ref={createRef<HTMLTextAreaElement>()}
    value={summary}
    onValueChange={(value: string) => setSummary(value)}
    onKeyDown={send}
    rows={6}
    maxLength={500}
    spellCheck={false}
    placeholder="What changed and why"
    error={summary ? undefined : 'Enter a summary.'}
    monospace
    disabled
    className="w-96"
  />
  {/* @ts-expect-error A text area needs its label. */}
  <TextArea />
  {/* @ts-expect-error The label is plain text. */}
  <TextArea label={<strong>Summary</strong>} />
  {/* @ts-expect-error The visible label is the text area's name. */}
  <TextArea {...area} aria-label="Summary" />
  {/* @ts-expect-error The visible label is the text area's name. */}
  <TextArea {...area} aria-labelledby="heading" />
  {/* @ts-expect-error The kit links the message as the description. */}
  <TextArea {...area} aria-describedby="hint" />
  {/* @ts-expect-error The message marks the text area invalid. */}
  <TextArea {...area} aria-invalid />
  {/* @ts-expect-error A text area takes no type. */}
  <TextArea {...area} type="text" />
</>
