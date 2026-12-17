# PostCard

A wall post as a pinned card: votes on the left, then author identity, title, body, tags and actions. The same card is used on the batch, department and general walls.

- Title is required (17px, 600). Body truncates to 4 lines in feeds.
- A question shows the green "Question" label; once a reply is accepted, the feed shows "Answered".
- Accepted reply: `kc-card kc-accepted` with "Accepted answer" label in green.
- Own content shows no upvote button, only the count.
- Overflow menu (⋯) holds Edit, Delete (own) or Report (others).
