// switch::REQ-001/AC-01, switch::REQ-001/AC-02 and components::CON-001, type-checked by `pnpm typecheck`, never run:
// each use marked `@ts-expect-error` breaks one rule and fails the type check, and the first uses keep every rule while
// passing the props an app needs.
import { Switch, type SwitchProps } from '@aloong-planet/ui'

declare const enabled: boolean
declare const setEnabled: (checked: boolean) => void

const setting = { label: 'Notifications' } satisfies SwitchProps

export const examples = <>
  <Switch {...setting} />
  <Switch {...setting} checked={enabled} onCheckedChange={(checked: boolean) => setEnabled(checked)} />
  <Switch {...setting} defaultChecked name="notifications" disabled className="w-40" />
  {/* @ts-expect-error A switch needs its label. */}
  <Switch />
  {/* @ts-expect-error The label is plain text. */}
  <Switch label={<strong>Notifications</strong>} />
  {/* @ts-expect-error The label names the switch; aria-label would replace it. */}
  <Switch {...setting} aria-label="Alerts" />
  {/* @ts-expect-error The label names the switch; aria-labelledby would replace it. */}
  <Switch {...setting} aria-labelledby="alerts-heading" />
  {/* @ts-expect-error Only one owner can hold the state. */}
  <Switch {...setting} checked={false} defaultChecked />
</>
