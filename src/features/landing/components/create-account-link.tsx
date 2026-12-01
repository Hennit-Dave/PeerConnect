import Link from 'next/link';

export function CreateAccountLink() {
  return (
    <Link
      href="/signup"
      className="inline-flex min-h-11 items-center justify-center rounded-button bg-tertiary px-4 font-semibold text-tertiary-on duration-short ease-standard hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98]"
    >
      Create an account
    </Link>
  );
}
