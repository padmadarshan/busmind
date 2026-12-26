import Link from 'next/link'

export function NetworkUnavailable() {
  return <main className="mx-auto max-w-xl p-8">
    <h1 className="text-2xl font-semibold">Network data unavailable</h1>
    <p className="mt-3 text-muted-foreground">The BusMind database could not be loaded. Check the connection and migration, then reload this page.</p>
    <Link className="mt-5 inline-block underline" href="/">Return home</Link>
  </main>
}
