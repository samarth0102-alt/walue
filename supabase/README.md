# Database

`walue_schema.sql` is a snapshot of Walue's database on Supabase: tables, constraints, indexes, functions, row-level security policies and storage buckets.
It was exported from the live database, so it shows the current state rather than the history of changes.

Key ideas:

- **Row-level security is on for every table.** People can only read and write their own rows. Anything shared (friends, groups, shared pages) goes through `security definer` functions that check who's asking.
- **Locked pages** are encrypted on the device before they're saved; the database only stores the encrypted text.
- **Profile photos** sit in the private `walue-avatars` bucket; only you, your friends and people who sent you a request can see yours.

Muffled has no database of its own; its phone remote uses Supabase's live messages only.

`functions/walue-delete-account` is the server function behind **Delete account**: it removes the person's files (attachments, media, profile photos), then their login, and the database deletes every row of theirs with it.
