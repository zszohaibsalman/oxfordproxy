
CREATE TRIGGER trg_generate_agent_ref
  BEFORE INSERT ON public.agent_students
  FOR EACH ROW
  WHEN (NEW.reference_number IS NULL)
  EXECUTE FUNCTION public.generate_agent_ref();
