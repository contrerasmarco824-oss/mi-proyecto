/*
  # Funciones RPC para gestión de usuarios (SECURITY DEFINER)

  1. Funciones
    - `create_app_user(username, email, password, role)` — crea un usuario
      en `auth.users` y registra su rol en `user_roles` + `app_users`.
    - `update_app_user(id, username, password, role)` — actualiza cualquier
      combinación de esos campos, incluyendo la clave en Auth.
    - `delete_app_user(id)` — elimina el usuario de todas las tablas.
    - `list_app_users()` — devuelve la lista completa con username/email/
      password/role/created_at.

  2. Seguridad
    - Todas las funciones validan que el invocador (auth.uid()) tenga
      rol 'admin' en `public.user_roles`. Si no, lanzan excepción.
    - `SECURITY DEFINER` con `search_path = public, auth, extensions`.
    - La extensión `pgcrypto` se usa para hashear las claves (bcrypt).

  3. Notas
    - Se marcan los usuarios como confirmados (email_confirmed_at = now())
      para que puedan iniciar sesión de inmediato sin verificación de mail.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.list_app_users()
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  password text,
  role text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Solo administradores';
  END IF;
  RETURN QUERY
    SELECT a.id, a.username, a.email, a.password, a.role, a.created_at
    FROM public.app_users a
    ORDER BY a.role ASC, a.username ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_app_user(
  p_username text,
  p_email text,
  p_password text,
  p_role text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_id uuid;
  v_email text;
  v_username text;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Solo administradores';
  END IF;

  IF coalesce(p_password, '') = '' OR length(p_password) < 4 THEN
    RAISE EXCEPTION 'La clave debe tener al menos 4 caracteres';
  END IF;
  IF p_role NOT IN ('admin', 'caja') THEN
    RAISE EXCEPTION 'Rol inválido';
  END IF;

  v_email := lower(trim(p_email));
  v_username := lower(trim(p_username));

  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN
    RAISE EXCEPTION 'Ya existe un usuario con ese email';
  END IF;
  IF EXISTS (SELECT 1 FROM public.app_users WHERE lower(username) = v_username) THEN
    RAISE EXCEPTION 'Ya existe un usuario con ese nombre';
  END IF;

  v_id := gen_random_uuid();

  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    is_sso_user
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_id,
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_password, gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    false,
    false
  );

  INSERT INTO auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_id::text,
    v_id,
    jsonb_build_object('sub', v_id::text, 'email', v_email),
    'email',
    now(),
    now(),
    now()
  );

  INSERT INTO public.user_roles (user_id, role) VALUES (v_id, p_role);
  INSERT INTO public.app_users (id, username, email, password, role)
  VALUES (v_id, v_username, v_email, p_password, p_role);

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_app_user(
  p_id uuid,
  p_username text,
  p_password text,
  p_role text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Solo administradores';
  END IF;

  IF p_password IS NOT NULL AND p_password <> '' THEN
    IF length(p_password) < 4 THEN
      RAISE EXCEPTION 'La clave debe tener al menos 4 caracteres';
    END IF;
    UPDATE auth.users
      SET encrypted_password = crypt(p_password, gen_salt('bf')),
          updated_at = now()
      WHERE id = p_id;
    UPDATE public.app_users SET password = p_password, updated_at = now() WHERE id = p_id;
  END IF;

  IF p_username IS NOT NULL AND p_username <> '' THEN
    UPDATE public.app_users SET username = lower(trim(p_username)), updated_at = now() WHERE id = p_id;
  END IF;

  IF p_role IS NOT NULL AND p_role <> '' THEN
    IF p_role NOT IN ('admin', 'caja') THEN
      RAISE EXCEPTION 'Rol inválido';
    END IF;
    UPDATE public.user_roles SET role = p_role WHERE user_id = p_id;
    UPDATE public.app_users SET role = p_role, updated_at = now() WHERE id = p_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_app_user(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Solo administradores';
  END IF;
  IF p_id = auth.uid() THEN
    RAISE EXCEPTION 'No puedes eliminar tu propia cuenta';
  END IF;

  DELETE FROM public.app_users WHERE id = p_id;
  DELETE FROM public.user_roles WHERE user_id = p_id;
  DELETE FROM auth.identities WHERE user_id = p_id;
  DELETE FROM auth.users WHERE id = p_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_app_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_app_user(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_app_user(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_app_user(uuid) TO authenticated;