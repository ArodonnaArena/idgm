import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <Link href="/" aria-label="IDGM Universal home"><Logo /></Link>
      <h1 className="mt-10 text-4xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-muted-foreground">The link may be old, or the item may no longer be listed.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className={buttonVariants({ size: "lg" })}>Go to the shop</Link>
        <Link href="/properties" className={buttonVariants({ size: "lg", variant: "outline" })}>See property</Link>
      </div>
    </main>
  );
}
