type EmptyStateProps = {
  message: string;
  action?: React.ReactNode;
};

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-card bg-surface-container-low p-4 text-on-surface">
      <p>{message}</p>
      {action}
    </div>
  );
}
