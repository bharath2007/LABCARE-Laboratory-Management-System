
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Your Supabase project credentials
const SUPABASE_URL = "https://grrrhgcubfpivjwgvngs.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_WCh0SsfqW8vYtlaGdJUgtA_MkQvQFqr";

// Create Supabase client
export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// Display success and error messages
export function showMessage(message, type = "success") {
    let toast = document.querySelector(".toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.className = "toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.className = type === "error" ? "toast error" : "toast";
    toast.style.display = "block";

    setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
}
