-- Tornar get_user_company_id resiliente: cair em participants se não achar em company_users.
-- Isso garante que o feed funcione para QUALQUER usuário autenticado vinculado à empresa,
-- seja via company_users (RH/admin) ou apenas via participants.
CREATE OR REPLACE FUNCTION public.get_user_company_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT company_id FROM (
    SELECT company_id, 1 AS pri FROM public.company_users WHERE user_id = _user_id
    UNION ALL
    SELECT company_id, 2 AS pri FROM public.participants WHERE user_id = _user_id AND active = true
  ) t
  ORDER BY pri
  LIMIT 1;
$function$;