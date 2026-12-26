import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Suspense } from "react";

async function UserDetails() {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims) {
        redirect("/auth/login");
    }

    return JSON.stringify(data.claims, null, 2);
}

export default function UserPage() {
    return (
        <div className="flex-1 w-full flex flex-col gap-12">
            <div>TEST</div>
            <Suspense fallback={<div>Loading user details...</div>}>
                <UserDetails />
            </Suspense>
        </div>
    );
}