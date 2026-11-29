import { Alert, type AlertProps } from '@aloong-planet/ui'

const history = [{ id: 'save', text: 'Could not save.' }] as const
const props = { messages: history, 'aria-labelledby': 'errors-heading' } satisfies AlertProps

export const examples = <>
  <Alert {...props} className="messages" />
  <Alert messages={history} aria-label="Errors" />
  {/* @ts-expect-error The log needs an accessible name. */}
  <Alert messages={history} />
  {/* @ts-expect-error The caller supplies the list. */}
  <Alert aria-label="Errors" />
  {/* @ts-expect-error Each entry needs a stable ID. */}
  <Alert aria-label="Errors" messages={[{ text: 'Could not save.' }]} />
  {/* @ts-expect-error IDs must be strings. */}
  <Alert aria-label="Errors" messages={[{ id: 1, text: 'Offline' }]} />
  {/* @ts-expect-error Each entry must supply its message. */}
  <Alert aria-label="Errors" messages={[{ id: 'save' }]} />
  {/* @ts-expect-error Each entry needs literal text. */}
  <Alert aria-label="Errors" messages={[{ id: 'save', text: <b>Error</b> }]} />
</>
