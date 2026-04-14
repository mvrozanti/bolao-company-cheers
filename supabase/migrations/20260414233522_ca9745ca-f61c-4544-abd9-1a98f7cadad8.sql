-- ========== ENABLE RLS ==========

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scoring_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rankings_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_branding ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ========== USER_ROLES ==========
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admin global manages roles" ON public.user_roles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));

-- ========== COMPANIES ==========
CREATE POLICY "Admin global full access companies" ON public.companies
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Users see own company" ON public.companies
  FOR SELECT TO authenticated
  USING (id = public.get_user_company_id(auth.uid()));

-- ========== COMPANY_USERS ==========
CREATE POLICY "Admin global full access company_users" ON public.company_users
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Users see own company users" ON public.company_users
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()));
CREATE POLICY "Admin company manages own users" ON public.company_users
  FOR ALL TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));

-- ========== PARTICIPANTS ==========
CREATE POLICY "Admin global full access participants" ON public.participants
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Company users see own participants" ON public.participants
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()));
CREATE POLICY "Admin company inserts participants" ON public.participants
  FOR INSERT TO authenticated
  WITH CHECK (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));
CREATE POLICY "Admin company updates participants" ON public.participants
  FOR UPDATE TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));
CREATE POLICY "Admin company deletes participants" ON public.participants
  FOR DELETE TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));

-- ========== TOURNAMENTS ==========
CREATE POLICY "All read tournaments" ON public.tournaments
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin global manages tournaments" ON public.tournaments
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));

-- ========== ROUNDS ==========
CREATE POLICY "All read rounds" ON public.rounds
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin global manages rounds" ON public.rounds
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));

-- ========== MATCHES ==========
CREATE POLICY "All read matches" ON public.matches
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin global manages matches" ON public.matches
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));

-- ========== PREDICTIONS ==========
CREATE POLICY "Admin global full access predictions" ON public.predictions
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Company users see own predictions" ON public.predictions
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()));
CREATE POLICY "Users insert own predictions" ON public.predictions
  FOR INSERT TO authenticated
  WITH CHECK (company_id = public.get_user_company_id(auth.uid()));
CREATE POLICY "Users update unlocked predictions" ON public.predictions
  FOR UPDATE TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND locked_at IS NULL);

-- ========== SCORING_RULES ==========
CREATE POLICY "Admin global full access scoring" ON public.scoring_rules
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Company users read scoring" ON public.scoring_rules
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()));
CREATE POLICY "Admin company manages scoring" ON public.scoring_rules
  FOR ALL TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));

-- ========== RANKINGS_CACHE ==========
CREATE POLICY "Admin global full access rankings" ON public.rankings_cache
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Company users read rankings" ON public.rankings_cache
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()));

-- ========== COMPANY_BRANDING ==========
CREATE POLICY "Admin global full access branding" ON public.company_branding
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Company users read branding" ON public.company_branding
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()));
CREATE POLICY "Admin company manages branding" ON public.company_branding
  FOR ALL TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));

-- ========== AUDIT_LOGS ==========
CREATE POLICY "Admin global full access audit" ON public.audit_logs
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_global'));
CREATE POLICY "Admin company reads own audit" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (company_id = public.get_user_company_id(auth.uid()) AND public.has_role(auth.uid(), 'admin_company'));
