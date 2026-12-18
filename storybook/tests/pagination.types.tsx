import { Pagination, type PaginationProps } from '@aloong-planet/ui'

// components::CON-001 on the Pagination: every text it shows or announces is required
const texts = {
  'aria-label': 'Pages',
  previousLabel: 'Previous page',
  nextLabel: 'Next page',
  pageLabel: (page: number) => `Page ${page}`,
} satisfies Partial<PaginationProps>
const place = { page: 1, pageSize: 20, total: 45, onPageChange: (page: number) => void page }

export const examples = <>
  <Pagination {...texts} {...place} />
  <Pagination {...texts} {...place} rangeLabel={({ from, to, total }) => `${from}–${to} of ${total}`}
    pageSizes={{ label: 'Per page', options: [20, 50], optionLabel: size => `${size}`, onChange: size => void size }} />
  {/* @ts-expect-error The navigation landmark needs a name. */}
  <Pagination {...place} previousLabel="Previous" nextLabel="Next" pageLabel={page => `${page}`} />
  {/* @ts-expect-error A page button needs an accessible name. */}
  <Pagination {...place} aria-label="Pages" previousLabel="Previous" nextLabel="Next" />
  {/* @ts-expect-error The page-size select needs a name. */}
  <Pagination {...texts} {...place} pageSizes={{ options: [20], optionLabel: size => `${size}`, onChange: () => {} }} />
</>
