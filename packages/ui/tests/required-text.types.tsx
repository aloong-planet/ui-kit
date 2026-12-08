// The uses of a component its props reject (components::CON-001, components::REQ-002, components::REQ-004/AC-09,
// components::REQ-005/AC-06, components::REQ-013/AC-05). Each use marked `@ts-expect-error` breaks one of these, and
// typecheck fails if one of them compiles, since its directive then has no error to expect; the unmarked use next to
// it differs only in keeping the rule, so that the marked one fails for breaking it and not for something else. This
// file is type-checked by `pnpm typecheck`, never run.
import { X } from 'lucide-react'
import {
  Badge,
  Breadcrumb,
  Sidebar,
  Table,
  type TableCellAction,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  SearchBox,
  SegmentedControl,
  Select,
  Tabs,
  toast,
  Toaster,
  Tooltip,
} from '../src'

declare const name: string
declare const setOpen: (open: boolean) => void
declare const confirm: () => void

const tableData = { rows: [1], rowKey: (value: number) => value, columns: [{ id: 'n', header: name, value: (n: number) => n }] }
export const tables = [
  <Table key="label" {...tableData} aria-label={name} emptyMessage={name} />,
  // @ts-expect-error the table needs an accessible name
  <Table key="no label" {...tableData} emptyMessage={name} />,
  // @ts-expect-error the table needs its empty message
  <Table key="no empty message" {...tableData} aria-label={name} />,
]
export const cellActions: TableCellAction[] = [
  { label: name, href: '/details' },
  { label: name, onClick: confirm },
  // @ts-expect-error a cell action needs an accessible name
  { href: '/details' },
  // @ts-expect-error a cell cannot be both a navigation link and a command button
  { label: name, href: '/details', onClick: confirm },
]
export const navigation = [
  <Sidebar key="sidebar" groups={[]} aria-labelledby={name} />,
  // @ts-expect-error the navigation landmark needs an accessible name
  <Sidebar key="unnamed sidebar" groups={[]} />,
  <Breadcrumb key="breadcrumb" ancestors={[]} current={name} aria-label={name} />,
  // @ts-expect-error the breadcrumb landmark needs an accessible name
  <Breadcrumb key="unnamed breadcrumb" ancestors={[]} current={name} />,
  // @ts-expect-error the current page needs its own label
  <Breadcrumb key="no current page" ancestors={[]} aria-label={name} />,
]

export const badges = [
  // @ts-expect-error a badge needs its text
  <Badge key="no text" variant="primary" />,
  <Badge key="text" variant="primary">
    {name}
  </Badge>,
]

// A selectable card is a button, announced by its content, so it needs its content
export const cards = [
  // @ts-expect-error a selectable card needs its content
  <Card key="no content" variant="selectable" />,
  <Card key="content" variant="selectable">
    {name}
  </Card>,
]

export const iconButtons = [
  // @ts-expect-error an icon-only button needs the accessible name the caller passes
  <Button key="icon" size="icon">
    <X />
  </Button>,
  <Button key="icon named" size="icon" aria-label={name}>
    <X />
  </Button>,
  // @ts-expect-error a small icon-only button needs it too
  <Button key="icon-sm" size="icon-sm" variant="ghost">
    <X />
  </Button>,
  <Button key="icon-sm named" size="icon-sm" variant="ghost" aria-label={name}>
    <X />
  </Button>,
]

export const textButtons = [
  // @ts-expect-error a text button needs its label
  <Button key="no label" variant="primary" />,
  <Button key="label" variant="primary">
    {name}
  </Button>,
]

// components::REQ-002
export const links = [
  // @ts-expect-error a link takes no size
  <Button key="link sized" variant="link" size="icon" aria-label={name}>
    <X />
  </Button>,
  <Button key="link" variant="link">
    {name}
  </Button>,
]

// A search box needs its placeholder and its accessible name, an `aria-label` or an `aria-labelledby`
export const searchBoxes = [
  // @ts-expect-error a search box needs its accessible name
  <SearchBox key="no name" placeholder={name} />,
  <SearchBox key="label" placeholder={name} aria-label={name} />,
  <SearchBox key="labelled by" placeholder={name} aria-labelledby={name} />,
  // @ts-expect-error a search box needs its placeholder
  <SearchBox key="no placeholder" aria-label={name} />,
]

const ranges = [
  { value: 'day', label: name },
  { value: 'week', label: name },
] as const

// A segmented control (components::REQ-005/AC-06)
export const segmentedControls = [
  // @ts-expect-error a segmented control needs its accessible name
  <SegmentedControl key="no name" options={ranges} defaultValue="day" />,
  <SegmentedControl key="label" options={ranges} defaultValue="day" aria-label={name} />,
  <SegmentedControl key="labelled by" options={ranges} value="week" aria-labelledby={name} />,
  // @ts-expect-error a segmented control needs a selected value
  <SegmentedControl key="no value" options={ranges} aria-label={name} />,
  // @ts-expect-error the selected value is one of its options
  <SegmentedControl key="other value" options={ranges} defaultValue="month" aria-label={name} />,
  // @ts-expect-error a controlled selected value is one of its options too
  <SegmentedControl key="other controlled value" options={ranges} value="month" aria-labelledby={name} />,
]

const sections = [
  { value: 'day', label: name, panel: name },
  { value: 'week', label: name, panel: name },
] as const

// Tabs (components::REQ-013/AC-05)
export const tabs = [
  // @ts-expect-error tabs need the accessible name of their row
  <Tabs key="no name" tabs={sections} defaultValue="day" />,
  <Tabs key="label" tabs={sections} defaultValue="day" aria-label={name} />,
  <Tabs key="labelled by" tabs={sections} value="week" aria-labelledby={name} />,
  // @ts-expect-error tabs need a selected value
  <Tabs key="no value" tabs={sections} aria-label={name} />,
  // @ts-expect-error the selected value is one of their tabs
  <Tabs key="other value" tabs={sections} defaultValue="month" aria-label={name} />,
  // @ts-expect-error a controlled selected value is one of their tabs too
  <Tabs key="other controlled value" tabs={sections} value="month" aria-label={name} />,
]

// A select (components::REQ-004/AC-09)
export const selects = [
  // @ts-expect-error a select needs its accessible name
  <Select key="no name" options={ranges} defaultValue="day" />,
  <Select key="label" options={ranges} defaultValue="day" aria-label={name} />,
  <Select key="labelled by" groups={[ranges]} value="week" aria-labelledby={name} />,
  // @ts-expect-error a select needs a selected value
  <Select key="no value" options={ranges} aria-label={name} />,
  // @ts-expect-error the selected value is one of its options
  <Select key="other value" options={ranges} defaultValue="month" aria-label={name} />,
  // @ts-expect-error a controlled selected value is one of its options too
  <Select key="other controlled value" groups={[ranges]} value="month" aria-labelledby={name} />,
]

// A tooltip needs its text
export const tooltips = [
  // @ts-expect-error a tooltip needs its text
  <Tooltip key="no text" warning={name}>
    <Button>{name}</Button>
  </Tooltip>,
  <Tooltip key="text" text={name} warning={name}>
    <Button>{name}</Button>
  </Tooltip>,
]

// A Toaster needs the label of its region, and a toast its text
export const toasters = [
  // @ts-expect-error a Toaster needs the label of its region
  <Toaster key="no label" />,
  <Toaster key="label" aria-label={name} />,
]

export function raiseToasts() {
  // @ts-expect-error a toast needs its text
  toast.success()
  toast.success(name)
  // @ts-expect-error an error toast needs it too
  toast.error()
  toast.error(name)
}

// A drawer needs its title, the close button's accessible name and its content
export const drawers = [
  // @ts-expect-error a drawer needs its title
  <Drawer key="no title" open onOpenChange={setOpen} closeLabel={name}>
    {name}
  </Drawer>,
  // @ts-expect-error a drawer needs the close button's accessible name
  <Drawer key="no close label" open onOpenChange={setOpen} title={name}>
    {name}
  </Drawer>,
  // @ts-expect-error a drawer needs its content
  <Drawer key="no content" open onOpenChange={setOpen} title={name} closeLabel={name} />,
  <Drawer key="drawer" open onOpenChange={setOpen} title={name} closeLabel={name}>
    {name}
  </Drawer>,
]

// A confirm dialog needs its title, its body and the labels of its two buttons
export const confirmDialogs = [
  // @ts-expect-error a confirm dialog needs its title
  <ConfirmDialog key="no title" open onOpenChange={setOpen} cancelLabel={name} confirmLabel={name} onConfirm={confirm}>
    {name}
  </ConfirmDialog>,
  // @ts-expect-error a confirm dialog needs its body
  <ConfirmDialog key="no body" open onOpenChange={setOpen} title={name} cancelLabel={name} confirmLabel={name} onConfirm={confirm} />,
  // @ts-expect-error a confirm dialog needs its cancel button's label
  <ConfirmDialog key="no cancel label" open onOpenChange={setOpen} title={name} confirmLabel={name} onConfirm={confirm}>
    {name}
  </ConfirmDialog>,
  // @ts-expect-error a confirm dialog needs its confirming action's label
  <ConfirmDialog key="no confirm label" open onOpenChange={setOpen} title={name} cancelLabel={name} onConfirm={confirm}>
    {name}
  </ConfirmDialog>,
  <ConfirmDialog key="dialog" open onOpenChange={setOpen} title={name} cancelLabel={name} confirmLabel={name} onConfirm={confirm}>
    {name}
  </ConfirmDialog>,
  <ConfirmDialog
    key="destructive"
    open
    onOpenChange={setOpen}
    title={name}
    cancelLabel={name}
    confirmLabel={name}
    destructive
    onConfirm={confirm}
  >
    {name}
  </ConfirmDialog>,
]
