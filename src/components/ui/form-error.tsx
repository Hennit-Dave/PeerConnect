type FormErrorProps = {
  message: string | null;
};

/** The plain-words reason an action failed, shown next to its buttons (C-06, DS-14). */
export function FormError({ message }: FormErrorProps) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="rounded-input bg-error-container px-3 py-2 text-sm text-error-on-container"
    >
      {message}
    </p>
  );
}
