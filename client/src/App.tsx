import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/AppLayout";
import NotFound from "@/pages/not-found";
import Auth from "@/pages/Auth";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import PatientDirectory from "@/pages/PatientDirectory";
import PatientCard from "@/pages/PatientCard";
import PatientForm from "@/pages/PatientForm";
import VisitForm from "@/pages/VisitForm";
import Visits from "@/pages/Visits";
import VisitDetails from "@/pages/VisitDetails";
import TeleConsults from "@/pages/TeleConsults";
import PublicTeleConsultForm from "@/pages/PublicTeleConsultForm";
import Settings from "@/pages/Settings";
import Analytics from "@/pages/Analytics";
import Medications from "@/pages/Medications";
import Tests from "@/pages/Tests";
import { Skeleton } from "@/components/ui/skeleton";

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="space-y-4 text-center">
        <Skeleton className="h-12 w-12 rounded-lg mx-auto" />
        <Skeleton className="h-4 w-32 mx-auto" />
      </div>
    </div>
  );
}

function AuthenticatedRoutes() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/medications" component={Medications} />
        <Route path="/tests" component={Tests} />
        <Route path="/settings" component={Settings} />
        <Route path="/patients" component={PatientDirectory} />
        <Route path="/patients/new" component={PatientForm} />
        <Route path="/patients/:id" component={PatientCard} />
        <Route path="/patients/:id/edit" component={PatientForm} />
        <Route path="/patients/:patientId/visits/new" component={VisitForm} />
        <Route path="/patients/:patientId/visits/:visitId/edit" component={VisitForm} />
        <Route path="/visits/:id" component={VisitDetails} />
        <Route path="/visits" component={Visits} />
        <Route path="/tele-consults" component={TeleConsults} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/auth" component={Auth} />
        <Route path="/teleconsult" component={PublicTeleConsultForm} />
        <Route path="/" component={Landing} />
        <Route component={Landing} />
      </Switch>
    );
  }

  return <AuthenticatedRoutes />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
