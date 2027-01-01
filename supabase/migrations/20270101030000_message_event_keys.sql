-- Chat API records idempotency keys on user messages.
-- RLS still restricts inserts to role='user' in a conversation owned by auth.uid().
grant insert (event_key) on public.messages to authenticated;
