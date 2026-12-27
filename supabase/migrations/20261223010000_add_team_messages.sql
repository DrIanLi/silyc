-- BusinessOS Beta 1.17.6: workspace-wide Team Messages.
-- Requires the private.businessos_is_member(uuid) helper from the established BusinessOS database baseline.

CREATE TABLE IF NOT EXISTS public.team_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sender_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS team_messages_org_created_idx
  ON public.team_messages (organization_id, created_at DESC);

ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.team_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.team_messages TO authenticated;

DROP POLICY IF EXISTS "Workspace members can read team messages" ON public.team_messages;
CREATE POLICY "Workspace members can read team messages"
  ON public.team_messages
  FOR SELECT
  TO authenticated
  USING (private.businessos_is_member(organization_id));

DROP POLICY IF EXISTS "Members can send their own team messages" ON public.team_messages;
CREATE POLICY "Members can send their own team messages"
  ON public.team_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_user_id = (select auth.uid())
    AND private.businessos_is_member(organization_id)
  );
