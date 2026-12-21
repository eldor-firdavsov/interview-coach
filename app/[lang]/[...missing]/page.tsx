import { notFound } from 'next/navigation'

/** Any address that matches nothing else, so its "not found" page is in the visitor's language. */
export default function MissingPage() {
  notFound()
}
