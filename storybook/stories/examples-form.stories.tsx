// components::REQ-015/AC-04: one form built from the kit's form controls, as an app builds it. The app checks what the
// form submits, refuses values through each control's `error`, and shows the values it sent. The kit has no form
// component: the form, its checks and the panel of values belong to this example. Checked in
// tests/components-form-example.test.tsx.
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxGroup,
  Combobox,
  NativeSelect,
  OtpField,
  RadioGroup,
  Select,
  Slider,
  Switch,
  TextArea,
  TextField,
} from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useId, useState } from 'react'

const regions = [
  { value: 'eu-central', label: 'Europe (Frankfurt)' },
  { value: 'us-east', label: 'US East (Virginia)' },
  { value: 'ap-southeast', label: 'Asia Pacific (Singapore)' },
] as const

const countries = [
  { heading: 'Europe', options: [{ value: 'fi', label: 'Finland' }, { value: 'ie', label: 'Ireland' }, { value: 'nl', label: 'Netherlands' }] },
  { heading: 'Asia-Pacific', options: [{ value: 'nz', label: 'New Zealand' }, { value: 'th', label: 'Thailand' }] },
] as const

const timeZones = [
  { heading: 'Europe', options: [{ value: 'Europe/Amsterdam', label: 'Europe/Amsterdam' }, { value: 'Europe/Dublin', label: 'Europe/Dublin' }, { value: 'Europe/Helsinki', label: 'Europe/Helsinki' }] },
  { heading: 'Pacific', options: [{ value: 'Pacific/Auckland', label: 'Pacific/Auckland' }] },
]

const people = [
  { value: 'ana', label: 'Ana Silva' },
  { value: 'ivan', label: 'Ivan Petrov' },
  { value: 'mei', label: 'Mei Tanaka' },
  { value: 'sam', label: 'Sam Okafor' },
]

const plans = [
  { value: 'free', label: 'Free' },
  { value: 'team', label: 'Team' },
  { value: 'enterprise', label: 'Enterprise' },
]

const features = [
  { value: 'sso', label: 'Single sign-on' },
  { value: 'audit-log', label: 'Audit log' },
  { value: 'guests', label: 'Guest access' },
]

// The codes this example's server has seen expire
const expiredCodes = ['481920']

type Entries = [string, string][]
type Refusals = Partial<Record<'name' | 'plan' | 'code', string>>

// The app's checks on what the form sent: the message for each value it refuses
function refuse(entries: Entries): Refusals {
  const sent = (name: string) => entries.find(([key]) => key === name)?.[1]
  const refusals: Refusals = {}
  const name = sent('name') ?? ''
  if (!name) refusals.name = 'Enter a name for the workspace.'
  else if (!/^[A-Za-z0-9-]+$/.test(name)) refusals.name = 'Use letters, digits and dashes only.'
  if (sent('plan') === undefined) refusals.plan = 'Choose a plan.'
  const code = sent('code') ?? ''
  if (!code) refusals.code = 'Enter the code we sent you.'
  else if (expiredCodes.includes(code)) refusals.code = 'This code has expired. Ask for a new one.'
  return refusals
}

function SubmittedValues({ entries, refusals }: { entries?: Entries; refusals: Refusals }) {
  const refused = Object.entries(refusals)
  return (
    <Card className="self-start" size="sm">
      <CardHeader>
        <CardTitle>Values submitted</CardTitle>
        <CardDescription>
          {entries ? 'As the form sent them, in order.' : 'Nothing has been submitted yet.'}
        </CardDescription>
      </CardHeader>
      {entries && (
        <CardContent className="flex flex-col gap-3">
          <dl aria-label="Values submitted">
            {entries.map(([name, value], index) => (
              <div key={index} className="grid grid-cols-[96px_minmax(0,1fr)] gap-2 border-b border-border py-1.5 font-mono text-xs">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="wrap-anywhere">{value.replaceAll('\n', '↵')}</dd>
              </div>
            ))}
          </dl>
          {refused.length > 0 && (
            <div>
              <div className="text-sm font-semibold text-foreground">Refused</div>
              <ul className="text-xs text-muted-foreground">
                {refused.map(([name, message]) => <li key={name}>{name}: {message}</li>)}
              </ul>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

function WorkspaceForm({ onCancel }: { onCancel: () => void }) {
  const [entries, setEntries] = useState<Entries>()
  const [region, setRegion] = useState<(typeof regions)[number]['value']>('eu-central')
  const regionLabel = useId()
  const refusals = entries ? refuse(entries) : {}
  return (
    <div className="grid grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] gap-5">
      <Card>
        <form
          className="contents"
          aria-label="Create a workspace"
          onSubmit={(event) => {
            event.preventDefault()
            setEntries([...new FormData(event.currentTarget)].map(([name, value]) => [name, typeof value === 'string' ? value : value.name]))
          }}
        >
          <CardHeader>
            <CardTitle>Create a workspace</CardTitle>
            <CardDescription>A sample form; the app refuses some answers through the controls’ error.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4.5">
            <div className="grid grid-cols-2 gap-4.5">
              <TextField label="Workspace name" name="name" defaultValue="acme design!" error={refusals.name} />
              <div>
                {/* The select has no visible label of its own (components::REQ-004/AC-09): the app sets one above it,
                    names the trigger with it, and sends the value in a hidden input, since the select submits nothing */}
                <span id={regionLabel} className="mb-1 block text-sm font-semibold text-foreground">Region</span>
                <Select aria-labelledby={regionLabel} className="w-full" options={regions} value={region} onValueChange={setRegion} />
                <input type="hidden" name="region" value={region} />
              </div>
            </div>
            <TextArea
              label="Description"
              name="description"
              defaultValue={'Design team space for the spring launch.\nShared with the agency.'}
            />
            <div className="grid grid-cols-2 gap-4.5">
              <NativeSelect label="Country" name="country" groups={countries} defaultValue="ie" />
              <Combobox label="Time zone" name="timeZone" emptyText="No time zone matches." groups={timeZones} defaultValue="Europe/Dublin" />
            </div>
            <Combobox
              multiple
              label="Notify"
              name="notify"
              emptyText="No one matches."
              removeLabel={(person) => `Remove ${person}`}
              options={people}
              defaultValue={['ana', 'ivan']}
            />
            <RadioGroup label="Plan" name="plan" orientation="horizontal" options={plans} error={refusals.plan} />
            <Slider label="Seats" name="seats" min={1} max={50} defaultValue={12} formatValue={(seats) => `${seats} seats`} />
            <CheckboxGroup label="Features" name="features" options={features} defaultValue={['sso', 'audit-log']} />
            <Switch label="Email a weekly summary" name="summary" defaultChecked />
            <OtpField
              label="Verification code"
              slotLabel={(position, length) => `Digit ${position} of ${length}`}
              name="code"
              length={6}
              groups={[3, 3]}
              defaultValue="481920"
              error={refusals.code}
            />
            <Checkbox label="I agree to the workspace terms" name="terms" defaultChecked />
          </CardContent>
          <CardFooter className="justify-end gap-2 border-t border-border">
            <Button type="button" onClick={onCancel}>Cancel</Button>
            <Button type="submit" variant="primary">Create workspace</Button>
          </CardFooter>
        </form>
      </Card>
      <SubmittedValues entries={entries} refusals={refusals} />
    </div>
  )
}

// Cancel starts the form again from its first values
function FormExample() {
  const [round, setRound] = useState(0)
  return <WorkspaceForm key={round} onCancel={() => { setRound(round + 1) }} />
}

const meta = {
  title: 'Examples/Form',
  render: () => <FormExample />,
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const CreateWorkspace: Story = {}
