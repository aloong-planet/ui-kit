// components::REQ-015/AC-04: the form example, rendered as Storybook renders it, in the browser with Playwright's pointer
// and keyboard.
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/examples-form.stories'
import { mount, unmount } from './support/mount'

afterEach(unmount)

const { CreateWorkspace } = composeStories(stories, preview)

const submit = (canvas: HTMLElement) =>
  userEvent.click(within(canvas).getByRole('button', { name: 'Create workspace' }))

// The rows of the panel of values submitted, as name and value
const listed = (canvas: HTMLElement) =>
  [...canvas.querySelectorAll('dl[aria-label="Values submitted"] > div')].map((row): [string, string] =>
    [row.querySelector('dt')?.textContent ?? '', row.querySelector('dd')?.textContent ?? ''])

// The elements the form marks invalid
const invalid = (canvas: HTMLElement) => canvas.querySelectorAll('[aria-invalid="true"]').length

test('submitting the first values refuses the name, the plan and the code through their error and lists every value sent', async () => {
  const canvas = mount(<CreateWorkspace />)
  await submit(canvas)
  const form = within(canvas)
  await expect.element(form.getByRole('textbox', { name: 'Workspace name' })).toHaveAccessibleDescription('Use letters, digits and dashes only.')
  await expect.element(form.getByRole('radiogroup', { name: 'Plan' })).toHaveAccessibleDescription('Choose a plan.')
  await expect.element(form.getByRole('textbox', { name: 'Verification code' })).toHaveAccessibleDescription('This code has expired. Ask for a new one.')
  expect(listed(canvas)).toEqual([
    ['name', 'acme design!'],
    ['region', 'eu-central'],
    ['description', 'Design team space for the spring launch.↵Shared with the agency.'],
    ['country', 'ie'],
    ['timeZone', 'Europe/Dublin'],
    ['notify', 'ana'],
    ['notify', 'ivan'],
    ['seats', '12'],
    ['features', 'sso'],
    ['features', 'audit-log'],
    ['summary', 'on'],
    ['code', '481920'],
    ['terms', 'on'],
  ])
})

test('right values, submitted after a refusal, leave no control invalid and are listed as sent', async () => {
  const canvas = mount(<CreateWorkspace />)
  const form = within(canvas)
  await submit(canvas)
  await expect.poll(() => invalid(canvas)).toBeGreaterThan(0)
  await userEvent.fill(form.getByRole('textbox', { name: 'Workspace name' }), 'acme-design')
  await userEvent.click(form.getByRole('radio', { name: 'Team' }))
  await userEvent.click(form.getByRole('textbox', { name: 'Verification code' }))
  await userEvent.keyboard('135790')
  await submit(canvas)
  await expect.poll(() => invalid(canvas)).toBe(0)
  const sent = Object.fromEntries(listed(canvas))
  expect(sent).toMatchObject({ name: 'acme-design', plan: 'team', code: '135790' })
  expect(form.queryByText('Refused')).toBeNull()
})
