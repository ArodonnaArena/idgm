import Link from "next/link";
import { EmptyState } from "@/components/console/console-shell";

export default function NotFound() {
  return <EmptyState title="We couldn't find that">It may have been deleted. <Link href="/admin" className="text-primary underline">Back to the overview</Link></EmptyState>;
}
