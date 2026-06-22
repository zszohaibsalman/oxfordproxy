CREATE TABLE public.phase_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_application_id UUID NOT NULL REFERENCES public.agent_applications(id) ON DELETE CASCADE,
  phase_identifier TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('admin','agent')),
  sender_user_id UUID,
  message_text TEXT NOT NULL CHECK (char_length(message_text) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX phase_notes_app_phase_idx ON public.phase_notes(agent_application_id, phase_identifier, created_at);

GRANT SELECT, INSERT ON public.phase_notes TO authenticated;
GRANT ALL ON public.phase_notes TO service_role;

ALTER TABLE public.phase_notes ENABLE ROW LEVEL SECURITY;

-- Admins can read & write all notes
CREATE POLICY "Admins can read all phase notes"
  ON public.phase_notes FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert phase notes"
  ON public.phase_notes FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND sender_role = 'admin'
    AND sender_user_id = auth.uid()
  );

-- Agents can read & write notes only on their own application
CREATE POLICY "Agents can read their own phase notes"
  ON public.phase_notes FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.agent_applications a
      WHERE a.id = phase_notes.agent_application_id
        AND a.user_id = auth.uid()
    )
  );

CREATE POLICY "Agents can insert notes on their own application"
  ON public.phase_notes FOR INSERT TO authenticated
  WITH CHECK (
    sender_role = 'agent'
    AND sender_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.agent_applications a
      WHERE a.id = phase_notes.agent_application_id
        AND a.user_id = auth.uid()
    )
  );