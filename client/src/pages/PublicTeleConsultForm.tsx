import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const publicTeleConsultSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  preferredDate: z.string().min(1, "Preferred date is required"),
  preferredTimeSlot: z.string().min(1, "Time slot is required"),
  preferredMode: z.enum(["Video", "Phone"]),
  chiefComplaint: z.string().min(10, "Please describe your concern"),
});

type PublicTeleConsultFormValues = z.infer<typeof publicTeleConsultSchema>;

export default function PublicTeleConsultForm() {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<PublicTeleConsultFormValues>({
    resolver: zodResolver(publicTeleConsultSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      preferredDate: "",
      preferredTimeSlot: "",
      preferredMode: "Video",
      chiefComplaint: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: PublicTeleConsultFormValues) => {
      // First create or find patient by phone
      const patientsRes = await apiRequest("GET", `/api/patients/search?q=${values.phone}`);
      const patientsData = await patientsRes.json();
      
      let patientId: string;
      
      if (patientsData && patientsData.length > 0) {
        patientId = patientsData[0].id;
      } else {
        // Create new patient
        const createRes = await apiRequest("POST", "/api/patients", {
          fullName: values.fullName,
          primaryPhone: values.phone,
          email: values.email,
          patientCode: `NCP${Date.now().toString(36).toUpperCase().slice(-4)}`,
        });
        const newPatient = await createRes.json();
        patientId = newPatient.id;
      }

      // Create tele-consult request
      await apiRequest("POST", "/api/tele-consult-requests", {
        patientId,
        requestSource: "Public form",
        preferredDate: values.preferredDate,
        preferredTimeSlot: values.preferredTimeSlot,
        preferredMode: values.preferredMode,
        status: "Requested",
        chiefComplaint: values.chiefComplaint,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tele-consult-requests"] });
      setSubmitted(true);
      toast({
        title: "Request submitted successfully",
        description: "We'll review your request and contact you shortly.",
      });
      setTimeout(() => {
        form.reset();
        setSubmitted(false);
      }, 5000);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: PublicTeleConsultFormValues) => {
    mutation.mutate(values);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Request Submitted</h2>
            <p className="text-muted-foreground mb-4">
              Thank you for submitting your tele-consultation request. Dr. Tarun Kumar Pandey's team will review your request and contact you within 24 hours.
            </p>
            <p className="text-sm text-muted-foreground">
              Redirecting in a moment...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader>
          <CardTitle className="text-2xl">
            Request a Tele-Consultation
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            Connect with Dr. Tarun Kumar Pandey for expert neurosurgical consultation via video call or phone
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Your full name"
                          {...field}
                          data-testid="input-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="your@email.com"
                          {...field}
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="+91 9876543210"
                          {...field}
                          data-testid="input-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="preferredMode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Mode *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-mode">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Video">Video Call</SelectItem>
                          <SelectItem value="Phone">Phone Call</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="preferredDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Date *</FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          data-testid="input-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="preferredTimeSlot"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Time *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-time">
                            <SelectValue placeholder="Select time" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="09:00-10:00">9:00 AM - 10:00 AM</SelectItem>
                          <SelectItem value="10:00-11:00">10:00 AM - 11:00 AM</SelectItem>
                          <SelectItem value="11:00-12:00">11:00 AM - 12:00 PM</SelectItem>
                          <SelectItem value="14:00-15:00">2:00 PM - 3:00 PM</SelectItem>
                          <SelectItem value="15:00-16:00">3:00 PM - 4:00 PM</SelectItem>
                          <SelectItem value="16:00-17:00">4:00 PM - 5:00 PM</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="chiefComplaint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Describe Your Concern *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Please describe your medical concern or symptoms in detail..."
                        className="min-h-[120px]"
                        {...field}
                        data-testid="input-complaint"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-sm text-blue-900 dark:text-blue-200">
                  <p className="font-medium mb-1">Consultation Fee</p>
                  <p>₹2,000 for the initial consultation. Payment details will be provided after approval.</p>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={mutation.isPending}
                data-testid="button-submit"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Request"
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                By submitting this form, you agree to our terms and privacy policy
              </p>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
