import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CalendarPlus,
  Edit,
  Trash2,
  Video,
  Stethoscope,
  Pill,
  FileText,
  AlertCircle,
  Droplets,
  Activity,
  Clock,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import {
  calculateAge,
  calculateBMI,
  formatDate,
  formatDateTime,
  getInitials,
  getStatusColor,
  formatCurrency,
  getPaymentStatusColor,
} from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/timezone";
import type { Patient, Visit, Payment, TeleConsultRequest, Medication } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface PatientWithDetails extends Patient {
  visits: (Visit & { payment?: Payment })[];
  teleConsultRequests: TeleConsultRequest[];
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

function PatientCardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-9" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-20 w-20 rounded-full mx-auto" />
            <Skeleton className="h-6 w-32 mx-auto" />
            <Skeleton className="h-4 w-24 mx-auto" />
            <div className="space-y-3 pt-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-8" />
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <Skeleton className="h-10 w-full max-w-md" />
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: React.ElementType;
  label: string;
  value: string | null | undefined;
  href?: string;
}) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {href && value ? (
          <a
            href={href}
            className="text-sm font-medium truncate text-primary hover:underline"
            data-testid={`link-${label.toLowerCase().replace(/\s+/g, "-")}`}
          >
            {value}
          </a>
        ) : (
          <p className="text-sm font-medium truncate">{value || "-"}</p>
        )}
      </div>
    </div>
  );
}

function VisitTimeline({ visits }: { visits: (Visit & { payment?: Payment })[] }) {
  if (!visits || visits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
        <h3 className="font-medium mb-1">No visits recorded</h3>
        <p className="text-sm text-muted-foreground">
          Visit history will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="relative space-y-4">
      <div className="absolute left-[19px] top-2 bottom-2 w-px bg-border" />
      {visits.map((visit, index) => (
        <div key={visit.id} className="relative flex gap-4">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 ${
              visit.status === "Completed"
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : visit.status === "Cancelled" || visit.status === "No-show"
                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                  : "bg-primary/10 text-primary"
            }`}
          >
            <VisitTypeIcon type={visit.visitType} />
          </div>
          <Card className="flex-1">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className="text-xs"
                      data-testid={`badge-visit-type-${visit.id}`}
                    >
                      {visit.visitType}
                    </Badge>
                    <Badge
                      className={`${getStatusColor(visit.status)} border-0 text-xs`}
                      data-testid={`badge-visit-status-${visit.id}`}
                    >
                      {visit.status}
                    </Badge>
                    {visit.isFollowupVisit && (
                      <Badge
                        variant="secondary"
                        className="text-xs bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Free Follow-up
                      </Badge>
                    )}
                  </div>
                  <p
                    className="text-sm text-muted-foreground mt-1"
                    data-testid={`text-visit-date-${visit.id}`}
                  >
                    {formatDateTimeIST(visit.visitDate)}
                  </p>
                </div>
                {visit.payment && (
                  <div className="text-right">
                    <p className="text-sm font-medium">
                      {formatCurrency(visit.payment.amount)}
                    </p>
                    <Badge
                      className={`${getPaymentStatusColor(visit.payment.paymentStatus)} border-0 text-xs`}
                    >
                      {visit.payment.paymentStatus}
                    </Badge>
                  </div>
                )}
              </div>

              {visit.chiefComplaint && (
                <div className="mb-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Chief Complaint
                  </p>
                  <p className="text-sm">{visit.chiefComplaint}</p>
                </div>
              )}

              {visit.finalDiagnosis && (
                <div className="mb-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Diagnosis
                  </p>
                  <p className="text-sm">{visit.finalDiagnosis}</p>
                </div>
              )}

              {visit.diagnosisTags && visit.diagnosisTags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {visit.diagnosisTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              <Link href={`/visits/${visit.id}`}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between mt-2"
                  data-testid={`button-view-visit-${visit.id}`}
                >
                  View Full Details
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}

function MedicationsList({ visits }: { visits: (Visit & { payment?: Payment })[] }) {
  const allMedications: { visit: Visit; medication: Medication }[] = [];
  
  visits?.forEach((visit) => {
    if (visit.medications && Array.isArray(visit.medications)) {
      visit.medications.forEach((med) => {
        allMedications.push({ visit, medication: med });
      });
    }
  });

  if (allMedications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Pill className="w-12 h-12 text-muted-foreground mb-4" />
        <h3 className="font-medium mb-1">No medications prescribed</h3>
        <p className="text-sm text-muted-foreground">
          Medication history will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {allMedications.map(({ visit, medication }, index) => (
        <Card key={`${visit.id}-${index}`}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h4 className="font-medium">{medication.drugName}</h4>
                <p className="text-sm text-muted-foreground">
                  {[medication.strength, medication.form, medication.dose]
                    .filter(Boolean)
                    .join(" - ")}
                </p>
                {medication.frequency && (
                  <p className="text-sm mt-1">
                    <span className="text-muted-foreground">Frequency:</span>{" "}
                    {medication.frequency}
                  </p>
                )}
                {medication.durationDays && (
                  <p className="text-sm">
                    <span className="text-muted-foreground">Duration:</span>{" "}
                    {medication.durationDays} days
                  </p>
                )}
                {medication.specialInstructions && (
                  <p className="text-sm mt-2 text-muted-foreground italic">
                    {medication.specialInstructions}
                  </p>
                )}
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>Prescribed on</p>
                <p>{formatDate(visit.visitDate)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TestsAndAttachments({ visits }: { visits: (Visit & { payment?: Payment })[] }) {
  const allAttachments: { visit: Visit; attachment: any }[] = [];
  const allTests: { visit: Visit; test: any }[] = [];

  visits?.forEach((visit) => {
    if (visit.attachments && Array.isArray(visit.attachments)) {
      visit.attachments.forEach((att) => {
        allAttachments.push({ visit, attachment: att });
      });
    }
    if (visit.testsDone && Array.isArray(visit.testsDone)) {
      visit.testsDone.forEach((test) => {
        allTests.push({ visit, test });
      });
    }
  });

  if (allAttachments.length === 0 && allTests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <FileText className="w-12 h-12 text-muted-foreground mb-4" />
        <h3 className="font-medium mb-1">No tests or attachments</h3>
        <p className="text-sm text-muted-foreground">
          Test results and documents will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {allTests.length > 0 && (
        <div>
          <h3 className="font-semibold mb-3">Test Results</h3>
          <div className="space-y-2">
            {allTests.map(({ visit, test }, index) => (
              <Card key={`${visit.id}-test-${index}`}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{test.testName}</p>
                    <p className="text-sm text-muted-foreground">
                      {test.testType} {test.labName && `- ${test.labName}`}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {test.date ? formatDate(test.date) : formatDate(visit.visitDate)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {allAttachments.length > 0 && (
        <div>
          <h3 className="font-semibold mb-3">Attachments</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {allAttachments.map(({ visit, attachment }, index) => (
              <Card
                key={`${visit.id}-att-${index}`}
                className="overflow-hidden hover-elevate cursor-pointer"
              >
                <CardContent className="p-0">
                  {attachment.fileType?.startsWith("image/") ? (
                    <div className="aspect-square bg-muted relative">
                      <img
                        src={attachment.fileUrl}
                        alt={attachment.label || "Attachment"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-square bg-muted flex items-center justify-center">
                      <FileText className="w-12 h-12 text-muted-foreground" />
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-sm font-medium truncate">
                      {attachment.label || "Document"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(attachment.uploadedAt)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PatientCard() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const { toast } = useToast();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const deletePatientMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/patients/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Patient deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      navigate("/patients");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete patient",
        variant: "destructive",
      });
    },
  });

  const { data: patient, isLoading, error } = useQuery<PatientWithDetails>({
    queryKey: ["/api/patients", id],
    enabled: !!id,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading || authLoading) {
    return <PatientCardSkeleton />;
  }

  if (!patient) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="w-12 h-12 text-destructive mb-4" />
            <h3 className="font-medium mb-1">Patient not found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              The patient you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/patients">
              <Button>Back to Directory</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const age = calculateAge(patient.dateOfBirth);
  const bmi = calculateBMI(patient.heightCm, patient.weightKg);
  const sortedVisits = [...(patient.visits || [])].sort(
    (a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime()
  );
  const nextVisit = sortedVisits.find((v) => v.nextVisitDate);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/patients">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1
            className="text-2xl font-bold tracking-tight"
            data-testid="text-patient-name"
          >
            {patient.fullName}
          </h1>
          <p
            className="text-sm text-muted-foreground font-mono"
            data-testid="text-patient-code"
          >
            {patient.patientCode}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/patients/${id}/edit`}>
            <Button variant="outline" data-testid="button-edit-patient">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </Link>
          <Link href={`/patients/${id}/visits/new`}>
            <Button data-testid="button-new-visit">
              <CalendarPlus className="w-4 h-4 mr-2" />
              New Visit
            </Button>
          </Link>
          {user?.role === "doctor" && (
            <Button
              variant="destructive"
              onClick={() => setShowDeleteDialog(true)}
              disabled={deletePatientMutation.isPending}
              data-testid="button-delete-patient"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          )}
        </div>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Patient</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this patient? This action cannot be undone and will also delete all associated visits and records.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-4 justify-end">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  deletePatientMutation.mutate();
                  setShowDeleteDialog(false);
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="p-6">
            <div className="text-center mb-6">
              <Avatar className="h-20 w-20 mx-auto mb-3">
                {patient.profileImageUrl && <AvatarImage src={patient.profileImageUrl} alt={patient.fullName} />}
                <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                  {getInitials(patient.fullName)}
                </AvatarFallback>
              </Avatar>
              <h2 className="font-semibold text-lg">{patient.fullName}</h2>
              <p className="text-sm text-muted-foreground">
                {age ? `${age} years old` : "-"} {patient.gender && `• ${patient.gender}`}
              </p>
            </div>

            <Separator className="my-4" />

            <div className="grid grid-cols-2 gap-3 mb-4">
              <Card className="bg-muted/50">
                <CardContent className="p-3 text-center">
                  <Droplets className="w-5 h-5 text-red-500 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Blood Group</p>
                  <p
                    className="font-semibold"
                    data-testid="text-blood-group"
                  >
                    {patient.bloodGroup || "-"}
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-muted/50">
                <CardContent className="p-3 text-center">
                  <Activity className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">BMI</p>
                  <p className="font-semibold" data-testid="text-bmi">
                    {bmi || "-"}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-1">
              <InfoRow
                icon={Phone}
                label="Primary Phone"
                value={patient.primaryPhone}
                href={patient.primaryPhone ? `tel:${patient.primaryPhone.replace(/\D/g, "")}` : undefined}
              />
              {patient.email && (
                <InfoRow
                  icon={Mail}
                  label="Email"
                  value={patient.email}
                  href={`mailto:${patient.email}`}
                />
              )}
              {(patient.city || patient.state) && (
                <InfoRow
                  icon={MapPin}
                  label="Location"
                  value={[patient.city, patient.state].filter(Boolean).join(", ")}
                />
              )}
            </div>

            <Separator className="my-4" />

            {patient.chronicConditions && patient.chronicConditions.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                  Chronic Conditions
                </p>
                <div className="flex flex-wrap gap-1">
                  {patient.chronicConditions.map((condition) => (
                    <Badge key={condition} variant="secondary" className="text-xs">
                      {condition}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {patient.allergies && patient.allergies.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                  Allergies
                </p>
                <div className="flex flex-wrap gap-1">
                  {patient.allergies.map((allergy) => (
                    <Badge
                      key={allergy}
                      variant="outline"
                      className="text-xs border-destructive text-destructive"
                    >
                      {allergy}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-3">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="w-full justify-start mb-6">
              <TabsTrigger value="overview" data-testid="tab-overview">
                Overview
              </TabsTrigger>
              <TabsTrigger value="visits" data-testid="tab-visits">
                Visits ({patient.visits?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="medications" data-testid="tab-medications">
                Medications
              </TabsTrigger>
              <TabsTrigger value="attachments" data-testid="tab-attachments">
                Tests & Attachments
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-primary" />
                      Next Visit
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {nextVisit?.nextVisitDate ? (
                      <div>
                        <p className="text-2xl font-bold" data-testid="text-next-visit">
                          {formatDate(nextVisit.nextVisitDate)}
                        </p>
                        {nextVisit.followupInstructions && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {nextVisit.followupInstructions}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No upcoming visit scheduled</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Video className="w-5 h-5 text-primary" />
                      Tele-Consults
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {patient.teleConsultRequests &&
                    patient.teleConsultRequests.length > 0 ? (
                      <div>
                        <p className="text-2xl font-bold">
                          {patient.teleConsultRequests.length}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Total requests
                        </p>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No tele-consult requests</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {sortedVisits.length > 0 ? (
                    <div className="space-y-3">
                      {sortedVisits.slice(0, 3).map((visit) => (
                        <div
                          key={visit.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <VisitTypeIcon type={visit.visitType} />
                            </div>
                            <div>
                              <p className="text-sm font-medium">
                                {visit.visitType} Consultation
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatDate(visit.visitDate)}
                              </p>
                            </div>
                          </div>
                          <Badge
                            className={`${getStatusColor(visit.status)} border-0 text-xs`}
                          >
                            {visit.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No recent activity</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="visits">
              <ScrollArea className="h-[calc(100vh-350px)]">
                <VisitTimeline visits={sortedVisits} />
              </ScrollArea>
            </TabsContent>

            <TabsContent value="medications">
              <ScrollArea className="h-[calc(100vh-350px)]">
                <MedicationsList visits={sortedVisits} />
              </ScrollArea>
            </TabsContent>

            <TabsContent value="attachments">
              <ScrollArea className="h-[calc(100vh-350px)]">
                <TestsAndAttachments visits={sortedVisits} />
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
