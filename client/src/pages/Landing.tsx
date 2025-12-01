import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { 
  Brain, 
  CalendarCheck, 
  Users, 
  Video, 
  Shield, 
  Clock,
  Stethoscope
} from "lucide-react";

export default function Landing() {
  const features = [
    {
      icon: Users,
      title: "Patient Management",
      description: "Comprehensive patient records with medical history, allergies, and chronic conditions",
    },
    {
      icon: CalendarCheck,
      title: "Visit Tracking",
      description: "Track in-clinic, video, and telephonic consultations with detailed notes",
    },
    {
      icon: Video,
      title: "Tele-Consultations",
      description: "Schedule and manage video and phone consultations seamlessly",
    },
    {
      icon: Shield,
      title: "Secure & Private",
      description: "HIPAA-compliant data storage with role-based access control",
    },
    {
      icon: Clock,
      title: "Smart Follow-ups",
      description: "Automatic free re-consultation within 48 hours of first visit",
    },
    {
      icon: Stethoscope,
      title: "Clinical Workflow",
      description: "Streamlined workflows designed for busy medical practices",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-950 dark:to-purple-950">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-400 dark:bg-blue-600 opacity-10 blur-3xl rounded-full -translate-x-1/3 -translate-y-1/3"></div>
      <div className="absolute bottom-1/2 right-0 w-96 h-96 bg-purple-400 dark:bg-purple-600 opacity-10 blur-3xl rounded-full translate-x-1/3 translate-y-1/3"></div>
      
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:supports-[backdrop-filter]:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">NeuroClinic</h1>
              <p className="text-xs text-muted-foreground">Dr. Tarun Kumar Pandey</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button asChild data-testid="button-login" className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold">
              <a href="/auth">Sign In</a>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="py-20 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Brain className="w-4 h-4" />
              <span>Neurosurgery Practice Management</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
              Streamline Your
              <span className="block text-primary">Patient Care</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              A comprehensive clinic management system designed for neurosurgeons. 
              Manage patient records, track visits, and schedule tele-consultations 
              all in one place.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button size="lg" asChild data-testid="button-get-started" className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold shadow-lg">
                <a href="/auth">Get Started</a>
              </Button>
              <Button size="lg" variant="outline" data-testid="button-learn-more" className="border-2">
                Learn More
              </Button>
            </div>
          </div>
        </section>

        <section className="py-16 px-6 bg-gradient-to-b from-blue-50/50 to-purple-50/50 dark:from-blue-950/30 dark:to-purple-950/30">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 space-y-3">
              <h3 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">Everything You Need</h3>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Powerful features to manage your neurosurgery practice efficiently
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature) => (
                <Card key={feature.title} className="p-6 hover-elevate border-2 border-blue-100 dark:border-blue-900/30 transition-all duration-300">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-4 shadow-md">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="font-semibold mb-2 text-lg">{feature.title}</h4>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 px-6">
          <div className="max-w-4xl mx-auto">
            <Card className="p-8 md:p-12 text-center bg-gradient-to-r from-blue-600 to-purple-700 dark:from-blue-500 dark:to-purple-600 text-white border-0 shadow-2xl">
              <h3 className="text-2xl md:text-3xl font-bold mb-4">
                Ready to Transform Your Practice?
              </h3>
              <p className="text-white/90 mb-8 max-w-xl mx-auto text-lg">
                Join neurosurgeons who are already using NeuroClinic to streamline 
                their patient care and improve practice efficiency.
              </p>
              <Button 
                size="lg" 
                className="bg-white text-blue-600 hover:bg-blue-50 font-semibold shadow-lg"
                asChild
                data-testid="button-start-now"
              >
                <a href="/auth">Start Now</a>
              </Button>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="max-w-7xl mx-auto text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} NeuroClinic - Dr. Tarun Kumar Pandey. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
