import { pageMeta } from "@/lib/page-meta";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Stethoscope } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: pageMeta("Iniciar sesión — Clínica CRM", "Accede al CRM de tu consultorio médico."),
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function forgot() {
    if (!email) { toast.error("Escribe tu correo primero."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error("No se pudo enviar el correo.");
    else toast.success("Te enviamos un enlace para cambiar la contraseña.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) { toast.error("Correo o contraseña incorrectos"); return; }
      navigate({ to: "/dashboard" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
      });
      setLoading(false);
      if (error) { toast.error(error.message); return; }
      if (data.session) navigate({ to: "/dashboard" });
      else {
        toast.success("Revisa tu correo para confirmar la cuenta.");
        setMode("in");
      }
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex bg-hero text-primary-foreground p-12 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
          <Stethoscope className="h-6 w-6" /> Clínica CRM
        </Link>
        <p className="font-display text-3xl leading-snug max-w-md">
          Menos papeleo, más tiempo para tus pacientes.
        </p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <Link to="/" className="lg:hidden flex items-center gap-2 font-display font-semibold"><Stethoscope className="h-5 w-5 text-accent" /> Clínica CRM</Link>
          <div>
            <h1 className="text-2xl font-semibold">{mode === "in" ? "Iniciar sesión" : "Crear cuenta"}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "in" ? "Bienvenido de nuevo." : "El primer usuario será administrador."}
            </p>
          </div>
          {mode === "up" && (
            <div className="space-y-2">
              <Label htmlFor="name">Nombre completo</Label>
              <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Correo</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Procesando…" : mode === "in" ? "Entrar" : "Registrarme"}
          </Button>
          {mode === "in" && (
            <Button variant="link" type="button" className="w-full h-auto text-sm" onClick={forgot}>¿Olvidaste tu contraseña?</Button>
          )}
          <Button variant="link" type="button" className="w-full h-auto whitespace-normal text-sm" onClick={() => setMode(mode === "in" ? "up" : "in")}>
            {mode === "in" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Inicia sesión"}
          </Button>
        </form>
      </div>
    </div>
  );
}
