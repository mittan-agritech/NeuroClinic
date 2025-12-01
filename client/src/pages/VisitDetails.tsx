import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { PrintVisitModal } from "@/components/PrintVisitModal";
import {
  ArrowLeft,
  Phone,
  Video,
  Stethoscope,
  Calendar,
  Clock,
  Pill,
  FileText,
  AlertCircle,
  Activity,
  Download,
  Trash2,
} from "lucide-react";
import {
  formatDateTime,
  formatDate,
  formatCurrency,
  getStatusColor,
  getPaymentStatusColor,
  calculateAge,
  getInitials,
} from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/timezone";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Visit, Patient, Payment, Medication } from "@shared/schema";

interface VisitDetails extends Visit {
  patient: Patient;
  payment?: Payment;
}

function VisitTypeIcon({ type }: { type: string }) {
  switch (type) {
    case "Video":
      return <Video className="w-5 h-5" />;
    case "Telephonic":
      return <Phone className="w-5 h-5" />;
    default:
      return <Stethoscope className="w-5 h-5" />;
  }
}

function VisitDetailsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <Skeleton className="h-10 w-32" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-16 w-16 rounded-full mx-auto" />
              <Skeleton className="h-6 w-32 mx-auto" />
              <div className="space-y-3 pt-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-8" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-2 space-y-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-40" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function InfoSection({
  title,
  icon: Icon,
  content,
}: {
  title: string;
  icon: React.ElementType;
  content: string | null | undefined;
}) {
  if (!content) return null;
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </p>
      </div>
      <p className="text-sm leading-relaxed text-foreground">{content}</p>
    </div>
  );
}

export default function VisitDetailsPage() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const deleteVisitMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/visits/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Visit deleted successfully",
      });
      navigate("/visits");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete visit",
        variant: "destructive",
      });
    },
  });

  const { data: visit, isLoading } = useQuery<VisitDetails>({
    queryKey: ["/api/visits", id],
    enabled: !!id,
  });

  if (isLoading) {
    return <VisitDetailsSkeleton />;
  }

  if (!visit) {
    return (
      <div className="p-6">
        <Button onClick={() => navigate("/visits")} variant="ghost" size="sm">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Visits
        </Button>
        <div className="mt-6 text-center">
          <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-medium mb-1">Visit not found</h3>
          <p className="text-sm text-muted-foreground">
            The visit you're looking for doesn't exist or has been deleted.
          </p>
        </div>
      </div>
    );
  }

  const medications = (visit.medications as Medication[]) || [];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <Button
          onClick={() => navigate("/visits")}
          variant="ghost"
          size="sm"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Visits
        </Button>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowPrintModal(true)}
            variant="default"
            size="sm"
            data-testid="button-print-visit"
          >
            <Download className="w-4 h-4 mr-2" />
            Export as PDF
          </Button>
          {user?.role === "doctor" && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
              disabled={deleteVisitMutation.isPending}
              data-testid="button-delete-visit"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {visit && (
        <PrintVisitModal
          open={showPrintModal}
          onOpenChange={setShowPrintModal}
          visit={visit}
        />
      )}

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Visit</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this visit? This action cannot be undone and will also delete associated payment records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-4 justify-end">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteVisitMutation.mutate();
                setShowDeleteDialog(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient Card */}
        <Card className="lg:col-span-1">
          <CardContent className="p-6">
            <div className="flex flex-col items-center">
              <Avatar className="h-16 w-16 mb-4">
                <AvatarFallback data-testid={`avatar-patient-${visit.patient.id}`}>
                  {getInitials(visit.patient.fullName)}
                </AvatarFallback>
              </Avatar>
              <h3 className="font-semibold text-center" data-testid="text-patient-name">
                {visit.patient.fullName}
              </h3>
              <p className="text-sm text-muted-foreground text-center">
                Code: {visit.patient.patientCode}
              </p>
              <Separator className="my-4" />
              <div className="w-full space-y-3">
                <div className="text-sm">
                  <p className="text-xs text-muted-foreground">Age</p>
                  <p className="font-medium">
                    {visit.patient.dateOfBirth
                      ? calculateAge(new Date(visit.patient.dateOfBirth))
                      : "-"}{" "}
                    years
                  </p>
                </div>
                <div className="text-sm">
                  <p className="text-xs text-muted-foreground">Gender</p>
                  <p className="font-medium">{visit.patient.gender || "-"}</p>
                </div>
                <div className="text-sm">
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium">{visit.patient.primaryPhone}</p>
                </div>
                <div className="text-sm">
                  <p className="text-xs text-muted-foreground">Blood Group</p>
                  <p className="font-medium">{visit.patient.bloodGroup || "-"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Visit Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Visit Overview */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <VisitTypeIcon type={visit.visitType} />
                  <CardTitle>Visit Overview</CardTitle>
                </div>
                {visit.isFollowupVisit && (
                  <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                    Free Follow-up
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Visit Type</p>
                  <Badge variant="outline" data-testid={`badge-visit-type-${visit.id}`}>
                    {visit.visitType}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={`${getStatusColor(visit.status)} border-0`}>
                    {visit.status}
                  </Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Date & Time</p>
                  <p className="text-sm font-medium">{formatDateTimeIST(visit.visitDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Duration (minutes)</p>
                  <p className="text-sm font-medium">{visit.durationMinutes || "-"}</p>
                </div>
              </div>
              {visit.followUpDate && (
                <div>
                  <p className="text-xs text-muted-foreground">Follow-up Date</p>
                  <p className="text-sm font-medium">{formatDate(new Date(visit.followUpDate))}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Clinical Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                <CardTitle>Clinical Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <InfoSection
                title="Chief Complaint"
                icon={AlertCircle}
                content={visit.chiefComplaint}
              />
              <Separator className="my-4" />
              <InfoSection
                title="Physical Examination"
                icon={Stethoscope}
                content={visit.physicalExamination}
              />
              <Separator className="my-4" />
              <InfoSection
                title="Diagnosis"
                icon={FileText}
                content={visit.finalDiagnosis}
              />
              {visit.diagnosisTags && visit.diagnosisTags.length > 0 && (
                <>
                  <Separator className="my-4" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                      Diagnosis Tags
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {visit.diagnosisTags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {visit.notes && (
                <>
                  <Separator className="my-4" />
                  <InfoSection title="Notes" icon={FileText} content={visit.notes} />
                </>
              )}
            </CardContent>
          </Card>

          {/* Medications */}
          {medications.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Pill className="w-5 h-5" />
                  <CardTitle>Medications</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-auto">
                  <div className="space-y-4">
                    {medications.map((med, index) => (
                      <div
                        key={index}
                        className="p-3 border rounded-md"
                        data-testid={`card-medication-${index}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-medium">{med.drugName}</h4>
                            {med.strength && (
                              <p className="text-sm text-muted-foreground">
                                {[med.strength, med.form].filter(Boolean).join(" - ")}
                              </p>
                            )}
                          </div>
                        </div>
                        {med.dose && (
                          <p className="text-sm mt-2">
                            <span className="text-muted-foreground">Dose:</span> {med.dose}
                          </p>
                        )}
                        {med.frequency && (
                          <p className="text-sm">
                            <span className="text-muted-foreground">Frequency:</span>{" "}
                            {med.frequency}
                          </p>
                        )}
                        {med.durationDays && (
                          <p className="text-sm">
                            <span className="text-muted-foreground">Duration:</span>{" "}
                            {med.durationDays} days
                          </p>
                        )}
                        {med.specialInstructions && (
                          <p className="text-sm mt-2 text-muted-foreground italic">
                            {med.specialInstructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Payment Information */}
          {visit.payment && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(visit.payment.amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <Badge
                        className={`${getPaymentStatusColor(visit.payment.paymentStatus)} border-0`}
                      >
                        {visit.payment.paymentStatus}
                      </Badge>
                    </div>
                  </div>
                  {visit.payment.paymentMode && (
                    <div>
                      <p className="text-xs text-muted-foreground">Payment Mode</p>
                      <p className="text-sm font-medium">{visit.payment.paymentMode}</p>
                    </div>
                  )}
                  {visit.payment.transactionReference && (
                    <div>
                      <p className="text-xs text-muted-foreground">Transaction Reference</p>
                      <p className="text-sm font-medium">
                        {visit.payment.transactionReference}
                      </p>
                    </div>
                  )}
                  {visit.payment.paymentDate && (
                    <div>
                      <p className="text-xs text-muted-foreground">Payment Date</p>
                      <p className="text-sm font-medium">
                        {formatDate(new Date(visit.payment.paymentDate))}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
