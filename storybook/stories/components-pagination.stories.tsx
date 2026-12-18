// pagination::REQ-001 to pagination::REQ-004 and components::CON-002 on the Pagination, in a consumer of the kit. Its
// behaviour under a real pointer and keyboard is checked in tests/pagination.test.tsx.
import { Pagination, type PaginationProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'

const meta = { title: 'Components/Pagination' } satisfies Meta

export default meta

type Args = Pick<PaginationProps, 'page' | 'pageSize' | 'total' | 'onPageChange'> & {
  onPageSizeChange: (size: number) => void
  sizes: boolean
  range: boolean
  width?: number
}
type Story = StoryObj<Args>

export const texts = {
  'aria-label': 'Pages of users',
  previousLabel: 'Previous page',
  nextLabel: 'Next page',
  pageLabel: (page: number) => `Page ${page}`,
} satisfies Partial<PaginationProps>
export const rangeLabel = ({ from, to, total }: { from: number; to: number; total: number }) => `${from}–${to} of ${total} users`

// A control as an app uses one: its page and page size held in the app's state, and every report also passed to the
// story's spies, which the tests read
function Paged({ page: start, pageSize: startSize, total, onPageChange, onPageSizeChange, sizes, range, width }: Args) {
  const [page, setPage] = useState(start)
  const [pageSize, setPageSize] = useState(startSize)
  return (
    <div style={{ width }}>
      <Pagination {...texts} page={page} pageSize={pageSize} total={total}
        rangeLabel={range ? rangeLabel : undefined}
        onPageChange={next => {
          onPageChange(next)
          setPage(next)
        }}
        pageSizes={sizes ? {
          label: 'Users per page',
          options: [10, 20, 50],
          optionLabel: size => `${size} per page`,
          onChange: size => {
            onPageSizeChange(size)
            setPageSize(size)
          },
        } : undefined} />
    </div>
  )
}

const base = { page: 5, pageSize: 20, total: 200, onPageChange: fn(), onPageSizeChange: fn(), sizes: true, range: true }

/** The middle of a long list: gaps on both sides of the current page */
export const Default: Story = { args: base, render: args => <Paged {...args} /> }
/** The first page: previous is unavailable */
export const FirstPage: Story = { args: { ...base, page: 1 }, render: args => <Paged {...args} /> }
/** The last page: next is unavailable */
export const LastPage: Story = { args: { ...base, page: 10 }, render: args => <Paged {...args} /> }
/** A list that fits on one page: only the range and the page-size select */
export const SinglePage: Story = { args: { ...base, page: 1, total: 12 }, render: args => <Paged {...args} /> }
/** Without the range text and the page-size select */
export const PagesOnly: Story = { args: { ...base, sizes: false, range: false }, render: args => <Paged {...args} /> }
/** A narrow line: the page controls wrap below the range */
export const Narrow: Story = { args: { ...base, width: 360 }, render: args => <Paged {...args} /> }
