# Specification

## Summary
**Goal:** Enable WhatsApp-like unlimited chat scrolling with auto-scroll behavior and paginated loading so users can access full message history without a fixed cap.

**Planned changes:**
- Update the chat layout so the message list becomes a scrollable region when it overflows, while keeping the header and message composer fixed/visible.
- Implement WhatsApp-like auto-scroll: scroll to the newest message only when the user is at/near the bottom; do not force-scroll when the user has scrolled up.
- Replace the current fixed frontend fetch cap (e.g., limit 100) with paginated/infinite loading: load the most recent messages first and fetch older messages on demand (e.g., when scrolled to the top).
- Add a backend query method optimized for “latest-first” pagination (fetch last N, then older pages) while keeping the existing `fetchMessages(passcode, offset, limit)` behavior unchanged and preserving current unauthorized handling.

**User-visible outcome:** Users can chat continuously with a WhatsApp-like experience: the chat history scrolls without breaking the header/composer, new messages auto-scroll only when appropriate, and older messages remain accessible via pagination.
