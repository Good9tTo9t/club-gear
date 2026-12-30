import { Button } from "@/components/client/ui/button";
import Link from "next/link";

export function Message({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children && <p className="mt-2 text-muted-foreground">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SignInPrompt({ next, reason }: { next: string; reason: string }) {
  return (
    <Message
      title="Sign in to continue"
      action={
        <Button size="lg" asChild>
          <Link href={`/login/?next=${encodeURIComponent(next)}`}>Sign in</Link>
        </Button>
      }
    >
      {reason}
    </Message>
  );
}

export const fieldClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
