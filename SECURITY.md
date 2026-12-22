# Security Policy

## Supported Versions

Security updates are applied to the active `main` branch across both `client/` and `server/`.

## Security Design Highlights

- **HttpOnly Cookies**: `access_token` and `refresh_token` are issued as `HttpOnly`, `SameSite=Lax` cookies (`Secure` enforced in HTTPS and `SameSite=None` modes).
- **Typed JWT Claims & Secret Strength**: Signed using `JWT_SECRET` (HS256 via `jose`) with explicit `type: "access"` and `type: "refresh"` JWT claims, live database status/role verification on protected requests, and production enforcement rejecting secrets under 32 characters or placeholders.
- **Session Token Rotation, Limit & Reuse Detection**: Users are capped at 3 active sessions in PostgreSQL (`Session`), hashed with SHA-256 and compared via `crypto.timingSafeEqual`. Refresh reuse or admin status changes delete/revoke sessions and invalidate active access tokens in Redis (`revokedBefore`).
- **Isolated `Account` Secrets & OTP Lockout**: Authentication secrets (`password`, `mustChangePassword`, `otp`, `otpExpiresIn`, `resetToken`, `resetTokenExpiry`) live exclusively in the 1-to-1 `Account` model. OTP verification enforces a 5-attempt lockout before invalidating the active OTP, and `login()` executes constant-time dummy `bcryptjs` checks when an email is not found.
- **Transport, Header & Log Protection**: Fastify enforces `@fastify/helmet`, strict origin-allowlist `@fastify/cors` (blocking `*` with credentials), a 256 KB JSON `bodyLimit`, Pino secret redaction (`cookie`, `authorization`, `set-cookie`), and production Swagger UI gating; Next.js sets strict CSP (`frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `poweredByHeader: false`, and strips spoofed proxy headers (`x-refreshed-access-token`, `x-user-*`).

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately to the repository maintainers with:

1. A clear description of the vulnerability and affected component (`client/` or `server/`).
2. Steps to reproduce or a minimal proof of concept.
3. Any suggested remediation or impact assessment.

We will acknowledge receipt promptly and work with you to validate and patch the issue before public disclosure.
