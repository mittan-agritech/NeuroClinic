import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { z } from "zod";
import { format, parseISO, differenceInHours } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Save,
  Loader2,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import type { Patient, Visit, Payment } from "@shared/schema";
import { visitTypes, visitStatuses, paymentModes, upiApps } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";

const medicationSchema = z.object({
  drugName: z.string().min(1, "Drug name is required"),
  strength: z.string().optional(),
  form: z.string().optional(),
  dose: z.string().optional(),
  frequency: z.string().optional(),
  route: z.string().optional(),
  durationDays: z.coerce.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  specialInstructions: z.string().optional(),
});

const visitFormSchema = z.object({
  visitDate: z.string().min(1, "Visit date is required"),
  visitType: z.enum(["In-clinic", "Video", "Telephonic"]),
  status: z.string().optional(),
  chiefComplaint: z.string().optional(),
  historyOfPresentIllness: z.string().optional(),
  neurologicalExamination: z.string().optional(),
  provisionalDiagnosis: z.string().optional(),
  finalDiagnosis: z.string().optional(),
  diagnosisTags: z.string().optional(),
  testsAdvised: z.string().optional(),
  consultationNotes: z.string().optional(),
  plan: z.string().optional(),
  nextVisitDate: z.string().optional(),
  followupInstructions: z.string().optional(),
  medications: z.array(medicationSchema).optional(),
  treatAsFreeFollowup: z.boolean().optional(),
  paymentMode: z.string().optional(),
  upiApp: z.string().optional(),
});

type VisitFormValues = z.infer<typeof visitFormSchema>;

interface PatientWithVisits extends Patient {
  visits: (Visit & { payment?: Payment })[];
}

function FormSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-9" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function VisitForm() {
  const { patientId, visitId } = useParams<{ patientId: string; visitId?: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const isEditing = !!visitId;
  const [showFreeFollowupBanner, setShowFreeFollowupBanner] = useState(false);
  const [eligibleForFreeFollowup, setEligibleForFreeFollowup] = useState(false);
  const [lastPaidVisit, setLastPaidVisit] = useState<Visit | null>(null);

  const { data: patient, isLoading: patientLoading } = useQuery<PatientWithVisits>({
    queryKey: ["/api/patients", patientId],
    enabled: !!patientId,
  });

  const { data: visit, isLoading: visitLoading } = useQuery<Visit & { payment?: Payment }>({
    queryKey: ["/api/visits", visitId],
    enabled: isEditing,
  });

  const form = useForm<VisitFormValues>({
    resolver: zodResolver(visitFormSchema),
    defaultValues: {
      visitDate: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      visitType: "In-clinic",
      status: "Scheduled",
      chiefComplaint: "",
      historyOfPresentIllness: "",
      neurologicalExamination: "",
      provisionalDiagnosis: "",
      finalDiagnosis: "",
      diagnosisTags: "",
      testsAdvised: "",
      consultationNotes: "",
      plan: "",
      nextVisitDate: "",
      followupInstructions: "",
      medications: [],
      treatAsFreeFollowup: false,
      paymentMode: "",
      upiApp: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "medications",
  });

  useEffect(() => {
    if (patient && !isEditing) {
      const paidVisits = patient.visits
        ?.filter((v) => v.payment && v.payment.paymentStatus === "Paid")
        .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime());

      if (paidVisits && paidVisits.length > 0) {
        const lastPaid = paidVisits[0];
        const hoursSinceLastPaid = differenceInHours(new Date(), new Date(lastPaid.visitDate));
        
        if (hoursSinceLastPaid <= 48) {
          setEligibleForFreeFollowup(true);
          setLastPaidVisit(lastPaid);
          setShowFreeFollowupBanner(true);
        }
      }
    }
  }, [patient, isEditing]);

  useEffect(() => {
    if (visit) {
      form.reset({
        visitDate: visit.visitDate ? format(new Date(visit.visitDate), "yyyy-MM-dd'T'HH:mm") : "",
        visitType: visit.visitType as "In-clinic" | "Video" | "Telephonic",
        status: visit.status || "Scheduled",
        chiefComplaint: visit.chiefComplaint || "",
        historyOfPresentIllness: visit.historyOfPresentIllness || "",
        neurologicalExamination: visit.neurologicalExamination || "",
        provisionalDiagnosis: visit.provisionalDiagnosis || "",
        finalDiagnosis: visit.finalDiagnosis || "",
        diagnosisTags: visit.diagnosisTags?.join(", ") || "",
        testsAdvised: visit.testsAdvised || "",
        consultationNotes: visit.consultationNotes || "",
        plan: visit.plan || "",
        nextVisitDate: visit.nextVisitDate || "",
        followupInstructions: visit.followupInstructions || "",
        medications: visit.medications || [],
        treatAsFreeFollowup: visit.isFollowupVisit || false,
        paymentMode: visit.payment?.paymentMode || "",
        upiApp: visit.payment?.upiApp || "",
      });
    }
  }, [visit, form]);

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

  const mutation = useMutation({
    mutationFn: async (values: VisitFormValues) => {
      // Convert datetime-local string to ISO format properly
      // datetime-local format is "YYYY-MM-DDTHH:mm", but Date needs seconds
      const dateString = values.visitDate.includes(':') && values.visitDate.split(':').length === 2 
        ? values.visitDate + ':00' 
        : values.visitDate;
      const payload = {
        patientId,
        visitDate: new Date(dateString).toISOString(),
        visitType: values.visitType,
        status: values.status || "Scheduled",
        chiefComplaint: values.chiefComplaint || null,
        historyOfPresentIllness: values.historyOfPresentIllness || null,
        neurologicalExamination: values.neurologicalExamination || null,
        provisionalDiagnosis: values.provisionalDiagnosis || null,
        finalDiagnosis: values.finalDiagnosis || null,
        diagnosisTags: values.diagnosisTags
          ? values.diagnosisTags.split(",").map((s) => s.trim()).filter(Boolean)
          : null,
        testsAdvised: values.testsAdvised || null,
        consultationNotes: values.consultationNotes || null,
        plan: values.plan || null,
        nextVisitDate: values.nextVisitDate || null,
        followupInstructions: values.followupInstructions || null,
        medications: values.medications || null,
        isFollowupVisit: values.treatAsFreeFollowup || false,
        linkedFirstVisitId: values.treatAsFreeFollowup && lastPaidVisit ? lastPaidVisit.id : null,
        paymentMode: values.paymentMode || null,
        upiApp: values.upiApp || null,
      };

      if (isEditing) {
        await apiRequest("PATCH", `/api/visits/${visitId}`, payload);
      } else {
        await apiRequest("POST", "/api/visits", payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patients", patientId] });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      toast({
        title: isEditing ? "Visit updated" : "Visit created",
        description: isEditing
          ? "Visit details have been updated."
          : "New visit has been recorded.",
      });
      navigate(`/patients/${patientId}`);
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to save visit. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: VisitFormValues) => {
    mutation.mutate(values);
  };

  const isLoading = patientLoading || (isEditing && visitLoading) || authLoading;

  if (isLoading) {
    return <FormSkeleton />;
  }

  if (!patient) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="w-12 h-12 text-destructive mb-4" />
            <h3 className="font-medium mb-1">Patient not found</h3>
            <Link href="/patients">
              <Button>Back to Directory</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const treatAsFreeFollowup = form.watch("treatAsFreeFollowup");
  const paymentMode = form.watch("paymentMode");

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href={`/patients/${patientId}`}>
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isEditing ? "Edit Visit" : "New Visit"}
          </h1>
          <p className="text-muted-foreground">
            Patient: {patient.fullName} ({patient.patientCode})
          </p>
        </div>
      </div>

      {showFreeFollowupBanner && eligibleForFreeFollowup && lastPaidVisit && (
        <Alert className="border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <p className="font-medium text-emerald-800 dark:text-emerald-300">
                Eligible for Free Re-consultation
              </p>
              <p className="text-sm text-emerald-700 dark:text-emerald-400">
                Last paid visit: {formatDate(lastPaidVisit.visitDate)} (within 48 hours)
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Visit Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="visitDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Visit Date & Time *</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        {...field}
                        data-testid="input-visit-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="visitType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Visit Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-visit-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {visitTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {visitStatuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {eligibleForFreeFollowup && (
                <FormField
                  control={form.control}
                  name="treatAsFreeFollowup"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Free Follow-up</FormLabel>
                        <FormDescription>
                          Treat as free re-consultation (within 48hrs)
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-free-followup"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Clinical Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="chiefComplaint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chief Complaint</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the main reason for the visit"
                        className="min-h-[80px]"
                        {...field}
                        data-testid="input-chief-complaint"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="historyOfPresentIllness"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>History of Present Illness</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Detailed history of the current illness"
                        className="min-h-[100px]"
                        {...field}
                        data-testid="input-history"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="neurologicalExamination"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Neurological Examination</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Neurological examination findings"
                        className="min-h-[100px]"
                        {...field}
                        data-testid="input-neuro-exam"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="provisionalDiagnosis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Provisional Diagnosis</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Initial diagnosis"
                          {...field}
                          data-testid="input-provisional-diagnosis"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="finalDiagnosis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Final Diagnosis</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Final diagnosis"
                          {...field}
                          data-testid="input-final-diagnosis"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="diagnosisTags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Diagnosis Tags</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter tags separated by commas (e.g., Migraine, Cervical Spondylosis)"
                        {...field}
                        data-testid="input-diagnosis-tags"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="testsAdvised"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tests Advised</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="List of tests advised"
                        {...field}
                        data-testid="input-tests-advised"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="consultationNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Consultation Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Additional notes from the consultation"
                        className="min-h-[100px]"
                        {...field}
                        data-testid="input-consultation-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="plan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Treatment Plan</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Treatment plan and recommendations"
                        className="min-h-[100px]"
                        {...field}
                        data-testid="input-plan"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 gap-4">
              <CardTitle className="text-lg">Medications</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({
                    drugName: "",
                    strength: "",
                    form: "",
                    dose: "",
                    frequency: "",
                    route: "",
                    durationDays: undefined,
                    startDate: "",
                    endDate: "",
                    specialInstructions: "",
                  })
                }
                data-testid="button-add-medication"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Medication
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {fields.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No medications added yet</p>
                  <p className="text-sm">Click "Add Medication" to prescribe medications</p>
                </div>
              ) : (
                fields.map((field, index) => (
                  <Card key={field.id} className="bg-muted/30">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <Badge variant="secondary">Medication {index + 1}</Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(index)}
                          data-testid={`button-remove-medication-${index}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <FormField
                          control={form.control}
                          name={`medications.${index}.drugName`}
                          render={({ field }) => (
                            <FormItem className="col-span-2">
                              <FormLabel>Drug Name *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g., Paracetamol"
                                  {...field}
                                  data-testid={`input-drug-name-${index}`}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.strength`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Strength</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g., 500mg"
                                  {...field}
                                  data-testid={`input-strength-${index}`}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.form`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Form</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid={`select-form-${index}`}>
                                    <SelectValue placeholder="Select" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Drops", "Inhaler"].map((f) => (
                                    <SelectItem key={f} value={f}>
                                      {f}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.dose`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Dose</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g., 1 tablet"
                                  {...field}
                                  data-testid={`input-dose-${index}`}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.frequency`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Frequency</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid={`select-frequency-${index}`}>
                                    <SelectValue placeholder="Select" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {["Once daily", "Twice daily", "Thrice daily", "Four times daily", "Every 6 hours", "Every 8 hours", "Every 12 hours", "As needed", "At bedtime"].map((f) => (
                                    <SelectItem key={f} value={f}>
                                      {f}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.durationDays`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Duration (days)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="e.g., 7"
                                  {...field}
                                  data-testid={`input-duration-${index}`}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.specialInstructions`}
                          render={({ field }) => (
                            <FormItem className="col-span-2 md:col-span-4">
                              <FormLabel>Special Instructions</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g., Take after meals"
                                  {...field}
                                  data-testid={`input-instructions-${index}`}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Follow-up</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="nextVisitDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Next Visit Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        data-testid="input-next-visit-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="followupInstructions"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Follow-up Instructions</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Instructions for the next visit"
                        {...field}
                        data-testid="input-followup-instructions"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {!treatAsFreeFollowup && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payment</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="paymentMode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Mode</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-payment-mode">
                            <SelectValue placeholder="Select payment mode" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {paymentModes.map((mode) => (
                            <SelectItem key={mode} value={mode}>
                              {mode}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {paymentMode === "UPI" && (
                  <FormField
                    control={form.control}
                    name="upiApp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>UPI App</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-upi-app">
                              <SelectValue placeholder="Select UPI app" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {upiApps.map((app) => (
                              <SelectItem key={app} value={app}>
                                {app}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <div className="md:col-span-2">
                  <p className="text-sm text-muted-foreground">
                    Default consultation fee: ₹2,000
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end gap-4">
            <Link href={`/patients/${patientId}`}>
              <Button
                type="button"
                variant="outline"
                data-testid="button-cancel"
              >
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={mutation.isPending}
              data-testid="button-save"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {isEditing ? "Update Visit" : "Create Visit"}
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
