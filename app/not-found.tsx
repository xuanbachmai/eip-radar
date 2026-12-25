import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap max-w-2xl pt-16">
      <h1 className="display text-3xl font-extrabold">This page does not exist</h1>
      <p className="mt-3 text-muted">
        The address may have changed. Try the <Link href="/eips">EIP list</Link> or <Link href="/">this week&apos;s brief</Link>.
      </p>
    </div>
  );
}
