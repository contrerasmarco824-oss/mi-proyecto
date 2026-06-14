/*
  # Permitir lectura pública de username/email en app_users

  1. Cambios
    - Agrega una política SELECT para usuarios anónimos que permite leer
      solamente las columnas (username, email) vía una vista segura.
    - Se crea la vista `public.app_users_login` con SELECT público para
      resolver username -> email en la pantalla de login.

  2. Seguridad
    - La vista expone únicamente username + email (no la contraseña ni el rol).
    - La tabla `app_users` mantiene su RLS original intacta.
*/

CREATE OR REPLACE VIEW public.app_users_login AS
SELECT username, email FROM public.app_users;

GRANT SELECT ON public.app_users_login TO anon, authenticated;