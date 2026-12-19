// Helpers for the form-control tests (tests/checkbox.test.tsx, tests/radio-group.test.tsx, tests/switch.test.tsx)
import { within } from 'storybook/test'
import { userEvent } from 'vitest/browser'

// The text of the label a control is named by through `aria-labelledby`
export const nameOf = (control: Element) =>
  document.getElementById(control.getAttribute('aria-labelledby') ?? '')?.textContent ?? ''

// A form whose Save button records the entries each submission sends: `form` wraps the controls, `save` submits
export function submitted(container: HTMLElement) {
  const entries: [string, FormDataEntryValue][][] = []
  return {
    entries,
    form: (children: React.ReactNode) => <form onSubmit={(event) => { event.preventDefault(); entries.push([...new FormData(event.currentTarget)]) }}>
      {children}
      <button type="submit">Save</button>
    </form>,
    save: () => userEvent.click(within(container).getByRole('button', { name: 'Save' })),
  }
}
