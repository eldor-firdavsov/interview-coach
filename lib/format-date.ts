const format = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Fixed to UTC so the server and the browser always agree. */
export const formatDate = (iso: string) => format.format(new Date(iso))
