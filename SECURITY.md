# Security Policy

## Supported Versions

Security updates are applied to the active `main` branch across both `client/` and `server/`.

## Security Design Highlights

- **HttpOnly Cookies**: `access_token` and `refresh_token` are issued as `HttpOnly`, `SameSite=Lax` cookies (and `Secure` in production HTTPS deployments).
- **Typed JWT Claims**: Signed using `JWT_SECRET` (HS256 via `jose`) with explicit `type: "access"` and `type: "refresh"` claims to prevent cross-token misuse.
- **Token Rotation & Reuse Detection**: Refresh tokens are stored hashed (`SHA-256`) in PostgreSQL and rotated on every refresh. Presenting a previously revoked refresh token revokes the user's active refresh token family and invalidates prior access tokens in Redis.
- **Password & Email Reset Hygiene**: Passwords are hashed with `bcryptjs` (cost factor 12). Password reset tokens are 32 random bytes stored as `SHA-256` hashes with a 30-minute expiry.
- **Transport & Rate Protection**: Fastify configures `@fastify/helmet`, strict origin-based `@fastify/cors`, and Redis-backed `@fastify/rate-limit` with tighter thresholds on auth endpoints.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately to the repository maintainers with:

1. A clear description of the vulnerability and affected component (`client/` or `server/`).
2. Steps to reproduce or a minimal proof of concept.
3. Any suggested remediation or impact assessment.

We will acknowledge receipt promptly and work with you to validate and patch the issue before public disclosure.
