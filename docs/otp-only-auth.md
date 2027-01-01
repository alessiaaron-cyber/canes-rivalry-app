# Canes Rivalry email sign-in

The migration installs an inactive PostgreSQL function. Enforcement starts only when Supabase Auth invokes it as the Custom Access Token Hook. The reset email is a separate Dashboard change. Keep both settings under review when upgrading Auth.

## Emergency rollback

1. In Supabase Dashboard → Authentication → Hooks, disable the Custom Access Token Hook and save. If only removal is offered, remove the hook binding after confirming the selected hook. Leave the SQL function installed. Verify the Dashboard shows no active binding. Password access may resume immediately.
2. If email behavior also needs reverting, restore the previous Reset Password subject and HTML saved before deployment. This restores recovery links. Leave the Magic Link template and security notifications alone.
3. With user authorization, check fresh email sign-in, automatic refresh and Realtime reconnection. A session lost during a failed refresh may need fresh sign-in. Monitor Auth errors and job results. Rollback cannot recall already issued tokens or emails. Investigate before reactivation.

## Security boundary

The function allows otp and token_refresh events only with a matching subject, authenticated role, explicit non-anonymous flag, nonempty email, no populated phone and exactly one OTP authentication method with a numeric timestamp. It returns accepted claims unchanged. Other events get a generic 403. No application tables are read. Approved membership, admin rights and RLS remain independent checks.

Supabase can label recovery and magic-link verification as OTP. A valid email code can work across verification routes. This design blocks password grants and password-originated renewal, but cannot prove manual code entry or which endpoint handled it. The informational template removes the normal reset email credential. It leaves recovery requests enabled. A reset can invalidate an outstanding code. After the cooldown, request a new code and use the latest email.

Existing JWTs can remain usable until expiry. Changing a password or enabling this hook does not guarantee immediate revocation. Leave accounts and hashes intact. Reassess before enabling phones, MFA or new providers, or if Auth changes its claims. Unexpected claim shapes can lock out both administrators.

## Before deployment

- Obtain separate approvals for the main commit, database deployment, email change, hook activation, production account testing and release. Check for automatic deployment workflows before committing. Keep production changes outside active games.
- Confirm the project, hosted Auth compatibility, Dashboard recovery access, available disable or removal control, no existing hook conflict, correct Site URL, permitted redirects and all providers. Keep only email enabled, registration and anonymous access off, OTP-only Magic Link body unchanged and audit controls intact. Record the actual JWT lifetime and email cooldown privately.
- Recheck aggregate session methods and the two active approved administrators. Stop on missing, mixed or non-OTP history and plan targeted containment. Do not sign everyone out. Allow the full prior JWT lifetime plus clock skew after enforcement before claiming outstanding access has expired. Check long-lived connections separately.
- Check the migration history and that canes_auth is unused and outside the exposed API schemas. Apply only the reviewed migration once. Do not replay unrelated migrations. Verify the function is invoker-security with an empty search path. Confirm supabase_auth_admin has schema usage and function execution and anon and authenticated lack execution. Check again after Dashboard configuration. Do not expose the schema to make the hook selectable.
- Keep existing RLS policies, grants on application objects, PWA assets, caches and versions unchanged. Never log hook inputs, credentials, email contents or session tokens.

## Dashboard changes

Save the previous Reset Password template privately. Under Authentication → Emails → Templates → Reset Password use the subject **Canes Rivalry — Password Reset Request** and this body.

```html
<h2>Canes Rivalry</h2>
<p>A password reset was requested for your account.</p>
<p>Canes Rivalry uses passwordless authentication. Please open the app and request a one-time sign-in code to access your account.</p>
<p>If you did not request a password reset, you can safely ignore this email.</p>
```

Confirm the hosted editor accepts and retains the body without a code or link. Stop if it rejects the template or restores a default. Account for any previously sent links through their expiry. Check provider settings again before activation.

Under Authentication → Hooks → Add hook → Custom Access Token, choose Postgres and canes_auth.otp_only. Treat saving as activation. Stop if the function is unavailable or controls differ unexpectedly. Confirm binding and monitor for errors immediately.

## Verification and evidence

Local Auth v2.200.0, PostgreSQL 17 and supabase-js 2.121.0 used synthetic identities. Correct password and password renewal returned 403. Existing and fresh OTP sessions refreshed. An old password JWT still worked at the user endpoint. The SDK restored a session from shared memory and forwarded automatic renewal to its Realtime client. Two cycles across enabled and disabled instances preserved OTP renewal. Recovery interrupted a pending code but a new code worked. All 77 SQL cases passed. The local benchmark averaged about 0.038 ms per evaluation including input construction.

The sample RLS test, SDK handoff and alternating Auth instances do not establish production policy behavior, live channel delivery or Dashboard propagation. Before deployment, repeat against equivalent hosted versions in isolation where available. Check rejected login, malformed claims, recovery, expiry, actual policy equivalents, Realtime delivery across refresh and rollback. Use synthetic accounts only.

After activation and explicit account-test approval, check both existing sessions before fresh OTP sign-in on separate devices or browser contexts. Verify unchanged user IDs, approved membership, admin controls, profiles, preferences, picks, scores and history. Check foreground renewal, resume after suspension, Realtime delivery and reconnection. Observe scheduled sync and notification jobs without forcing game changes. Roll back promptly for legitimate login or renewal failure. If password access unexpectedly succeeds, pause rollout and contain the incident.

During the next game verify live updates, spoiler delays, push delivery, finalization, scoring and history. Compare deployed SQL, permissions and Dashboard settings against the reviewed commit before proposing a patch release.

[Hook contract](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook) · [Sessions](https://supabase.com/docs/guides/auth/sessions) · [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless)
