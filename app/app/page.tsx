// import {redirect} from "next/navigation";
// import {createClient} from "@/lib/supabase/server";
// import {Suspense} from "react";
import Link from "next/link";

export default function ProtectedPage() {
    return (
        <div className="flex-1 w-full flex flex-col gap-12">

            <div>
                <h1 className='text-3xl font-bold mb-2 font-serif'>Good day Worldbuilder.</h1>

                <p className="text-sm text-marshland-100">
                    This is your dashboard.
                </p>
            </div>

            <div>
                <div className='flex flex-row justify-between items-center'>
                    <h2 className='text-xl font-bold mb-2 font-serif'>Your Worlds</h2>
                    <Link
                        className='bg-caper-200 hover:bg-caper-200/50 text-marshland-700 rounded text-sm font-bold transition duration-100 p-2 cursor-pointer'
                        href='/app/maps'>
                        Create new world
                    </Link>
                </div>
            </div>

        </div>
    );
}