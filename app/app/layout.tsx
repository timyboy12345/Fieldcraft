import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import Link from "next/link";
import { Suspense } from "react";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center text-gray-100 bg-zinc-800">
      <div className="flex-1 w-full flex flex-col gap-20 items-center">
        <nav className="w-full gap-x-4 flex max-w-5xl items-center border-b border-b-foreground/20 h-16">
          <div className="font-bold">Fieldcraft</div>
          
          <div className='flex flex-row gap-2'>
            <Link className='hover:text-gray-400 transition duration-100' href="/app">Home</Link>
            <Link className='hover:text-gray-400 transition duration-100' href="/app/maps/create">Create Map</Link>
          </div>

          <Suspense fallback={<div>Loading...</div>}>
            <div className="ml-auto" >
              <AuthButton/>
            </div>
          </Suspense>
        </nav>

        <div className="w-full flex-1 flex flex-col gap-20 max-w-5xl py-5">
          {children}
        </div>

        <footer className="w-full flex items-center justify-center border-t mx-auto text-center text-xs gap-8 py-16">
          <p>
            Made with ❤️ by{" "}
            <Link
              href="https://arendz.nl"
              target="_blank"
              className="underline underline-offset-4"
            >
              Tim Arendsen
            </Link>
          </p>
          
          <ThemeSwitcher />
        </footer>
      </div>
    </main>
  );
}
