// text-field::REQ-001/AC-01 and text-field::REQ-001/AC-02, type-checked by `pnpm typecheck`, never run: each use marked
// `@ts-expect-error` breaks one rule and fails the type check, and the first uses keep every rule while passing the
// props an app needs.
import { TextField, type TextFieldProps } from '@aloong-planet/ui'
import { createRef, type KeyboardEvent } from 'react'

declare const name: string
declare const setName: (value: string) => void
declare const submit: (event: KeyboardEvent<HTMLInputElement>) => void

const field = { label: 'Name' } satisfies TextFieldProps

export const examples = <>
  <TextField {...field} />
  <TextField
    {...field}
    ref={createRef<HTMLInputElement>()}
    value={name}
    onValueChange={(value: string) => setName(value)}
    onKeyDown={submit}
    autoComplete="off"
    spellCheck={false}
    placeholder="e.g. api-server"
    error={name ? undefined : 'Enter a name.'}
    monospace
    disabled
    className="w-64"
  />
  <TextField {...field} type="password" />
  {/* @ts-expect-error A field needs its label. */}
  <TextField />
  {/* @ts-expect-error The label is plain text. */}
  <TextField label={<strong>Name</strong>} />
  {/* @ts-expect-error The visible label is the field's name. */}
  <TextField {...field} aria-label="Name" />
  {/* @ts-expect-error The visible label is the field's name. */}
  <TextField {...field} aria-labelledby="heading" />
  {/* @ts-expect-error The kit links the message as the description. */}
  <TextField {...field} aria-describedby="hint" />
  {/* @ts-expect-error The message marks the field invalid. */}
  <TextField {...field} aria-invalid />
  {/* @ts-expect-error The field takes plain text or a password. */}
  <TextField {...field} type="email" />
</>
