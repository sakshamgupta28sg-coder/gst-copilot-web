// Auth is active only when a real Clerk publishable key is present
// A real key looks like: pk_test_<long_base64> or pk_live_<long_base64>
export const AUTH_ENABLED =
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.length > 30 &&
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("placeholder");
