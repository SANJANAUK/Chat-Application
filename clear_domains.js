// clear-domains.js
import { createClient } from "@supabase/supabase-js";
const ADMIN_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzZWJrYXhpaHF3anNoZWJrZmRnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NDMwMjAxMCwiZXhwIjoyMDY5ODc4MDEwfQ.pjy0fC_wTModOUzs0fIvGHYyrDnDnV-_ox-OI3UCTrE";
const URL       = "https://ysebkaxihqwjshebkfdg.supabase.co";

async function clearDomains() {
  const res = await fetch(`${URL}/auth/v1/admin/settings`, {
    method: "PUT",
    headers: {
      "apikey": ADMIN_KEY,
      "Authorization": `Bearer ${ADMIN_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ allowed_email_sign_up_domains: [] }),
  });

  const data = await res.json();
  console.log(data);
}

clearDomains();
