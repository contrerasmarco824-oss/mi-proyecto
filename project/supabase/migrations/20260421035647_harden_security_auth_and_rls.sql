/*
  # Endurecimiento de seguridad - Auth real + RLS restrictivo

  1. Cambios principales
    - Crea tabla `user_roles` para mapear auth.uid() -> rol ('admin' | 'caja')
    - Elimina TODAS las políticas que permitían acceso al rol `anon`
    - Agrega políticas sólo para `authenticated`
    - Tablas mayoristas: sólo accesibles por usuarios con rol admin
    - Crea función helper `is_admin()` para reusar en policies
    - Siembra dos usuarios en auth.users (Marco admin, Maria caja) con bcrypt
    - Inserta sus roles en user_roles

  2. Seguridad
    - Sin acceso anónimo. La anon key del frontend ya NO puede leer/escribir datos.
    - Todo requiere JWT válido de Supabase Auth
    - Mayorista gateado por rol admin a nivel de base de datos

  3. Credenciales sembradas (CAMBIARLAS después del primer login)
    - marco@rangos.app / 1234 (admin)
    - maria@rangos.app / 12345 (caja)
*/

-- Extensión para crypt()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Tabla de roles
CREATE TABLE IF NOT EXISTS user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'caja')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_roles self select" ON user_roles;
CREATE POLICY "user_roles self select"
  ON user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2) Helper para checar admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3) Eliminar políticas anon en todas las tablas de la app
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'products','movements','clients','sales','sale_items',
        'mayorista_clients','mayorista_products','mayorista_movements',
        'mayorista_sales','mayorista_sale_items','bank_accounts','bank_movements'
      )
      AND 'anon' = ANY(roles)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- 4) Eliminar políticas authenticated existentes para reemplazarlas por restrictivas
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'products','movements','clients','sales','sale_items',
        'mayorista_clients','mayorista_products','mayorista_movements',
        'mayorista_sales','mayorista_sale_items','bank_accounts','bank_movements'
      )
      AND 'authenticated' = ANY(roles)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- 5) Políticas nuevas: tablas principales accesibles por cualquier usuario autenticado
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['products','movements','clients','sales','sale_items']
  LOOP
    EXECUTE format('CREATE POLICY "auth read %I" ON public.%I FOR SELECT TO authenticated USING (true)', t, t);
    EXECUTE format('CREATE POLICY "auth insert %I" ON public.%I FOR INSERT TO authenticated WITH CHECK (true)', t, t);
    EXECUTE format('CREATE POLICY "auth update %I" ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true)', t, t);
    EXECUTE format('CREATE POLICY "auth delete %I" ON public.%I FOR DELETE TO authenticated USING (public.is_admin())', t, t);
  END LOOP;
END $$;

-- 6) Tablas mayoristas: sólo admin
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['mayorista_clients','mayorista_products','mayorista_movements','mayorista_sales','mayorista_sale_items']
  LOOP
    EXECUTE format('CREATE POLICY "admin read %I" ON public.%I FOR SELECT TO authenticated USING (public.is_admin())', t, t);
    EXECUTE format('CREATE POLICY "admin insert %I" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin())', t, t);
    EXECUTE format('CREATE POLICY "admin update %I" ON public.%I FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t, t);
    EXECUTE format('CREATE POLICY "admin delete %I" ON public.%I FOR DELETE TO authenticated USING (public.is_admin())', t, t);
  END LOOP;
END $$;

-- 7) bank_accounts / bank_movements: lectura autenticado, escritura sólo admin
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['bank_accounts','bank_movements']
  LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=t) THEN
      EXECUTE format('CREATE POLICY "auth read %I" ON public.%I FOR SELECT TO authenticated USING (true)', t, t);
      EXECUTE format('CREATE POLICY "admin insert %I" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin())', t, t);
      EXECUTE format('CREATE POLICY "admin update %I" ON public.%I FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t, t);
      EXECUTE format('CREATE POLICY "admin delete %I" ON public.%I FOR DELETE TO authenticated USING (public.is_admin())', t, t);
    END IF;
  END LOOP;
END $$;

-- 8) Sembrar usuarios iniciales en auth.users si no existen
DO $$
DECLARE
  marco_id uuid;
  maria_id uuid;
BEGIN
  SELECT id INTO marco_id FROM auth.users WHERE email = 'marco@rangos.app';
  IF marco_id IS NULL THEN
    marco_id := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      marco_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'marco@rangos.app', crypt('1234', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Marco"}'::jsonb,
      now(), now(), '', '', '', ''
    );
  END IF;

  SELECT id INTO maria_id FROM auth.users WHERE email = 'maria@rangos.app';
  IF maria_id IS NULL THEN
    maria_id := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      maria_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'maria@rangos.app', crypt('12345', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Maria"}'::jsonb,
      now(), now(), '', '', '', ''
    );
  END IF;

  INSERT INTO user_roles (user_id, role)
  VALUES (marco_id, 'admin')
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

  INSERT INTO user_roles (user_id, role)
  VALUES (maria_id, 'caja')
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;
END $$;
