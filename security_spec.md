# Folio Firestore Security Specification

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/users/{userId}` anchors every user's private workspace. No user can read, list, create, update, or delete another user's workspace, categories, or bookmarks.
- **No PII Leakage**: `/users/{userId}` stores only `ownerId`, `displayName`, `createdAt`, and `updatedAt` (no email, phone, or address) and is strictly restricted to `isOwner(userId)`.
- **Category Ownership**: Every document in `/users/{userId}/categories/{categoryId}` belongs strictly to `userId`, requires `ownerId == request.auth.uid`, and requires the parent `/users/{userId}` workspace to exist (`existsAfter`).
- **Bookmark Referential Integrity**: Every document in `/users/{userId}/bookmarks/{bookmarkId}` must reference an existing category via `categoryId` (`existsAfter(/databases/$(database)/documents/users/$(userId)/categories/$(incoming().categoryId))`).
- **Strict Verification & Temporal Integrity**: All writes require `request.auth.token.email_verified == true`, exact server timestamps (`request.time`), immutable `ownerId` and `createdAt`, bounded strings/arrays, and action-scoped `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoof**: Authenticated user with `email_verified: false` attempts to create a category at `/users/{uid}/categories/cat_1`.
2. **Cross-Tenant Read/List**: User B attempts `get` or `list` on `/users/{userA}/bookmarks`.
3. **Identity Spoofing on Create**: User A attempts to create a bookmark in `/users/{userA}/bookmarks/bm_1` with `ownerId: "userB"`.
4. **Orphaned Bookmark (Missing Category)**: User A attempts to create a bookmark referencing `categoryId: "nonexistent_cat"`.
5. **Shadow / Ghost Field Injection on Create**: User A creates a category with an extra unallowed key `{ ..., isAdmin: true }`.
6. **Shadow Field Injection on Update**: User A updates a bookmark and sneaks `{ ..., role: "superadmin" }`.
7. **Immutable Field Tampering**: User A attempts to alter `ownerId` or `createdAt` during a bookmark update.
8. **Client-Forged Timestamp**: User A attempts to create a category with a client-supplied `createdAt` timestamp instead of `request.time`.
9. **ID Poisoning**: User A attempts to create a bookmark at `/users/{userA}/bookmarks/invalid$id!with.bad.chars` or a 200-char ID.
10. **Denial-of-Wallet Oversized String**: User A attempts to write a 10,000-character `note` or 3,000-character `url`.
11. **Unbounded / Malformed Tag Array**: User A attempts to write 15 tags (`tags.size() > 10`) or a non-string first element (`tags: [123]`).
12. **Protocol Injection URL**: User A attempts to save `url: "javascript:alert(1)"` failing `^https?://.+`.
