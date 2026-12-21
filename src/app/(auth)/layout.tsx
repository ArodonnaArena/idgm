import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-4 py-8 sm:px-8">
        <Link href="/" className="w-fit" aria-label="IDGM Universal home"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </div>
      <div className="relative hidden lg:block">
        <Image src="/images/farm.webp" alt="" fill sizes="50vw" className="object-cover" priority />
      </div>
    </main>
  );
}
