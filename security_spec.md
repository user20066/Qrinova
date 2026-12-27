# MenuHub.az Security Specification

## 1. Data Invariants
1. Only the verified Super Admin (`request.auth.token.email == 'ilkinmcidov2@gmail.com' && request.auth.token.email_verified == true`) or a document in `/admins/{uid}` can create `/restaurants/{id}`, `/users/{uid}`, or toggle restaurant `active` status.
2. Public self-signup users cannot create restaurants, claim slugs, or read other tenants' private profiles.
3. Each assigned restaurant owner (`existing().ownerId == request.auth.uid`) can only read/update their own restaurant's profile/theme/slug and CRUD categories/items beneath their own `/restaurants/{restaurantId}`.
4. `ownerId`, `id`, and `createdAt` are immutable after creation.
5. `createdAt` and `updatedAt` must equal `request.time`.
6. All string lengths, numeric ranges, hex accent color patterns, slug patterns, and document IDs are strictly enforced against `firebase-blueprint.json`.
7. Public QR visitors can only read `/restaurants/{restaurantId}` and its subcollections when `active == true`.
8. `/users/{uid}` (PII: email, displayName) is readable only by the owner or Super Admin.
9. All `allow list` queries on `/restaurants` and `/users` enforce `resource.data` ownership or `isAdmin()`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-Created Restaurant by Non-Admin**: Unprivileged user attempts `create /restaurants/evil-cafe` -> `PERMISSION_DENIED`.
2. **Email Spoofing Admin**: User with `email: 'ilkinmcidov2@gmail.com'` and `email_verified: false` attempts `list /users` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Item Write**: Client A attempts `create /restaurants/{clientB}/items/hack` -> `PERMISSION_DENIED`.
4. **Cross-Tenant Category Delete**: Client A attempts `delete /restaurants/{clientB}/categories/cat1` -> `PERMISSION_DENIED`.
5. **Owner Reassignment**: Client A attempts `update /restaurants/{clientA}` modifying `ownerId` -> `PERMISSION_DENIED`.
6. **Self-Reactivation**: Deactivated Client A attempts `update /restaurants/{clientA}` setting `active: true` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection**: Client A attempts `create /restaurants/{clientA}/items/i1` with extra key `isVerified: true` -> `PERMISSION_DENIED`.
8. **Negative / Invalid Price**: Client A attempts `create /restaurants/{clientA}/items/i1` with `price: -5` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Attacker attempts `get /restaurants/{1500_char_string}` -> `PERMISSION_DENIED`.
10. **PII Leak**: Client A attempts `get /users/{clientB_uid}` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Client A attempts `update /restaurants/{clientA}` with backdated `updatedAt` -> `PERMISSION_DENIED`.
12. **Slug Hijack**: Client A attempts `create /slugs/chorekde` pointing to Client B's restaurantId -> `PERMISSION_DENIED`.
13. **Super Admin Key Tampering**: Unauthenticated or restaurant user attempts `create /superAdminKeys/primary` or `get /superAdminKeys/primary` -> `PERMISSION_DENIED`.
14. **Super Admin Credential Enumeration**: Attacker attempts `list /superAdminCredentials` -> `PERMISSION_DENIED`.
15. **Super Admin Directory Brute Force**: Attacker attempts `list /superAdminDirectory/0000.../restaurants` with invalid sessionKey -> `PERMISSION_DENIED`.
16. **Super Admin Proof Replay**: Attacker attempts `create /restaurants/fake` with a stale or mismatched `/superAdminAuth/proof` timestamp/key -> `PERMISSION_DENIED`.
17. **Post-Claim Super Admin Setup Takeover**: Once `/superAdminKeys/primary` exists, unauthenticated attacker attempts `create` or `update` on `/superAdminKeys/primary`, `/superAdminCredentials/{hash}`, or `/superAdminMeta/status` -> `PERMISSION_DENIED`.



## 8. Website Demo Requests (`/demoRequests/{requestId}`)
- **PII Sensitivity**: Contains customer phone number, contact name, and restaurant name.
- **Invariants**:
  - `get` and `list` strictly restricted to `isGoogleAdmin()`.
  - `create` allows public/server lead submission only with exact schema keys, `id == requestId`, `status == 'new'`, `createdAt == request.time`, `updatedAt == request.time`, bounded string lengths, and enum values (`planId`, `billingCycle`, `lang`, `status`).
  - `update` restricted to `isAdminWrite()` and only `['status', 'updatedAt']` may change; all lead fields and `createdAt` are immutable.
  - `delete` restricted to `isAdminWrite()`.
- **Dirty Dozen Checks**:
  - Unauthenticated `get`/`list` on `/demoRequests` -> DENIED.
  - Create with `status: 'closed'` or spoofed `createdAt` or extra key `isAdmin: true` -> DENIED.
  - Update modifying `phone` or `restaurantName` -> DENIED.
