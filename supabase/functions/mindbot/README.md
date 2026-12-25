# MindBot Edge Function — Deploy Instructions

This function moves the Groq API key server-side so it never appears in client-side
JavaScript. The website already works today via a direct-call fallback in
`lib/chatbot.js`; deploying this function upgrades it to the secure path automatically
(no other code changes needed).

## Prerequisites

- [Supabase CLI](https://supabase.com/docs/guides/cli) installed
- Logged in: `supabase login`
- Project linked: `supabase link --project-ref ddavkrmebvyqytxgzcjj`

## Deploy steps

```bash
# 1. Store the Groq API key as a server-side secret (never exposed to the browser)
supabase secrets set GROQ_API_KEY=<YOUR_GROQ_API_KEY>

# 2. Deploy the function
supabase functions deploy mindbot
```

That's it. `lib/chatbot.js` already calls `supabase.functions.invoke('mindbot', ...)`
as its first choice and only falls back to the direct browser→Groq call if this
function isn't reachable — so there is no downtime during the switch.

## After confirming the Edge Function works

Once you've verified chat replies are coming through fine, you can (optionally) remove
`FALLBACK_GROQ_API_KEY` from `lib/chatbot.js` and revoke/rotate the key that's currently
embedded in the repo, since it's been publicly visible in the client bundle.
