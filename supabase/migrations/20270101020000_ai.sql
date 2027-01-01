-- Server memakai secret/service role untuk menulis balasan Chisa.
grant select, insert, update, delete on public.profiles, public.conversations, public.messages to service_role;
