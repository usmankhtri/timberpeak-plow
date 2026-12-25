# Timberpeak Plow — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Zero PII**: Neither `players`, `usernames`, nor `leaderboard` stores emails, phone numbers, or addresses.
2. **Unique Username Guarantee**: A player can claim `/usernames/{usernameLower}` only if that document does not already exist, matches `^[a-z0-9_]{3,16}$`, and sets `uid == request.auth.uid`.
3. **Owner-only profiles** — Only the UID owner can access `/players/{uid}`. Writes accept anonymous Firebase sessions or existing verified owners. The rules block list queries on `players` and `usernames`. A [transaction](https://firebase.google.com/docs/firestore/manage-data/transactions) creates the claim with its matching profile and public score. A rename releases the previous name in the same commit.
4. **Leaderboard Integrity**: `/leaderboard/{uid}` documents must belong to `request.auth.uid`, match an active `/usernames/{usernameLower}` claim owned by the same UID (verified via `getAfter`), set `isPublic == true`, and keep numeric fields within bounded non-negative ranges.
5. **Immutable Identity & Server Timestamps**: `ownerId`, `uid`, and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads (Must All Be Denied)
1. Unauthenticated write to `/players/abc` -> DENIED
2. User A reading/updating `/players/userB` -> DENIED
3. User A creating `/usernames/taken_name` with `uid: "userB"` -> DENIED
4. Username shorter than 3 chars (`"ab"`) or containing spaces/symbols (`"a b!"`) -> DENIED
5. Shadow ghost field injection (`{ ..., isAdmin: true }`) on `players`, `usernames`, or `leaderboard` -> DENIED
6. Mutating immutable `ownerId` or `createdAt` on `/players/{uid}` -> DENIED
7. Spoofed client timestamp (`updatedAt: "2099-01-01T00:00:00Z"`) instead of `request.time` -> DENIED
8. Negative or absurd numeric poisoning (`cash: -500`, `rebirths: 9999999`) -> DENIED
9. Oversized ID path poisoning (`/{id}` > 128 chars or containing special characters) -> DENIED
10. Non-anonymous, unverified email write (`request.auth.token.email_verified == false`) -> DENIED
11. Listing `/players` or `/usernames` collections to scrape users -> DENIED
12. Creating `/leaderboard/{uid}` without a matching `/usernames/{usernameLower}` owned by `uid` -> DENIED
