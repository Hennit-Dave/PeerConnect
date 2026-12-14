-- PRD §12. Implements R-12, N-05, L-12; DB-02, DB-04, DB-05, DB-06.
--
-- A person can undo their own block. Nobody else can, and the blocked person is never told: a
-- delete that matches no row looks the same whether or not a block exists.
--
-- L-13 re-verified: this migration does not touch the table, so UNIQUE (blocker_id, blocked_id)
-- stays, and blocks.test.sql still proves it. There is still no UPDATE right.

grant delete on public.blocks to authenticated;

create policy blocks_delete_blocker on public.blocks
  for delete to authenticated
  using (private.is_active_user() and blocker_id = (select auth.uid()));
