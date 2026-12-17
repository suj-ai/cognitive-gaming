import { Button, EmptyState } from "@/brand";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <EmptyState
        space="cogni"
        title="This Page Is Not Here"
        text="The link may be old. The school is still open."
        action={<Button href="/school">Enter the School</Button>}
      />
    </main>
  );
}
