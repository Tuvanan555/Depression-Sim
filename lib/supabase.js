import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

const SUPABASE_URL = 'https://ddavkrmebvyqytxgzcjj.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkYXZrcm1lYnZ5cXl0eGd6Y2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2ODkwMjMsImV4cCI6MjA5NzI2NTAyM30.rubOBBQT-9XvKhWoutVG-3ctR-zaoO0J34y6tpcyQaY'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  }
})
