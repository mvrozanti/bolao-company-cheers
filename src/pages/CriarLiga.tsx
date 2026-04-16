import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Trophy, Building2, Users, Shield, Palette, ArrowRight, CheckCircle2, Zap, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const CriarLiga = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleCTA = () => {
    setSubmitted(true);
    window.open("https://forms.gle/CxgifTeSvFzAPXTo8", "_blank");
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] overflow-x-hidden">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 backdrop-blur-xl bg-white/70 border-b border-gray-100">
        <div className="max-w-7xl mx-auto flex items-center justify-between py-3.5 px-4 md:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B3D2E] flex items-center justify-center">
              <Trophy className="h-5 w-5 text-[#F5C542]" />
            </div>
            <span className="font-heading font-extrabold text-lg text-[#0B3D2E] tracking-tight">Palpitador</span>
          </Link>
          <Link to="/login">
            <Button variant="ghost" size="sm" className="text-gray-600 hover:text-[#0B3D2E]">Entrar</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-28 pb-16 md:pt-36 md:pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B3D2E] via-[#0d4a36] to-[#072a1f]" />
        <div className="absolute inset-0">
          <div className="absolute top-20 left-[10%] w-[500px] h-[500px] rounded-full bg-[#F5C542]/5 blur-[120px]" />
          <div className="absolute bottom-0 right-[10%] w-[400px] h-[400px] rounded-full bg-[#F5C542]/8 blur-[100px]" />
        </div>
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "40px 40px" }} />

        <div className="max-w-4xl mx-auto px-4 md:px-8 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-[#F5C542]/15 backdrop-blur-sm border border-[#F5C542]/20 text-[#F5C542] px-4 py-1.5 rounded-full text-sm font-semibold mb-6"
          >
            <Building2 className="h-4 w-4" /> Solução Corporativa
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-3xl md:text-5xl lg:text-[3.5rem] font-heading font-extrabold text-white leading-[1.1] mb-6 tracking-tight"
          >
            Crie a liga da sua empresa para a{" "}
            <span className="text-[#F5C542]">Copa do Mundo 2026</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-white/70 text-lg md:text-xl leading-relaxed mb-10 max-w-2xl mx-auto"
          >
            Plataforma profissional para engajar equipes com rankings, palpites e competição saudável. Personalização completa com a identidade da sua marca.
          </motion.p>
        </div>
      </section>

      {/* Benefits */}
      <section className="relative -mt-10 z-20 px-4 md:px-8 mb-16">
        <div className="max-w-5xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Users, title: "Engajamento real", desc: "Conecte equipes com competição saudável entre colegas." },
              { icon: Shield, title: "Isolamento por empresa", desc: "Cada empresa tem seu ranking e dados protegidos." },
              { icon: Palette, title: "Marca própria", desc: "Personalize cores, logo e identidade visual." },
              { icon: BarChart3, title: "Ranking em tempo real", desc: "Classificação atualizada após cada resultado." },
            ].map((b, i) => (
              <motion.div
                key={b.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="bg-white rounded-2xl border border-gray-100 p-6 shadow-lg shadow-gray-900/5 text-center"
              >
                <div className="w-12 h-12 rounded-xl bg-[#0B3D2E]/5 flex items-center justify-center mx-auto mb-4">
                  <b.icon className="h-6 w-6 text-[#0B3D2E]" />
                </div>
                <h3 className="font-heading font-bold text-[#0B3D2E] text-sm mb-1.5">{b.title}</h3>
                <p className="text-gray-500 text-xs leading-relaxed">{b.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="py-16 md:py-24 bg-[#F5F7FA]">
        <div className="max-w-4xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl md:text-3xl font-heading font-extrabold text-[#0B3D2E] mb-3">
              O que sua empresa recebe
            </h2>
            <p className="text-gray-500 text-lg">Tudo incluso na plataforma, pronto para usar.</p>
          </motion.div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              "Ambiente exclusivo para sua empresa",
              "Painel administrativo completo para o RH",
              "Cadastro e gerenciamento de participantes",
              "Sistema de palpites por rodada",
              "Ranking automático com pontuação customizável",
              "Feed de atividades com reações",
              "Personalização de cores e logotipo",
              "Relatórios e histórico de desempenho",
            ].map((item, i) => (
              <motion.div
                key={item}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 px-5 py-4"
              >
                <CheckCircle2 className="h-5 w-5 text-[#0B3D2E] flex-shrink-0" />
                <span className="text-gray-700 text-sm font-medium">{item}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-4 md:px-8">
          {!submitted ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative bg-gradient-to-br from-[#0B3D2E] to-[#072a1f] rounded-3xl p-10 md:p-14 text-center overflow-hidden"
            >
              <div className="absolute inset-0">
                <div className="absolute top-0 right-1/4 w-[300px] h-[300px] rounded-full bg-[#F5C542]/8 blur-[80px]" />
              </div>
              <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "32px 32px" }} />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 text-[#F5C542] bg-[#F5C542]/10 px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
                  <Zap className="h-4 w-4" /> Comece agora
                </div>
                <h2 className="text-2xl md:text-4xl font-heading font-extrabold text-white mb-4 leading-tight">
                  Leve a competição para dentro da sua empresa
                </h2>
                <p className="text-white/60 text-lg mb-8 max-w-xl mx-auto">
                  Preencha o formulário com os dados da sua empresa e nosso time entrará em contato para ativar sua liga.
                </p>
                <Button
                  size="lg"
                  onClick={handleCTA}
                  className="bg-[#F5C542] hover:bg-[#e5b73c] text-[#0B3D2E] font-bold text-base rounded-xl px-8 h-12 shadow-xl shadow-[#F5C542]/25 hover:shadow-2xl hover:shadow-[#F5C542]/30 transition-all hover:-translate-y-0.5"
                >
                  Preencher formulário <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <p className="text-white/40 text-xs mt-4">Sem compromisso. Resposta em até 24h.</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="bg-white rounded-3xl border border-gray-100 shadow-xl p-10 md:p-14 text-center"
            >
              <div className="w-16 h-16 rounded-full bg-[#0B3D2E]/10 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="h-8 w-8 text-[#0B3D2E]" />
              </div>
              <h2 className="text-2xl md:text-3xl font-heading font-extrabold text-[#0B3D2E] mb-4">
                Obrigado pelo interesse!
              </h2>
              <p className="text-gray-500 text-lg leading-relaxed max-w-lg mx-auto mb-8">
                Obrigado pelo interesse em nossa plataforma. Recebemos suas informações e nosso time entrará em contato ainda hoje.
              </p>
              <Link to="/">
                <Button variant="outline" className="rounded-xl border-gray-200 text-[#0B3D2E] font-semibold">
                  Voltar ao início
                </Button>
              </Link>
            </motion.div>
          )}
        </div>
      </section>

      {/* Footer */}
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

export default CriarLiga;
