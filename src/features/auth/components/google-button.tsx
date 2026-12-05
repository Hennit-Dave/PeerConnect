import { Button } from '@/components/ui/button';
import { GoogleMark } from '@/components/ui/google-mark';

type GoogleButtonProps = {
  isPending: boolean;
  onClick: () => void;
};

/**
 * "Continue with Google" for login and signup. The outline Button gives the white fill and
 * dark text Google's brand rules ask for. The mark is hidden from screen readers because
 * the label already says it.
 */
export function GoogleButton({ isPending, onClick }: GoogleButtonProps) {
  return (
    <Button type="button" variant="outline" isPending={isPending} onClick={onClick}>
      <GoogleMark />
      Continue with Google
    </Button>
  );
}
