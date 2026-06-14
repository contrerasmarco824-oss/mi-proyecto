/*
  # Fix create_app_user para evitar tokens NULL en auth.users

  1. Cambios
    - La función `create_app_user` ahora inserta cadenas vacías ('') en
      todos los campos de tokens de auth.users (confirmation_token,
      recovery_token, email_change_token_new, email_change_token_current,
      email_change, phone_change, phone_change_token, reauthentication_token).
    - Esto es necesario porque GoTrue (Supabase Auth) falla silenciosamente
      al iniciar sesión si estos campos son NULL en vez de string vacío.

  2. Seguridad
    - Se mantiene SECURITY DEFINER con chequeo de admin.
*/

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

  v_username := lower(trim(p_username));
  IF v_username !~ '^[a-z0-9_.-]{2,30}$' THEN
    RAISE EXCEPTION 'Usuario inválido: usa solo letras, números, punto, guion o guion bajo (2-30 caracteres)';
  END IF;

  IF p_email IS NOT NULL AND position('@' in p_email) > 0 THEN
    v_email := lower(trim(p_email));
  ELSE
    v_email := v_username || '@rangos.app';
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN
    RAISE EXCEPTION 'Ya existe un usuario con ese email';
  END IF;
  IF EXISTS (SELECT 1 FROM public.app_users WHERE lower(username) = v_username) THEN
    RAISE EXCEPTION 'Ya existe un usuario con ese nombre';
  END IF;

  v_id := gen_random_uuid();

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    is_super_admin, is_sso_user, is_anonymous,
    confirmation_token, recovery_token, email_change_token_new,
    email_change_token_current, email_change,
    phone_change, phone_change_token, reauthentication_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_id, 'authenticated', 'authenticated',
    v_email, crypt(p_password, gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    false, false, false,
    '', '', '', '', '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, provider_id, user_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(), v_id::text, v_id,
    jsonb_build_object('sub', v_id::text, 'email', v_email),
    'email', now(), now(), now()
  );

  INSERT INTO public.user_roles (user_id, role) VALUES (v_id, p_role);
  INSERT INTO public.app_users (id, username, email, password, role)
  VALUES (v_id, v_username, v_email, p_password, p_role);

  RETURN v_id;
END;
$$;