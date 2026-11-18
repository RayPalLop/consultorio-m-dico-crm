CREATE OR REPLACE FUNCTION public.prevent_overlapping_appointments()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status <> 'cancelada' AND EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.doctor_id = NEW.doctor_id AND a.id <> NEW.id AND a.status <> 'cancelada'
      AND a.starts_at < NEW.ends_at AND a.ends_at > NEW.starts_at
  ) THEN
    RAISE EXCEPTION 'El médico ya tiene una cita en ese horario';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER appointments_no_overlap BEFORE INSERT OR UPDATE ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.prevent_overlapping_appointments();