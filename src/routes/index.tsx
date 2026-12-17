import { createFileRoute } from '@tanstack/react-router'
import { DeskPage } from '@/components/desk/desk-page'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Thankful — write a thank-you on paper' },
      {
        name: 'description',
        content:
          'Write a thank-you note directly on a sheet of paper and send it as a gift box.',
      },
    ],
  }),
  component: DeskPage,
})
