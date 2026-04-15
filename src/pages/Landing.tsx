import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Trophy, Users, Target, BarChart3, Shield, Palette, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  { icon: Users, title: "Multi-empresa", desc: "Cada empresa tem seu próprio espaço isolado e personalizado." },
  { icon: Target, title: "Palpites inteligentes", desc: "Placar exato, vencedor e total de gols com travamento automático." },
  { icon: BarChart3, title: "Ranking em tempo real", desc: "Rankings por rodada e geral com critérios de desempate." },
  { icon: Shield, title: "Segurança total", desc: "Dados isolados por empresa com controle de acesso robusto." },
  { icon: Palette, title: "Personalização", desc: "Logo, cores e mensagens customizadas para cada empresa." },
  { icon: Trophy, title: "Pontuação flexível", desc: "Configure as regras de pontuação do seu jeito." },
];

const benefits = [
  "Engajamento dos colaboradores",
  "Clima organizacional positivo",
  "Integração entre equipes",
  "Experiência premium e profissional",
];

const Landing = () => (
  <div className="min-h-screen bg-background">
    {/* Header */}
    <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between py-4 px-4">
        <div className="flex items-center gap-3">
          <div className="gradient-gold rounded-xl p-2">
            <Trophy className="h-6 w-6 text-secondary-foreground" />
          </div>
          <span className="font-heading font-bold text-xl">Palpitador</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost" size="sm">Entrar</Button>
          </Link>
          <Link to="/login">
            <Button size="sm" className="gradient-hero text-primary-foreground border-0">
              Começar agora
            </Button>
          </Link>
        </div>
      </div>
    </header>

    {/* Hero */}
    <section className="gradient-hero text-primary-foreground py-20 md:py-32 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-40 h-40 rounded-full bg-secondary blur-3xl" />
        <div className="absolute bottom-10 right-10 w-60 h-60 rounded-full bg-accent blur-3xl" />
      </div>
      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center"
        >
          <div className="inline-flex items-center gap-2 gradient-gold text-secondary-foreground px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
            <Trophy className="h-4 w-4" /> Palpitador — Bolão Corporativo
          </div>
          <h1 className="text-4xl md:text-6xl font-heading font-extrabold leading-tight mb-6">
            Seu bolão da Copa do Mundo, do jeito da sua empresa
          </h1>
          <p className="text-lg md:text-xl opacity-90 mb-8 max-w-2xl mx-auto">
            Crie bolões personalizados para sua empresa com o Palpitador. Engaje colaboradores, acompanhe palpites e rankings em uma plataforma moderna e segura.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/login">
              <Button size="lg" className="gradient-gold text-secondary-foreground font-bold text-base border-0 px-8">
                Acessar plataforma <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="border-primary-foreground/50 text-primary-foreground bg-primary-foreground/10 hover:bg-primary-foreground/20 backdrop-blur-sm">
              Solicitar demonstração
            </Button>
          </div>
        </motion.div>
      </div>
    </section>

    {/* Features */}
    <section className="py-20 container mx-auto px-4">
      <div className="text-center mb-14">
        <h2 className="text-3xl md:text-4xl font-heading font-bold mb-4">Tudo que seu bolão precisa</h2>
        <p className="text-muted-foreground max-w-xl mx-auto">
          O Palpitador é a plataforma completa para gerenciar bolões corporativos com segurança e personalização.
        </p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="shadow-card hover:shadow-elevated transition-shadow h-full">
              <CardContent className="p-6">
                <div className="gradient-hero rounded-xl p-3 w-fit mb-4">
                  <f.icon className="h-6 w-6 text-primary-foreground" />
                </div>
                <h3 className="font-heading font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm">{f.desc}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>

    {/* Benefits */}
    <section className="bg-muted py-20">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-heading font-bold mb-8">Por que ter um bolão corporativo?</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-left">
            {benefits.map((b) => (
              <div key={b} className="flex items-center gap-3 bg-card rounded-xl p-4 shadow-card">
                <CheckCircle2 className="h-5 w-5 text-sport-green flex-shrink-0" />
                <span className="font-medium">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="py-20 container mx-auto px-4 text-center">
      <h2 className="text-3xl font-heading font-bold mb-4">Pronto para começar?</h2>
      <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
        Crie seu bolão corporativo em minutos. Sem complicação, com toda a personalização que sua empresa precisa.
      </p>
      <Link to="/login">
        <Button size="lg" className="gradient-hero text-primary-foreground border-0 px-8 font-bold">
          Começar agora <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </Link>
    </section>

    {/* Footer */}
    <footer className="border-t border-border py-8">
      <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Palpitador. Todos os direitos reservados.
      </div>
    </footer>
  </div>
);

export default Landing;
