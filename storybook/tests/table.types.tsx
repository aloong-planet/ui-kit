import { Table, type TableColumn, type TableQuery } from '@aloong-planet/ui'

// The paging contract of table::REQ-009 and table::REQ-010
const table = { 'aria-label': 'Users', rows: [1], columns: [{ id: 'n', header: 'N', value: (n: number) => n }] as TableColumn<number>[],
  rowKey: (n: number) => n, emptyMessage: 'None' }
const texts = { 'aria-label': 'Pages', previousLabel: 'Previous', nextLabel: 'Next', pageLabel: (page: number) => `Page ${page}` }
const state: TableQuery = { search: '', filters: {}, sort: null, page: 1, pageSize: 20 }
const remote = { state, total: 1, onChange: (next: TableQuery) => void next }

export const examples = <>
  <Table {...table} />
  <Table {...table} pagination={{ ...texts, pageSize: 20 }} />
  <Table {...table} pagination={texts} remote={remote} />
  {/* @ts-expect-error Records the caller loads one page at a time need the paging texts. */}
  <Table {...table} remote={remote} />
  {/* @ts-expect-error Paging over the supplied records needs the page size to start with. */}
  <Table {...table} pagination={texts} />
</>
