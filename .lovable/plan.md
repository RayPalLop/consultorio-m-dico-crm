# CRM para Consultorio Médico

Sistema interno para varios médicos y personal administrativo, con inicio de sesión y datos guardados en Lovable Cloud. Interfaz en español, paleta Ocean Deep (#0c2340, #1a4a6e, #2d8a9e, #5cbdb9).

## Páginas
- **Inicio público** (/): presentación breve y botón "Iniciar sesión".
- **Acceso** (/auth): correo y contraseña.
- **Panel** (/dashboard): citas de hoy, pacientes nuevos, ingresos del mes, pagos pendientes.
- **Pacientes** (/pacientes): lista con búsqueda; ficha con datos personales, contacto, alergias, antecedentes, seguro.
- **Detalle del paciente** (/pacientes/:id): pestañas Datos, Historia clínica, Citas, Pagos.
- **Agenda** (/agenda): vista semanal/diaria por médico; crear, reprogramar y cambiar estado (programada, confirmada, atendida, cancelada).
- **Consultas** (dentro del paciente): motivo, signos vitales, diagnóstico, tratamiento, receta, notas.
- **Pagos** (/pagos): registro de cobros por cita/consulta, método (efectivo, tarjeta, transferencia), estado pagado/pendiente, recibo imprimible.
- **Equipo** (/equipo, solo admin): invitar usuarios y asignar rol.

## Roles
- **Admin**: todo, incluida gestión del equipo.
- **Médico**: pacientes, agenda, historia clínica (crear/editar sus consultas), ver pagos.
- **Recepción**: pacientes (datos básicos), agenda, pagos. No ve historia clínica.

## Detalles técnicos
- Activar Lovable Cloud; email/password auth.
- Tablas: profiles, user_roles (enum admin/medico/recepcion + has_role), patients, appointments (doctor_id, patient_id, starts_at, ends_at, status), consultations (patient_id, doctor_id, vitals jsonb, diagnosis, treatment, prescription), payments (patient_id, appointment_id, amount, method, status, paid_at).
- RLS por rol con has_role; consultations bloqueadas para recepción. GRANTs en cada tabla.
- Primer usuario registrado se vuelve admin automáticamente (trigger).
- Rutas protegidas bajo _authenticated, sidebar compartido, TanStack Query + server functions con requireSupabaseAuth.
- Tipografía: Sora (títulos) + Manrope (texto). Tests para reglas de permisos por rol.
