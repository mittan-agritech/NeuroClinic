import { useQuery, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  Users,
  Video,
  Phone,
  Stethoscope,
  IndianRupee,
  Clock,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  formatTime,
  calculateAge,
  getStatusColor,
  getPaymentStatusColor,
  formatCurrency,
} from "@/lib/utils";
import { formatTimeIST } from "@/lib/timezone";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Visit, Patient, Payment } from "@shared/schema";
import { visitStatuses } from "@shared/schema";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DashboardData {
  todayVisits: (Visit & { patient: Patient; payment?: Payment })[];
  tomorrowRevisits: (Patient & { nextVisit?: Visit })[];
  tomorrowTeleConsults: number;
  stats: {
    totalVisitsToday: number;
    pendingPayments: number;
    teleConsultsToday: number;
    totalPatients: number;
    malePatients: number;
    femalePatients: number;
    avgPatientAge: number;
  };
  analytics: {
    topDiagnosis: Array<{ tag: string; count: number }>;
    topMedications: Array<{ name: string; count: number }>;
  };
}

function VisitTypeIcon({ type }: { type: string }) {
  switch (type) {
    case "Video":
      return <Video className="w-4 h-4" />;
    case "Telephonic":
      return <Phone className="w-4 h-4" />;
    default:
      return <Stethoscope className="w-4 h-4" />;
  }
}

function VisitCard({
  visit,
}: {
  visit: Visit & { patient: Patient; payment?: Payment };
}) {
  const { toast } = useToast();

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      await apiRequest("PATCH", `/api/visits/${visit.id}`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Status updated" });
    },
    onError: () => {
      toast({ title: "Failed to update status", variant: "destructive" });
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async () => {
      if (visit.payment) {
        await apiRequest("PATCH", `/api/payments/${visit.payment.id}`, {
          paymentStatus: "Paid",
          paymentDate: new Date().toISOString(),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Payment marked as received" });
    },
    onError: () => {
      toast({ title: "Failed to update payment", variant: "destructive" });
    },
  });

  const age = calculateAge(visit.patient.dateOfBirth);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link href={`/patients/${visit.patient.id}`}>
                <h3
                  className="font-medium text-base truncate hover:text-primary cursor-pointer"
                  data-testid={`text-patient-name-${visit.id}`}
                >
                  {visit.patient.fullName}
                </h3>
              </Link>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                <span data-testid={`text-patient-age-${visit.id}`}>
                  {age ? `${age} yrs` : "-"}
                </span>
                <span className="text-muted-foreground/50">|</span>
                <span
                  className="font-mono text-xs"
                  data-testid={`text-patient-code-${visit.id}`}
                >
                  {visit.patient.patientCode}
                </span>
              </div>
            </div>
            <Badge
              variant="outline"
              className="flex items-center gap-1.5 shrink-0"
              data-testid={`badge-visit-type-${visit.id}`}
            >
              <VisitTypeIcon type={visit.visitType} />
              <span>{visit.visitType}</span>
            </Badge>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span data-testid={`text-visit-time-${visit.id}`}>
                {formatTimeIST(visit.visitDate)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={visit.status}
              onValueChange={(value) => updateStatusMutation.mutate(value)}
              disabled={updateStatusMutation.isPending}
            >
              <SelectTrigger
                className="w-[160px] h-8"
                data-testid={`select-status-${visit.id}`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visitStatuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${getStatusColor(status).split(" ")[0]}`}
                      />
                      {status}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Badge
              className={`${getStatusColor(visit.status)} border-0`}
              data-testid={`badge-status-${visit.id}`}
            >
              {visit.status}
            </Badge>
          </div>

          {visit.isFollowupVisit && visit.linkedFirstVisitId && (
            <Badge
              variant="secondary"
              className="text-xs bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
              data-testid={`badge-free-followup-${visit.id}`}
            >
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Free re-consultation (within 48hrs)
            </Badge>
          )}
        </div>

        {visit.payment && (
          <div
            className={`px-4 py-2 flex items-center justify-between gap-2 border-t ${
              visit.payment.paymentStatus === "Pending"
                ? "bg-amber-50 dark:bg-amber-950/20"
                : visit.payment.paymentStatus === "Paid"
                  ? "bg-green-50 dark:bg-green-950/20"
                  : "bg-muted/30"
            }`}
          >
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium" data-testid={`text-amount-${visit.id}`}>
                {formatCurrency(visit.payment.amount)}
              </span>
              {visit.payment.paymentMode && (
                <Badge variant="outline" className="text-xs">
                  {visit.payment.paymentMode}
                </Badge>
              )}
              <Badge
                className={`${getPaymentStatusColor(visit.payment.paymentStatus)} border-0 text-xs`}
                data-testid={`badge-payment-status-${visit.id}`}
              >
                {visit.payment.paymentStatus}
              </Badge>
            </div>
            {visit.payment.paymentStatus === "Pending" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => markPaidMutation.mutate()}
                disabled={markPaidMutation.isPending}
                data-testid={`button-mark-paid-${visit.id}`}
              >
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Mark Paid
              </Button>
            )}
          </div>
        )}

        <div className="px-4 py-2 border-t bg-muted/20">
          <Link href={`/patients/${visit.patient.id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between"
              data-testid={`button-view-patient-${visit.id}`}
            >
              View Patient
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-6 w-32" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-32" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-greeting">
          {greeting()}, Doctor
        </h1>
        <p className="text-muted-foreground" data-testid="text-today-date">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Today's Visits"
          value={data?.stats.totalVisitsToday || 0}
          icon={Calendar}
          description="Scheduled appointments"
        />
        <StatCard
          title="Pending Payments"
          value={data?.stats.pendingPayments || 0}
          icon={IndianRupee}
          description="Awaiting payment"
        />
        <StatCard
          title="Tele-Consults Today"
          value={data?.stats.teleConsultsToday || 0}
          icon={Video}
          description="Video & phone calls"
        />
        <StatCard
          title="Total Patients"
          value={data?.stats.totalPatients || 0}
          icon={Users}
          description={`${data?.stats.malePatients || 0}M / ${data?.stats.femalePatients || 0}F`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Today's Visits</h2>
            <Link href="/visits">
              <Button variant="outline" size="sm" data-testid="button-view-all-visits">
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>

          {data?.todayVisits && data.todayVisits.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.todayVisits.map((visit) => (
                <VisitCard key={visit.id} visit={visit} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="font-medium mb-1">No visits scheduled for today</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Visits will appear here when scheduled
                </p>
                <Link href="/patients">
                  <Button data-testid="button-schedule-visit">
                    Schedule a Visit
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Top Diagnoses</CardTitle>
            </CardHeader>
            <CardContent>
              {data?.analytics.topDiagnosis && data.analytics.topDiagnosis.length > 0 ? (
                <div className="space-y-2">
                  {data.analytics.topDiagnosis.map(({ tag, count }) => (
                    <div key={tag} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/50">
                      <span className="font-medium truncate">{tag}</span>
                      <Badge variant="secondary" className="text-xs">{count}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No diagnosis data</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-primary" />
                Expected Revisits Tomorrow
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.tomorrowRevisits && data.tomorrowRevisits.length > 0 ? (
                <ScrollArea className="h-[200px] pr-2">
                  <div className="space-y-2">
                    {data.tomorrowRevisits.map((patient) => (
                      <Link
                        key={patient.id}
                        href={`/patients/${patient.id}`}
                      >
                        <div
                          className="flex items-center gap-3 p-2 rounded-lg hover-elevate cursor-pointer"
                          data-testid={`link-patient-${patient.id}`}
                        >
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                            {patient.fullName.charAt(0)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">
                              {patient.fullName}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {patient.patientCode}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  No revisits expected tomorrow
                </div>
              )}

              <div className="mt-4 pt-3 border-t">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Tele-consults scheduled
                  </span>
                  <Badge variant="secondary" data-testid="badge-tomorrow-teleconsults">
                    {data?.tomorrowTeleConsults || 0}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href="/patients/new">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  data-testid="button-new-patient"
                >
                  <Users className="w-4 h-4 mr-2" />
                  New Patient
                </Button>
              </Link>
              <Link href="/tele-consults">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  data-testid="button-tele-consults"
                >
                  <Video className="w-4 h-4 mr-2" />
                  Tele-Consult Requests
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
