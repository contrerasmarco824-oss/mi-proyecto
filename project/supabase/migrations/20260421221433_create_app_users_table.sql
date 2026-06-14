/*
  # Create app_users table for admin-managed credentials

  1. New Tables
    - `app_users`
      - `id` (uuid, primary key, references auth.users.id on delete cascade)
      - `username` (text, unique) - login username (e.g. marco, maria)
      - `email` (text, unique) - email used for auth
      - `password` (text) - plaintext copy visible to admin
      - `role` (text) - admin | caja
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  2. Security
    - Enable RLS
    - Only admins (user_roles.role = 'admin') can SELECT / INSERT / UPDATE / DELETE
*/

CREATE TABLE IF NOT EXISTS public.app_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  password text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'caja',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view app users" ON public.app_users;
CREATE POLICY "Admins can view app users"
  ON public.app_users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can insert app users" ON public.app_users;
CREATE POLICY "Admins can insert app users"
  ON public.app_users FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can update app users" ON public.app_users;
CREATE POLICY "Admins can update app users"
  ON public.app_users FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can delete app users" ON public.app_users;
CREATE POLICY "Admins can delete app users"
  ON public.app_users FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

INSERT INTO public.app_users (id, username, email, password, role)
SELECT u.id, split_part(u.email,'@',1), u.email, '', ur.role
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
ON CONFLICT (id) DO NOTHING;
