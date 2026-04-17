import { Link } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Trophy, ArrowLeft, ArrowRight, Crown, ChevronUp, ChevronDown, Minus,
  Calendar, Clock, MessageSquare, ThumbsUp, Flame, Laugh, Eye, Sparkles,
  Target, Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/* ───── Mocked demo data (no DB calls) ───── */

const COMPANY = {
  name: "Liga Corporativa Demo",
  tagline: "Bolão da Copa do Mundo 2026",
};

const ranking = [
  { pos: 1, name: "João Silva", dept: "Financeiro", pts: 125, exact: 7, change: 2 },
  { pos: 2, name: "Maria Souza", dept: "Recursos Humanos", pts: 120, exact: 6, change: -1 },
  { pos: 3, name: "Carlos Lima", dept: "Comercial", pts: 118, exact: 5, change: 0 },
  { pos: 4, name: "Ana Oliveira", dept: "Marketing", pts: 112, exact: 4, change: 3 },
  { pos: 5, name: "Pedro Santos", dept: "Engenharia", pts: 108, exact: 4, change: -2 },
  { pos: 6, name: "Beatriz Rocha", dept: "Produto", pts: 102, exact: 3, change: 1 },
  { pos: 7, name: "Rafael Costa", dept: "TI", pts: 97, exact: 3, change: 0 },
  { pos: 8, name: "Juliana Alves", dept: "Jurídico", pts: 90, exact: 2, change: -1 },
];

const matches = [
  {
    id: "m1", phase: "Fase de Grupos", round: "Rodada 1", status: "finished",
    home: "Brasil", away: "Argentina", homeScore: 2, awayScore: 1,
    date: "12 jun, 16:00", stadium: "Maracanã, Rio de Janeiro",
  },
  {
    id: "m2", phase: "Fase de Grupos", round: "Rodada 1", status: "in_progress",
    home: "França", away: "Alemanha", homeScore: 1, awayScore: 1,
    date: "Hoje, 13:00", stadium: "Allianz Parque, SP",
  },
  {
    id: "m3", phase: "Fase de Grupos", round: "Rodada 1", status: "scheduled",
    home: "Espanha", away: "Portugal", homeScore: null, awayScore: null,
    date: "Amanhã, 16:00", stadium: "Mineirão, BH",
  },
  {
    id: "m4", phase: "Oitavas de Final", round: "Mata-mata", status: "scheduled",
    home: "Inglaterra", away: "Holanda", homeScore: null, awayScore: null,
    date: "20 jun, 13:00", stadium: "Arena Corinthians, SP",
  },
];

const feed = [
  {
    id: "f1", user: "João Silva", time: "há 5 min", finished: true,
    match: "Brasil vs Argentina", predHome: 2, predAway: 1,
    comment: "Brasil leva fácil! 🇧🇷",
    reactions: { "👍": 8, "🔥": 12, "😂": 1 },
  },
  {
    id: "f2", user: "Maria Souza", time: "há 12 min", finished: false,
    match: "França vs Alemanha", predHome: 2, predAway: 0,
    comment: "Mbappé decide essa.",
    reactions: { "👍": 5, "🔥": 3, "😂": 0 },
  },
  {
    id: "f3", user: "Carlos Lima", time: "há 1h", finished: false,
    match: "Espanha vs Portugal", predHome: 1, predAway: 2,
    comment: "Cristiano vai brilhar mais uma vez.",
    reactions: { "👍": 14, "🔥": 9, "😂": 4 },
  },
  {
    id: "f4", user: "Ana Oliveira", time: "há 2h", finished: false,
    match: "Inglaterra vs Holanda", predHome: 0, predAway: 0,
    comment: null,
    reactions: { "👍": 2, "🔥": 1, "😂": 0 },
  },
];

const REACTIONS = [
  { type: "👍", icon: ThumbsUp },
  { type: "🔥", icon: Flame },
  { type: "😂", icon: Laugh },
] as const;

const statusLabels: Record<string, string> = {
  scheduled: "Agendado",
  in_progress: "Ao Vivo",
  finished: "Finalizado",
};

const statusColors: Record<string, string> = {
  scheduled: "bg-muted text-muted-foreground",
  in_progress: "bg-emerald-500 text-white",
  finished: "bg-blue-500 text-white",
};

const Demo = () => {
  const [tab, setTab] = useState("ranking");

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      {/* Demo banner */}
      <div className="bg-[#F5C542] text-[#0B3D2E] text-sm font-semibold py-2 px-4 text-center flex items-center justify-center gap-2">
        <Eye className="h-4 w-4" />
        Você está vendo uma <strong>demonstração</strong> — dados fictícios, sem alterar nada real.
      </div>

      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40 backdrop-blur-md bg-white/90">
        <div className="max-w-6xl mx-auto flex items-center justify-between py-3 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-gray-500 hover:text-[#0B3D2E] transition-colors">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="w-9 h-9 rounded-xl bg-[#0B3D2E] flex items-center justify-center">
              <Trophy className="h-5 w-5 text-[#F5C542]" />
            </div>
            <div>
              <div className="font-heading font-extrabold text-[#0B3D2E] text-sm md:text-base leading-tight">
                {COMPANY.name}
              </div>
              <div className="text-xs text-gray-500 hidden sm:block">{COMPANY.tagline}</div>
            </div>
          </div>
          <Link to="/criar-liga">
            <Button size="sm" className="bg-[#0B3D2E] hover:bg-[#0a3528] text-white rounded-xl font-semibold shadow-md">
              <span className="hidden sm:inline">Criar minha liga</span>
              <span className="sm:hidden">Criar liga</span>
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Hero stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8"
        >
          {[
            { label: "Participantes", value: "87", icon: Users },
            { label: "Palpites", value: "412", icon: Target },
            { label: "Jogos finalizados", value: "12", icon: Trophy },
            { label: "Sua posição", value: "—", icon: Sparkles },
          ].map((s, i) => (
            <Card key={i} className="border-gray-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0B3D2E]/5 flex items-center justify-center">
                    <s.icon className="h-4 w-4 text-[#0B3D2E]" />
                  </div>
                  <div>
                    <div className="text-xl font-heading font-extrabold text-[#0B3D2E]">{s.value}</div>
                    <div className="text-xs text-gray-500">{s.label}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 max-w-md mb-6">
            <TabsTrigger value="ranking">Ranking</TabsTrigger>
            <TabsTrigger value="matches">Partidas</TabsTrigger>
            <TabsTrigger value="feed">Feed</TabsTrigger>
          </TabsList>

          {/* RANKING */}
          <TabsContent value="ranking" className="space-y-4 animate-fade-in">
            {/* Podium */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[ranking[1], ranking[0], ranking[2]].map((r, i) => {
                const isFirst = i === 1;
                const colors = [
                  { bg: "bg-gray-50", border: "border-gray-200", badge: "bg-gray-400", medal: "🥈" },
                  { bg: "bg-[#F5C542]/10", border: "border-[#F5C542]/40", badge: "bg-[#F5C542]", medal: "🥇" },
                  { bg: "bg-orange-50", border: "border-orange-200", badge: "bg-orange-400", medal: "🥉" },
                ];
                const c = colors[i];
                return (
                  <motion.div
                    key={r.pos}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className={`relative rounded-2xl border ${c.border} ${c.bg} p-4 text-center ${isFirst ? "md:-mt-3 shadow-lg" : ""}`}
                  >
                    <div className={`${c.badge} rounded-full flex items-center justify-center mx-auto mb-2 ${isFirst ? "w-12 h-12 shadow-lg shadow-[#F5C542]/30" : "w-10 h-10"}`}>
                      <Crown className={`text-white ${isFirst ? "h-6 w-6" : "h-4 w-4"}`} />
                    </div>
                    <div className="text-2xl mb-1">{c.medal}</div>
                    <div className="font-heading font-bold text-[#0B3D2E] text-sm md:text-base truncate">{r.name}</div>
                    <div className="text-gray-400 text-xs mb-2 truncate">{r.dept}</div>
                    <div className="text-[#0B3D2E] font-extrabold text-lg">
                      {r.pts}<span className="text-xs font-semibold text-gray-400 ml-0.5">pts</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Rest */}
            <Card className="border-gray-100 overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50 grid grid-cols-12 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <div className="col-span-1">#</div>
                <div className="col-span-6">Participante</div>
                <div className="col-span-2 text-center">Cravados</div>
                <div className="col-span-2 text-right">Pontos</div>
                <div className="col-span-1 text-right">Var.</div>
              </div>
              {ranking.slice(3).map((r, i) => (
                <motion.div
                  key={r.pos}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  className="grid grid-cols-12 items-center px-5 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 text-sm"
                >
                  <div className="col-span-1 font-bold text-gray-500">{r.pos}</div>
                  <div className="col-span-6">
                    <div className="font-semibold text-[#0B3D2E]">{r.name}</div>
                    <div className="text-xs text-gray-400">{r.dept}</div>
                  </div>
                  <div className="col-span-2 text-center text-gray-600 font-semibold">{r.exact}</div>
                  <div className="col-span-2 text-right font-bold text-[#0B3D2E]">
                    {r.pts}<span className="text-xs text-gray-400 font-medium ml-0.5">pts</span>
                  </div>
                  <div className={`col-span-1 text-xs font-semibold flex items-center gap-0.5 justify-end ${r.change > 0 ? "text-emerald-500" : r.change < 0 ? "text-red-500" : "text-gray-400"}`}>
                    {r.change > 0 ? <><ChevronUp className="h-3 w-3" />+{r.change}</> : r.change < 0 ? <><ChevronDown className="h-3 w-3" />{r.change}</> : <Minus className="h-3 w-3" />}
                  </div>
                </motion.div>
              ))}
            </Card>
          </TabsContent>

          {/* MATCHES */}
          <TabsContent value="matches" className="space-y-4 animate-fade-in">
            <div className="grid md:grid-cols-2 gap-4">
              {matches.map((m, i) => {
                const isLive = m.status === "in_progress";
                const showScore = m.status === "finished" || isLive;
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card className={`border-gray-100 hover:shadow-md transition-all ${isLive ? "ring-2 ring-emerald-500" : ""}`}>
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">{m.phase}</Badge>
                            <span className="text-xs text-gray-400">{m.round}</span>
                          </div>
                          <Badge className={`${statusColors[m.status]} border-0 text-xs`}>
                            {isLive && <span className="inline-block w-2 h-2 rounded-full bg-white animate-pulse mr-1.5" />}
                            {statusLabels[m.status]}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-3 items-center gap-2">
                          <div className="text-center">
                            <div className="text-2xl mb-1">⚽</div>
                            <div className="font-heading font-bold text-[#0B3D2E] text-sm">{m.home}</div>
                          </div>
                          <div className="text-center">
                            {showScore ? (
                              <div className="text-2xl font-heading font-extrabold text-[#0B3D2E]">
                                {m.homeScore} <span className="text-gray-300 mx-1">×</span> {m.awayScore}
                              </div>
                            ) : (
                              <div className="text-gray-400 text-xs font-semibold">VS</div>
                            )}
                          </div>
                          <div className="text-center">
                            <div className="text-2xl mb-1">⚽</div>
                            <div className="font-heading font-bold text-[#0B3D2E] text-sm">{m.away}</div>
                          </div>
                        </div>

                        {!showScore && (
                          <div className="flex items-center justify-center gap-1 mt-3 text-gray-500">
                            <Clock className="h-3.5 w-3.5" />
                            <span className="text-sm font-medium">{m.date}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {m.date}
                          </div>
                          <div className="truncate">{m.stadium}</div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>

          {/* FEED */}
          <TabsContent value="feed" className="space-y-4 animate-fade-in">
            <div className="grid gap-4">
              {feed.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="border-gray-100 hover:shadow-md transition-all">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="h-9 w-9 rounded-full bg-[#0B3D2E]/10 flex items-center justify-center">
                            <span className="text-sm font-bold text-[#0B3D2E]">
                              {item.user.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-heading font-semibold text-sm text-[#0B3D2E]">{item.user}</p>
                            <p className="text-xs text-gray-400">{item.time}</p>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {item.finished ? "Finalizado" : "Aguardando"}
                        </Badge>
                      </div>

                      <div className="bg-gray-50 rounded-lg p-3 mb-3">
                        <p className="text-xs text-gray-500 mb-1">{item.match}</p>
                        {item.finished ? (
                          <p className="font-heading font-bold text-lg text-[#0B3D2E]">
                            Palpite: {item.predHome} × {item.predAway}
                          </p>
                        ) : (
                          <p className="text-sm text-gray-500 italic">
                            Palpite enviado — visível após o início da partida
                          </p>
                        )}
                      </div>

                      {item.comment && (
                        <div className="mb-3 flex items-start gap-2">
                          <MessageSquare className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-gray-700">{item.comment}</p>
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                        {REACTIONS.map(({ type, icon: Icon }) => {
                          const count = item.reactions[type as keyof typeof item.reactions];
                          return (
                            <Button
                              key={type}
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1.5 text-xs"
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {count > 0 && <span>{count}</span>}
                            </Button>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Final CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 rounded-3xl bg-gradient-to-br from-[#0B3D2E] to-[#0a3528] p-8 md:p-12 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-[#F5C542]/10 blur-3xl" />
          <div className="relative z-10">
            <Sparkles className="h-8 w-8 text-[#F5C542] mx-auto mb-4" />
            <h2 className="text-2xl md:text-3xl font-heading font-extrabold text-white mb-3">
              Gostou do que viu?
            </h2>
            <p className="text-white/70 max-w-xl mx-auto mb-6">
              Crie sua própria liga corporativa em minutos. Engaje seu time com a Copa do Mundo 2026.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/criar-liga">
                <Button size="lg" className="bg-[#F5C542] hover:bg-[#e5b73c] text-[#0B3D2E] font-bold rounded-xl px-8 shadow-xl shadow-[#F5C542]/25">
                  Criar minha liga <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/">
                <Button size="lg" variant="outline" className="border-white/20 text-white bg-white/5 hover:bg-white/10 rounded-xl">
                  Voltar à home
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default Demo;
