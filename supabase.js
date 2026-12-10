
import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Replace these with your Supabase project details
const SUPABASE_URL = "https://grrrhgcubfpivjwgvngs.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_WCh0SsfqW8vYtlaGdJUgtA_MkQvQFqr";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// Display messages throughout the website
export function showMessage(message, type = "success") {
  let toast = document.getElementById("toast-message");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast-message";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.style.display = "block";

  clearTimeout(window.toastTimer);

  window.toastTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}
