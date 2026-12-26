import {AuthButton} from "@/components/auth-button";
import {ThemeSwitcher} from "@/components/theme-switcher";
import Link from "next/link";
import {Suspense} from "react";

export default function ProtectedLayout({
                                            children,
                                        }: {
    children: React.ReactNode;
}) {
    return (
        <main className="min-h-screen flex flex-col items-center text-gray-100 bg-marshland-900">
            <div className="flex-1 w-full flex flex-col items-center">
                <nav className="w-full border-b border-b-marshland-300">
                    <div className='max-w-7xl px-4 gap-4 flex flex-col lg:flex-row items-center lg:h-16 mx-auto'>
                        <div className="font-bold">Fieldcraft</div>

                        <div className='flex flex-row gap-2'>
                            <Link className='hover:text-gray-400 transition duration-100' href="/app">Home</Link>
                            <Link className='hover:text-gray-400 transition duration-100' href="/app/maps">Create
                                Map</Link>
                        </div>

                        <Suspense fallback={<div>Loading...</div>}>
                            <div className="ml-auto">
                                <AuthButton/>
                            </div>
                        </Suspense>
                    </div>
                </nav>

                <div className="w-full flex-1 flex flex-col max-w-7xl px-4 py-5">
                    {children}
                </div>

                <footer
                    className="w-full flex items-center justify-center border-t border-t-marshland-300 mx-auto text-center text-xs gap-8 py-4">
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

                    <ThemeSwitcher/>
                </footer>
            </div>
        </main>
    );
}
