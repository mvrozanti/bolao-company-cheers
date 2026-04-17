import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  Trophy, Users, Target, BarChart3, Shield, Palette, ArrowRight,
  Building2, Zap, TrendingUp, Medal, Gamepad2, Star, ChevronUp,
  ChevronDown, Minus, Crown, Sparkles, Globe, LayoutDashboard,
  UserCheck, Flame
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRef, useEffect, useState, useCallback } from "react";

/* ─── Animated counter hook ─── */
function useCountUp(end: number, duration = 2000) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = end / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setValue(end); clearInterval(timer); }
      else setValue(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [inView, end, duration]);

  return { ref, value };
}

/* ─── Section wrapper ─── */
const Section = ({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) => (
  <section id={id} className={`py-20 md:py-28 ${className}`}>{children}</section>
);

/* ─── Fade-in wrapper ─── */
const FadeIn = ({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-40px" }}
    transition={{ duration: 0.6, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
    className={className}
  >
    {children}
  </motion.div>
);

/* ─── Demo ranking data ─── */
const rankingData = [
  { pos: 1, name: "João Silva", role: "Analista Financeiro", pts: 125, change: 2, medal: "🥇" },
  { pos: 2, name: "Maria Souza", role: "Recursos Humanos", pts: 120, change: -1, medal: "🥈" },
  { pos: 3, name: "Carlos Lima", role: "Diretor Comercial", pts: 118, change: 0, medal: "🥉" },
  { pos: 4, name: "Ana Oliveira", role: "Marketing", pts: 112, change: 3, medal: "" },
  { pos: 5, name: "Pedro Santos", role: "Engenharia", pts: 108, change: -2, medal: "" },
];

/* ─── Features data ─── */
const features = [
  { icon: BarChart3, title: "Ranking em tempo real", desc: "Acompanhe quem lidera o bolão com atualizações instantâneas após cada jogo." },
  { icon: Target, title: "Palpites por rodada", desc: "Interface intuitiva para registrar palpites antes de cada rodada começar." },
  { icon: Building2, title: "Ranking por empresa", desc: "Cada empresa possui seu próprio ranking isolado e personalizado." },
  { icon: Globe, title: "Multiempresa", desc: "Gerencie múltiplas empresas em uma única plataforma com total isolamento.", highlight: true },
  { icon: LayoutDashboard, title: "Dashboard administrativo", desc: "Painel completo para RH gerenciar participantes, regras e resultados." },
  { icon: Users, title: "Engajamento entre funcionários", desc: "Feed de atividade, reações e comentários que conectam sua equipe." },
];

/* ─── Multi-company demo data ─── */
const companies = [
  { name: "TechCorp", color: "#0B3D2E", leader: "João S.", pts: 125, members: 87 },
  { name: "StartupX", color: "#1E40AF", leader: "Ana M.", pts: 142, members: 34 },
  { name: "GlobalBank", color: "#7C2D12", leader: "Pedro R.", pts: 98, members: 210 },
];

const Landing = () => {
  const stat1 = useCountUp(100);
  const stat2 = useCountUp(50000, 2500);
  const stat3 = useCountUp(10000, 2500);

  return (
    <div className="min-h-screen bg-[#FAFBFC] overflow-x-hidden">
      {/* ─── HEADER ─── */}
      <header className="fixed top-0 w-full z-50 backdrop-blur-xl bg-white/70 border-b border-gray-100">
        <div className="max-w-7xl mx-auto flex items-center justify-between py-3.5 px-4 md:px-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B3D2E] flex items-center justify-center">
              <Trophy className="h-5 w-5 text-[#F5C542]" />
            </div>
            <span className="font-heading font-extrabold text-lg text-[#0B3D2E] tracking-tight">Palpitador</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#funcionalidades" className="hover:text-[#0B3D2E] transition-colors">Funcionalidades</a>
            <a href="#ranking" className="hover:text-[#0B3D2E] transition-colors">Ranking</a>
            <a href="#multiempresa" className="hover:text-[#0B3D2E] transition-colors">Multiempresa</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="text-gray-600 hover:text-[#0B3D2E]">Entrar</Button>
            </Link>
            <Link to="/criar-liga">
              <Button size="sm" className="bg-[#0B3D2E] hover:bg-[#0a3528] text-white rounded-xl px-5 font-semibold shadow-lg shadow-[#0B3D2E]/20">
                Criar minha liga
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ─── HERO ─── */}
      <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B3D2E] via-[#0d4a36] to-[#072a1f]" />
        <div className="absolute inset-0">
          <div className="absolute top-20 left-[10%] w-[500px] h-[500px] rounded-full bg-[#F5C542]/5 blur-[120px]" />
          <div className="absolute bottom-0 right-[10%] w-[400px] h-[400px] rounded-full bg-[#F5C542]/8 blur-[100px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border border-white/[0.03]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-white/[0.04]" />
        </div>
        {/* Subtle pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "40px 40px" }} />

        <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left – Copy */}
            <div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 bg-[#F5C542]/15 backdrop-blur-sm border border-[#F5C542]/20 text-[#F5C542] px-4 py-1.5 rounded-full text-sm font-semibold mb-6"
              >
                <Flame className="h-4 w-4" /> Copa do Mundo 2026
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-4xl md:text-5xl lg:text-[3.5rem] font-heading font-extrabold text-white leading-[1.1] mb-6 tracking-tight"
              >
                A liga corporativa mais
                <span className="text-[#F5C542]"> competitiva </span>
                do Brasil
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-white/70 text-lg md:text-xl leading-relaxed mb-8 max-w-lg"
              >
                Engaje sua equipe, acompanhe rankings em tempo real e transforme jogos em competição de verdade.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <Link to="/criar-liga">
                  <Button size="lg" className="bg-[#F5C542] hover:bg-[#e5b73c] text-[#0B3D2E] font-bold text-base rounded-xl px-8 h-12 shadow-xl shadow-[#F5C542]/25 transition-all hover:shadow-2xl hover:shadow-[#F5C542]/30 hover:-translate-y-0.5">
                    Criar minha liga <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/demo">
                  <Button size="lg" variant="outline" className="border-white/20 text-white bg-white/5 hover:bg-white/10 backdrop-blur-sm rounded-xl h-12 font-semibold w-full sm:w-auto">
                    Ver demonstração
                  </Button>
                </Link>
              </motion.div>
            </div>

            {/* Right – Mock UI */}
            <motion.div
              initial={{ opacity: 0, x: 40, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="hidden lg:block"
            >
              <div className="relative">
                {/* Glow behind */}
                <div className="absolute -inset-4 bg-gradient-to-br from-[#F5C542]/20 to-[#0B3D2E]/0 rounded-3xl blur-2xl" />
                {/* Mock card */}
                <div className="relative bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-2xl">
                  {/* Tab bar */}
                  <div className="flex gap-2 mb-4">
                    <div className="px-4 py-1.5 rounded-lg bg-[#F5C542]/20 text-[#F5C542] text-xs font-bold">Ranking</div>
                    <div className="px-4 py-1.5 rounded-lg bg-white/5 text-white/40 text-xs font-medium">Palpites</div>
                    <div className="px-4 py-1.5 rounded-lg bg-white/5 text-white/40 text-xs font-medium">Feed</div>
                  </div>
                  {/* Mini ranking */}
                  <div className="space-y-2">
                    {rankingData.slice(0, 4).map((r, i) => (
                      <motion.div
                        key={r.pos}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 + i * 0.1 }}
                        className={`flex items-center gap-3 p-3 rounded-xl ${i === 0 ? "bg-[#F5C542]/10 border border-[#F5C542]/20" : "bg-white/[0.03]"}`}
                      >
                        <span className="text-lg w-6 text-center">{r.medal || `${r.pos}`}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-white text-sm font-semibold truncate">{r.name}</div>
                          <div className="text-white/40 text-xs">{r.role}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[#F5C542] text-sm font-bold">{r.pts} pts</div>
                          <div className={`text-xs flex items-center justify-end gap-0.5 ${r.change > 0 ? "text-emerald-400" : r.change < 0 ? "text-red-400" : "text-white/30"}`}>
                            {r.change > 0 ? <ChevronUp className="h-3 w-3" /> : r.change < 0 ? <ChevronDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                            {r.change > 0 ? `+${r.change}` : r.change < 0 ? `${r.change}` : "0"}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── SOCIAL PROOF ─── */}
      <section className="relative -mt-12 z-20 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl shadow-gray-900/5 border border-gray-100 p-6 md:p-8 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              { ref: stat1.ref, value: stat1.value, suffix: "+", label: "Empresas usando", icon: Building2 },
              { ref: stat2.ref, value: stat2.value, suffix: "+", label: "Palpites registrados", icon: Target },
              { ref: stat3.ref, value: stat3.value, suffix: "+", label: "Usuários ativos", icon: Users },
              { ref: null, value: null, suffix: "", label: "Ranking atualizado", icon: Zap, special: "Tempo real" },
            ].map((s, i) => (
              <div key={i} ref={s.ref} className="text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B3D2E]/5 mb-3">
                  <s.icon className="h-5 w-5 text-[#0B3D2E]" />
                </div>
                <div className="text-2xl md:text-3xl font-heading font-extrabold text-[#0B3D2E]">
                  {s.special ? s.special : `${s.value?.toLocaleString("pt-BR")}${s.suffix}`}
                </div>
                <div className="text-gray-500 text-sm font-medium mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── RANKING DEMONSTRATIVO ─── */}
      <Section id="ranking">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <FadeIn className="text-center mb-14">
            <div className="inline-flex items-center gap-2 text-[#F5C542] bg-[#F5C542]/10 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
              <Trophy className="h-4 w-4" /> Ranking ao vivo
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-extrabold text-[#0B3D2E] mb-4">
              Veja quem está liderando
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-lg">
              Rankings atualizados em tempo real com indicadores de evolução de posição.
            </p>
          </FadeIn>

          <FadeIn delay={0.2}>
            <div className="max-w-3xl mx-auto">
              {/* Top 3 podium */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[rankingData[1], rankingData[0], rankingData[2]].map((r, i) => {
                  const isFirst = i === 1;
                  const colors = [
                    { bg: "bg-gray-50", border: "border-gray-200", badge: "bg-gray-400" },
                    { bg: "bg-[#F5C542]/5", border: "border-[#F5C542]/30", badge: "bg-[#F5C542]" },
                    { bg: "bg-orange-50", border: "border-orange-200", badge: "bg-orange-400" },
                  ];
                  const c = colors[i];
                  return (
                    <motion.div
                      key={r.pos}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + i * 0.1 }}
                      className={`relative rounded-2xl border ${c.border} ${c.bg} p-5 text-center ${isFirst ? "md:-mt-4 shadow-lg" : ""}`}
                    >
                      <div className={`w-10 h-10 ${c.badge} rounded-full flex items-center justify-center mx-auto mb-3 ${isFirst ? "w-12 h-12 shadow-lg shadow-[#F5C542]/30" : ""}`}>
                        <Crown className={`text-white ${isFirst ? "h-6 w-6" : "h-4 w-4"}`} />
                      </div>
                      <div className="text-2xl mb-1">{r.medal}</div>
                      <div className="font-heading font-bold text-[#0B3D2E] text-sm md:text-base">{r.name}</div>
                      <div className="text-gray-400 text-xs mb-2">{r.role}</div>
                      <div className="text-[#0B3D2E] font-extrabold text-lg">{r.pts} <span className="text-xs font-semibold text-gray-400">pts</span></div>
                      <div className={`mt-1 text-xs font-semibold inline-flex items-center gap-0.5 ${r.change > 0 ? "text-emerald-500" : r.change < 0 ? "text-red-500" : "text-gray-400"}`}>
                        {r.change > 0 ? <><ChevronUp className="h-3 w-3" />+{r.change}</> : r.change < 0 ? <><ChevronDown className="h-3 w-3" />{r.change}</> : <><Minus className="h-3 w-3" />0</>}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Rest of ranking */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {rankingData.slice(3).map((r, i) => (
                  <motion.div
                    key={r.pos}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 + i * 0.1 }}
                    className="flex items-center gap-4 px-5 py-4 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors"
                  >
                    <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-500">{r.pos}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-[#0B3D2E] text-sm">{r.name}</div>
                      <div className="text-gray-400 text-xs">{r.role}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#0B3D2E]">{r.pts} <span className="text-xs text-gray-400 font-medium">pts</span></div>
                    </div>
                    <div className={`text-xs font-semibold flex items-center gap-0.5 w-10 justify-end ${r.change > 0 ? "text-emerald-500" : r.change < 0 ? "text-red-500" : "text-gray-400"}`}>
                      {r.change > 0 ? <><ChevronUp className="h-3 w-3" />+{r.change}</> : r.change < 0 ? <><ChevronDown className="h-3 w-3" />{r.change}</> : <><Minus className="h-3 w-3" /></>}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </Section>

      {/* ─── FUNCIONALIDADES ─── */}
      <Section id="funcionalidades" className="bg-[#F5F7FA]">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <FadeIn className="text-center mb-14">
            <div className="inline-flex items-center gap-2 text-[#0B3D2E] bg-[#0B3D2E]/5 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
              <Sparkles className="h-4 w-4" /> Funcionalidades
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-extrabold text-[#0B3D2E] mb-4">
              Tudo que seu bolão precisa
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-lg">
              Plataforma completa para gerenciar bolões corporativos com segurança, personalização e engajamento.
            </p>
          </FadeIn>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.08}>
                <div className={`group relative bg-white rounded-2xl border p-6 h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${f.highlight ? "border-[#F5C542]/30 shadow-md shadow-[#F5C542]/5" : "border-gray-100 hover:border-gray-200"}`}>
                  {f.highlight && (
                    <div className="absolute -top-3 right-4 bg-[#F5C542] text-[#0B3D2E] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      Destaque
                    </div>
                  )}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-colors ${f.highlight ? "bg-[#F5C542]/10 group-hover:bg-[#F5C542]/20" : "bg-[#0B3D2E]/5 group-hover:bg-[#0B3D2E]/10"}`}>
                    <f.icon className={`h-6 w-6 ${f.highlight ? "text-[#F5C542]" : "text-[#0B3D2E]"}`} />
                  </div>
                  <h3 className="font-heading font-bold text-[#0B3D2E] text-base mb-2">{f.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </Section>

      {/* ─── MULTIEMPRESA ─── */}
      <Section id="multiempresa">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <FadeIn>
              <div className="inline-flex items-center gap-2 text-[#F5C542] bg-[#F5C542]/10 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
                <Building2 className="h-4 w-4" /> Diferencial
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-extrabold text-[#0B3D2E] mb-6 leading-tight">
                Torne cada empresa um campeonato separado
              </h2>
              <p className="text-gray-500 text-lg mb-8 leading-relaxed">
                Cada empresa possui seu próprio espaço, ranking, personalização de cores e competição interna. Uma plataforma, infinitas possibilidades.
              </p>
              <div className="space-y-4">
                {[
                  { icon: Shield, text: "Cada empresa com ranking independente" },
                  { icon: Palette, text: "Personalização de cores e marca (white-label)" },
                  { icon: UserCheck, text: "RH controla participantes e acessos" },
                  { icon: Trophy, text: "Competição interna que engaja de verdade" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0B3D2E]/5 flex items-center justify-center flex-shrink-0">
                      <item.icon className="h-4 w-4 text-[#0B3D2E]" />
                    </div>
                    <span className="text-gray-600 font-medium text-sm">{item.text}</span>
                  </div>
                ))}
              </div>
            </FadeIn>

            <FadeIn delay={0.2}>
              <div className="space-y-3">
                {companies.map((c, i) => (
                  <motion.div
                    key={c.name}
                    initial={{ opacity: 0, x: 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + i * 0.15 }}
                    className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: c.color }}>
                        {c.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="font-heading font-bold text-[#0B3D2E] text-sm">{c.name}</div>
                        <div className="text-gray-400 text-xs">{c.members} participantes</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-400">Líder</div>
                        <div className="text-sm font-semibold text-[#0B3D2E]">{c.leader} · {c.pts}pts</div>
                      </div>
                    </div>
                    {/* Mini progress bar */}
                    <div className="mt-3 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(c.pts / 150) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.5 + i * 0.15, duration: 0.8 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </FadeIn>
          </div>
        </div>
      </Section>

      {/* ─── ENGAJAMENTO ─── */}
      <Section className="bg-gradient-to-br from-[#0B3D2E] via-[#0d4a36] to-[#072a1f] relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#F5C542]/5 blur-[120px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-white/[0.02] blur-[100px]" />
        </div>
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "40px 40px" }} />

        <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
          <FadeIn className="text-center mb-14">
            <div className="inline-flex items-center gap-2 text-[#F5C542] bg-[#F5C542]/10 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
              <Gamepad2 className="h-4 w-4" /> Experiência
            </div>
            <h2 className="text-3xl md:text-4xl font-heading font-extrabold text-white mb-4">
              Mais do que um bolão. <span className="text-[#F5C542]">Uma competição.</span>
            </h2>
            <p className="text-white/60 max-w-xl mx-auto text-lg">
              Transforme a Copa em um evento que une e motiva toda a empresa.
            </p>
          </FadeIn>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Users, title: "Disputa entre colegas", desc: "Competição saudável que aproxima equipes." },
              { icon: TrendingUp, title: "Evolução no ranking", desc: "Acompanhe sua subida com indicadores visuais." },
              { icon: Star, title: "Gamificação", desc: "Medalhas, destaque e reconhecimento." },
              { icon: Flame, title: "Competição saudável", desc: "Engajamento genuíno sem pressão." },
            ].map((item, i) => (
              <FadeIn key={item.title} delay={i * 0.1}>
                <div className="bg-white/[0.06] backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:bg-white/[0.1] transition-all duration-300 hover:-translate-y-1 h-full">
                  <div className="w-12 h-12 rounded-xl bg-[#F5C542]/10 flex items-center justify-center mx-auto mb-4">
                    <item.icon className="h-6 w-6 text-[#F5C542]" />
                  </div>
                  <h3 className="font-heading font-bold text-white text-base mb-2">{item.title}</h3>
                  <p className="text-white/50 text-sm">{item.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </Section>

      {/* ─── DEMO VISUAL ─── */}
      <Section className="bg-[#F5F7FA]">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <FadeIn className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-heading font-extrabold text-[#0B3D2E] mb-4">
              Conheça a plataforma
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-lg">
              Uma experiência completa, do palpite ao resultado.
            </p>
          </FadeIn>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              { title: "Palpites", desc: "Registre seus palpites para cada jogo de forma rápida e intuitiva.", icon: Target, mockContent: (
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                    <span className="text-xs font-semibold">🇧🇷 Brasil</span>
                    <div className="flex items-center gap-2"><span className="w-7 h-7 rounded bg-white border text-center text-sm font-bold leading-7">2</span><span className="text-gray-400 text-xs">×</span><span className="w-7 h-7 rounded bg-white border text-center text-sm font-bold leading-7">1</span></div>
                    <span className="text-xs font-semibold">Argentina 🇦🇷</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                    <span className="text-xs font-semibold">🇩🇪 Alemanha</span>
                    <div className="flex items-center gap-2"><span className="w-7 h-7 rounded bg-white border text-center text-sm font-bold leading-7">1</span><span className="text-gray-400 text-xs">×</span><span className="w-7 h-7 rounded bg-white border text-center text-sm font-bold leading-7">1</span></div>
                    <span className="text-xs font-semibold">França 🇫🇷</span>
                  </div>
                </div>
              )},
              { title: "Ranking", desc: "Acompanhe a classificação com evolução de posição em tempo real.", icon: BarChart3, mockContent: (
                <div className="space-y-1.5">
                  {[{ n: "João S.", p: 125, c: "🥇" }, { n: "Maria S.", p: 120, c: "🥈" }, { n: "Carlos L.", p: 118, c: "🥉" }].map((r) => (
                    <div key={r.n} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <span className="text-sm">{r.c}</span>
                      <span className="text-xs font-semibold flex-1">{r.n}</span>
                      <span className="text-xs font-bold text-[#0B3D2E]">{r.p}pts</span>
                    </div>
                  ))}
                </div>
              )},
              { title: "Dashboard", desc: "Visão completa com estatísticas, progresso e destaques do bolão.", icon: LayoutDashboard, mockContent: (
                <div className="grid grid-cols-2 gap-2">
                  {[{ l: "Participantes", v: "87" }, { l: "Jogos", v: "12" }, { l: "Palpites", v: "1.044" }, { l: "Líder", v: "João S." }].map((s) => (
                    <div key={s.l} className="bg-gray-50 rounded-lg p-2.5 text-center">
                      <div className="text-[10px] text-gray-400 mb-0.5">{s.l}</div>
                      <div className="text-sm font-bold text-[#0B3D2E]">{s.v}</div>
                    </div>
                  ))}
                </div>
              )},
            ].map((screen, i) => (
              <FadeIn key={screen.title} delay={i * 0.1}>
                <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                  <div className="p-5">
                    <div className="w-10 h-10 rounded-xl bg-[#0B3D2E]/5 flex items-center justify-center mb-3">
                      <screen.icon className="h-5 w-5 text-[#0B3D2E]" />
                    </div>
                    <h3 className="font-heading font-bold text-[#0B3D2E] mb-1">{screen.title}</h3>
                    <p className="text-gray-400 text-sm mb-4">{screen.desc}</p>
                    <div className="border border-gray-100 rounded-xl p-3 bg-white">
                      {screen.mockContent}
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </Section>

      {/* ─── CTA FINAL ─── */}
      <Section>
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <FadeIn>
            <div className="relative bg-gradient-to-br from-[#0B3D2E] to-[#072a1f] rounded-3xl p-10 md:p-16 text-center overflow-hidden">
              <div className="absolute inset-0">
                <div className="absolute top-0 right-1/4 w-[300px] h-[300px] rounded-full bg-[#F5C542]/8 blur-[80px]" />
                <div className="absolute bottom-0 left-1/4 w-[200px] h-[200px] rounded-full bg-white/[0.03] blur-[60px]" />
              </div>
              <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "32px 32px" }} />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 text-[#F5C542] bg-[#F5C542]/10 px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
                  <Zap className="h-4 w-4" /> Comece agora
                </div>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-extrabold text-white mb-4 leading-tight">
                  Pronto para transformar sua<br className="hidden md:block" /> empresa em um campeonato?
                </h2>
                <p className="text-white/60 text-lg mb-8 max-w-xl mx-auto">
                  Crie a liga da sua empresa em minutos. Sem complicação, com toda a personalização que sua marca precisa.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link to="/criar-liga">
                    <Button size="lg" className="bg-[#F5C542] hover:bg-[#e5b73c] text-[#0B3D2E] font-bold text-base rounded-xl px-8 h-12 shadow-xl shadow-[#F5C542]/25 hover:shadow-2xl hover:shadow-[#F5C542]/30 transition-all hover:-translate-y-0.5">
                      Criar minha liga <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                  <Button size="lg" variant="outline" className="border-white/20 text-white bg-white/5 hover:bg-white/10 backdrop-blur-sm rounded-xl h-12 font-semibold">
                    Falar com o time
                  </Button>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </Section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-gray-100 py-10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0B3D2E] flex items-center justify-center">
              <Trophy className="h-4 w-4 text-[#F5C542]" />
            </div>
            <span className="font-heading font-bold text-sm text-[#0B3D2E]">Palpitador</span>
          </div>
          <p className="text-gray-400 text-sm">© {new Date().getFullYear()} Palpitador. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
