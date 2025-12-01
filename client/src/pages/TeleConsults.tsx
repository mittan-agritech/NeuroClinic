import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Video,
  Phone,
  Clock,
  Calendar,
  CheckCircle,
  XCircle,
  CalendarClock,
  Link as LinkIcon,
  User,
  Loader2,
  Plus,
  Download,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  getTeleConsultStatusColor,
  calculateAge,
  getInitials,
} from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/timezone";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { TeleConsultRequest, Patient } from "@shared/schema";
import { teleConsultStatuses, teleConsultModes } from "@shared/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { isUnauthorizedError } from "@/lib/authUtils";

interface TeleConsultWithPatient extends TeleConsultRequest {
  patient: Patient;
}

// Helper function to generate Google Calendar add event URL
function generateGoogleCalendarUrl(
  title: string,
  startDateTime: Date,
  meetingLink: string | null,
  patientName: string,
  consultChannel: string | null
): string {
  // Calculate end time (15 minutes after start for tele-consultation)
  const endDateTime = new Date(startDateTime.getTime() + 15 * 60 * 1000);

  // Format dates for Google Calendar (YYYYMMDDTHHmmssZ format)
  const formatGoogleDateTime = (date: Date) => {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  };

  const startStr = formatGoogleDateTime(startDateTime);
  const endStr = formatGoogleDateTime(endDateTime);

  // Build description with meeting details
  let description = `Patient: ${patientName}\n`;
  if (consultChannel) description += `Channel: ${consultChannel}\n`;
  if (meetingLink) description += `Meeting Link: ${meetingLink}\n`;
  description += "Reminder: 30 minutes before";

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${startStr}/${endStr}`,
    details: description,
    location: consultChannel === "Phone Call" ? "Phone Call" : meetingLink || "",
  });

  return `https://www.google.com/calendar/render?${params.toString()}`;
}

// Helper function to generate and download ICS file for Apple Calendar
function downloadICSFile(
  title: string,
  startDateTime: Date,
  meetingLink: string | null,
  patientName: string,
  consultChannel: string | null
) {
  // Calculate end time (15 minutes after start for tele-consultation)
  const endDateTime = new Date(startDateTime.getTime() + 15 * 60 * 1000);
  // Calculate alarm time (30 minutes before)
  const alarmDateTime = new Date(startDateTime.getTime() - 30 * 60 * 1000);

  // Format dates for ICS (YYYYMMDDTHHmmssZ format)
  const formatICSDateTime = (date: Date) => {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  };

  const startStr = formatICSDateTime(startDateTime);
  const endStr = formatICSDateTime(endDateTime);

  // Build ICS content
  let description = `Patient: ${patientName}`;
  if (consultChannel) description += `\nChannel: ${consultChannel}`;
  if (meetingLink) description += `\nMeeting Link: ${meetingLink}`;

  const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//NeuroClinic//Tele-Consultation//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:NeuroClinic
X-WR-TIMEZONE:UTC
BEGIN:VEVENT
UID:${Date.now()}@neuroclinic
DTSTAMP:${formatICSDateTime(new Date())}
DTSTART:${startStr}
DTEND:${endStr}
SUMMARY:${title}
DESCRIPTION:${description}
LOCATION:${consultChannel === "Phone Call" ? "Phone Call" : meetingLink || ""}
BEGIN:VALARM
TRIGGER:-PT30M
ACTION:DISPLAY
DESCRIPTION:Tele-Consultation Reminder
END:VALARM
END:VEVENT
END:VCALENDAR`;

  // For mobile devices, open calendar app directly with data URL
  const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
  
  if (isMobile) {
    // Create data URL and open directly (mobile will prompt to open with calendar app)
    const dataUrl = `data:text/calendar;charset=utf-8,${encodeURIComponent(icsContent)}`;
    window.location.href = dataUrl;
  } else {
    // For desktop, use blob download
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tele-consultation-${Date.now()}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

// Helper function to generate proper URL schemes for different consultation channels
function getConsultationUrl(channel: string | null, link: string): string {
  if (!link || !channel) return link;

  const trimmedLink = link.trim();

  // Phone Call - prepend tel: scheme
  if (channel === "Phone Call") {
    // If it's already a tel: link, return as is
    if (trimmedLink.startsWith("tel:")) return trimmedLink;
    // Otherwise prepend tel:
    return `tel:${trimmedLink.replace(/\D/g, "")}`;
  }

  // WhatsApp Video - convert to WhatsApp contact link
  if (channel === "WhatsApp Video") {
    // If it's a phone number, convert to WhatsApp link
    if (/^\d+$/.test(trimmedLink.replace(/\D/g, ""))) {
      const phoneNumber = trimmedLink.replace(/\D/g, "");
      return `https://wa.me/${phoneNumber}`;
    }
    // If it's already a WhatsApp link, return as is
    if (trimmedLink.startsWith("https://wa.me") || trimmedLink.startsWith("whatsapp://")) {
      return trimmedLink;
    }
    // Otherwise return as is (might be a link already)
    return trimmedLink;
  }

  // Google Meet - ensure it's https
  if (channel === "Google Meet") {
    if (trimmedLink.startsWith("meet.google.com") || trimmedLink.startsWith("google.com")) {
      return `https://${trimmedLink}`;
    }
    return trimmedLink;
  }

  // Zoom - convert to Zoom client link or keep as HTTPS link
  if (channel === "Zoom") {
    // If it's a Zoom meeting link, return as is
    if (trimmedLink.startsWith("https://")) {
      return trimmedLink;
    }
    // If it looks like a meeting ID, create zoom meeting link
    if (/^\d{9,11}$/.test(trimmedLink.replace(/\D/g, ""))) {
      const meetingId = trimmedLink.replace(/\D/g, "");
      return `zoommtg://zoom.us/join?confno=${meetingId}`;
    }
    return trimmedLink;
  }

  // Other - return as is
  return trimmedLink;
}

function TeleConsultSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function TeleConsultCard({
  request,
  onApprove,
  onReschedule,
  onCancel,
  onComplete,
}: {
  request: TeleConsultWithPatient;
  onApprove: (id: string) => void;
  onReschedule: (id: string) => void;
  onCancel: (id: string) => void;
  onComplete: (id: string) => void;
}) {
  const age = calculateAge(request.patient.dateOfBirth);

  return (
    <Card data-testid={`card-teleconsult-${request.id}`}>
      <CardContent className="p-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-primary/10 text-primary">
                {getInitials(request.patient.fullName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <Link href={`/patients/${request.patient.id}`}>
                <h3
                  className="font-medium hover:text-primary cursor-pointer"
                  data-testid={`text-patient-name-${request.id}`}
                >
                  {request.patient.fullName}
                </h3>
              </Link>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{age ? `${age} yrs` : "-"}</span>
                <span className="text-muted-foreground/50">|</span>
                <span className="font-mono text-xs">
                  {request.patient.patientCode}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-3">
                <Badge
                  variant="outline"
                  className="text-xs flex items-center gap-1"
                >
                  {request.preferredMode === "Video" ? (
                    <Video className="w-3.5 h-3.5" />
                  ) : (
                    <Phone className="w-3.5 h-3.5" />
                  )}
                  {request.preferredMode}
                </Badge>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  {request.preferredDate
                    ? formatDate(request.preferredDate)
                    : "-"}
                </div>
                {request.preferredTimeSlot && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    {request.preferredTimeSlot}
                  </div>
                )}
              </div>

              {request.confirmedDatetime && (
                <div className="mt-2 text-sm">
                  <span className="text-muted-foreground">Confirmed: </span>
                  <span className="font-medium">
                    {formatDateTimeIST(request.confirmedDatetime)}
                  </span>
                </div>
              )}

              {request.meetingLink && (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <LinkIcon className="w-3.5 h-3.5 text-primary" />
                  <a
                    href={getConsultationUrl(request.consultChannel, request.meetingLink)}
                    target={request.consultChannel === "Phone Call" ? undefined : "_blank"}
                    rel={request.consultChannel === "Phone Call" ? undefined : "noopener noreferrer"}
                    className="text-primary hover:underline truncate max-w-xs"
                    data-testid={`link-meeting-${request.id}`}
                  >
                    {request.meetingLink}
                  </a>
                </div>
              )}

              {request.callInstructions && (
                <div className="mt-2 text-sm text-muted-foreground">
                  {request.callInstructions}
                </div>
              )}

              {request.cancellationReason && (
                <div className="mt-2 text-sm">
                  <span className="text-muted-foreground">Cancellation Reason: </span>
                  <span className="font-medium text-destructive">
                    {request.cancellationReason}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-3">
            <Badge
              className={`${getTeleConsultStatusColor(request.status)} border-0`}
              data-testid={`badge-status-${request.id}`}
            >
              {request.status}
            </Badge>

            <div className="flex flex-wrap gap-2">
              {request.status === "Requested" && (
                <>
                  <Button
                    size="sm"
                    onClick={() => onApprove(request.id)}
                    data-testid={`button-approve-${request.id}`}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onReschedule(request.id)}
                    data-testid={`button-reschedule-${request.id}`}
                  >
                    <CalendarClock className="w-4 h-4 mr-1" />
                    Reschedule
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCancel(request.id)}
                    data-testid={`button-cancel-${request.id}`}
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                </>
              )}
              {request.status === "Approved" && (
                <>
                  <Button
                    size="sm"
                    onClick={() => onComplete(request.id)}
                    data-testid={`button-complete-${request.id}`}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Mark Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onReschedule(request.id)}
                  >
                    <CalendarClock className="w-4 h-4 mr-1" />
                    Reschedule
                  </Button>
                  {request.confirmedDatetime && (
                    <>
                      <a
                        href={generateGoogleCalendarUrl(
                          `Tele-Consultation - ${request.patient.fullName}`,
                          new Date(request.confirmedDatetime),
                          request.meetingLink,
                          request.patient.fullName,
                          request.consultChannel
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          data-testid={`button-add-google-calendar-${request.id}`}
                        >
                          <Calendar className="w-4 h-4 mr-1" />
                          Google Calendar
                        </Button>
                      </a>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (request.confirmedDatetime) {
                            downloadICSFile(
                              `Tele-Consultation - ${request.patient.fullName}`,
                              new Date(request.confirmedDatetime),
                              request.meetingLink,
                              request.patient.fullName,
                              request.consultChannel
                            );
                          }
                        }}
                        data-testid={`button-download-calendar-${request.id}`}
                      >
                        <Download className="w-4 h-4 mr-1" />
                        iOS/Android
                      </Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCancel(request.id)}
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                </>
              )}
            </div>

            <div className="text-xs text-muted-foreground">
              Requested: {formatDateTimeIST(request.requestedDate || new Date())}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function TeleConsults() {
  const { toast } = useToast();
  const [approveDialog, setApproveDialog] = useState<string | null>(null);
  const [rescheduleDialog, setRescheduleDialog] = useState<string | null>(null);
  const [cancelDialog, setCancelDialog] = useState<string | null>(null);
  const [confirmedDatetime, setConfirmedDatetime] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [consultChannel, setConsultChannel] = useState("");
  const [cancelReason, setCancelReason] = useState("");

  const { data: requests, isLoading } = useQuery<TeleConsultWithPatient[]>({
    queryKey: ["/api/tele-consult-requests"],
  });

  const pendingRequests = requests?.filter(
    (r) => r.status === "Requested" || r.status === "Approved"
  );
  const completedRequests = requests?.filter(
    (r) => r.status === "Completed"
  );
  const cancelledRequests = requests?.filter(
    (r) =>
      r.status === "Cancelled by Patient" ||
      r.status === "Cancelled by Doctor" ||
      r.status === "Rescheduled by Doctor"
  );

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: {
        status?: string;
        confirmedDatetime?: string;
        meetingLink?: string | null;
        consultChannel?: string | null;
        notesInternal?: string | null;
        cancellationReason?: string | null;
      };
    }) => {
      await apiRequest("PATCH", `/api/tele-consult-requests/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tele-consult-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setApproveDialog(null);
      setRescheduleDialog(null);
      setCancelDialog(null);
      setConfirmedDatetime("");
      setMeetingLink("");
      setConsultChannel("");
      setCancelReason("");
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
        description: "Failed to update request",
        variant: "destructive",
      });
    },
  });

  const handleApprove = () => {
    if (!approveDialog || !confirmedDatetime) return;

    updateMutation.mutate({
      id: approveDialog,
      data: {
        status: "Approved",
        confirmedDatetime: new Date(confirmedDatetime).toISOString(),
        meetingLink: meetingLink || null,
        consultChannel: consultChannel || null,
      },
    });
    toast({ title: "Consultation approved" });
  };

  const handleReschedule = () => {
    if (!rescheduleDialog || !confirmedDatetime) return;

    updateMutation.mutate({
      id: rescheduleDialog,
      data: {
        status: "Rescheduled by Doctor",
        confirmedDatetime: new Date(confirmedDatetime).toISOString(),
        meetingLink: meetingLink || null,
        consultChannel: consultChannel || null,
      },
    });
    toast({ title: "Consultation rescheduled" });
  };

  const handleCancel = () => {
    if (!cancelDialog) return;

    updateMutation.mutate({
      id: cancelDialog,
      data: {
        status: "Cancelled by Doctor",
        cancellationReason: cancelReason || null,
      },
    });
    toast({ title: "Consultation cancelled" });
  };

  const handleComplete = (id: string) => {
    updateMutation.mutate({
      id,
      data: { status: "Completed" },
    });
    toast({ title: "Consultation marked as complete" });
  };

  if (isLoading) {
    return <TeleConsultSkeleton />;
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tele-Consultations</h1>
          <p className="text-muted-foreground">
            {pendingRequests?.length || 0} pending requests
          </p>
        </div>
      </div>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList>
          <TabsTrigger value="pending" data-testid="tab-pending">
            Pending ({pendingRequests?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-completed">
            Completed ({completedRequests?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="cancelled" data-testid="tab-cancelled">
            Cancelled ({cancelledRequests?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          {pendingRequests && pendingRequests.length > 0 ? (
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-4 pr-4">
                {pendingRequests.map((request) => (
                  <TeleConsultCard
                    key={request.id}
                    request={request}
                    onApprove={(id) => setApproveDialog(id)}
                    onReschedule={(id) => setRescheduleDialog(id)}
                    onCancel={(id) => setCancelDialog(id)}
                    onComplete={handleComplete}
                  />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Video className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="font-medium mb-1">No pending requests</h3>
                <p className="text-sm text-muted-foreground">
                  Tele-consultation requests will appear here
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-6">
          {completedRequests && completedRequests.length > 0 ? (
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-4 pr-4">
                {completedRequests.map((request) => (
                  <TeleConsultCard
                    key={request.id}
                    request={request}
                    onApprove={() => {}}
                    onReschedule={() => {}}
                    onCancel={() => {}}
                    onComplete={() => {}}
                  />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="font-medium mb-1">No completed consultations</h3>
                <p className="text-sm text-muted-foreground">
                  Completed tele-consultations will appear here
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="cancelled" className="mt-6">
          {cancelledRequests && cancelledRequests.length > 0 ? (
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-4 pr-4">
                {cancelledRequests.map((request) => (
                  <TeleConsultCard
                    key={request.id}
                    request={request}
                    onApprove={() => {}}
                    onReschedule={() => {}}
                    onCancel={() => {}}
                    onComplete={() => {}}
                  />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <XCircle className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="font-medium mb-1">No cancelled consultations</h3>
                <p className="text-sm text-muted-foreground">
                  Cancelled tele-consultations will appear here
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!approveDialog} onOpenChange={() => setApproveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Consultation</DialogTitle>
            <DialogDescription>
              Set the confirmed date, time, and meeting details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Confirmed Date & Time *</label>
              <Input
                type="datetime-local"
                value={confirmedDatetime}
                onChange={(e) => setConfirmedDatetime(e.target.value)}
                data-testid="input-confirmed-datetime"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Consultation Channel</label>
              <Select value={consultChannel} onValueChange={setConsultChannel}>
                <SelectTrigger data-testid="select-channel">
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WhatsApp Video">WhatsApp Video</SelectItem>
                  <SelectItem value="Google Meet">Google Meet</SelectItem>
                  <SelectItem value="Zoom">Zoom</SelectItem>
                  <SelectItem value="Phone Call">Phone Call</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Meeting Link</label>
              <Input
                placeholder="https://meet.google.com/..."
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                data-testid="input-meeting-link"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleApprove}
              disabled={!confirmedDatetime || updateMutation.isPending}
              data-testid="button-confirm-approve"
            >
              {updateMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!rescheduleDialog}
        onOpenChange={() => setRescheduleDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Consultation</DialogTitle>
            <DialogDescription>
              Suggest a new date and time for the consultation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">New Date & Time *</label>
              <Input
                type="datetime-local"
                value={confirmedDatetime}
                onChange={(e) => setConfirmedDatetime(e.target.value)}
                data-testid="input-reschedule-datetime"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Consultation Channel</label>
              <Select value={consultChannel} onValueChange={setConsultChannel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WhatsApp Video">WhatsApp Video</SelectItem>
                  <SelectItem value="Google Meet">Google Meet</SelectItem>
                  <SelectItem value="Zoom">Zoom</SelectItem>
                  <SelectItem value="Phone Call">Phone Call</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Meeting Link</label>
              <Input
                placeholder="https://meet.google.com/..."
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleReschedule}
              disabled={!confirmedDatetime || updateMutation.isPending}
              data-testid="button-confirm-reschedule"
            >
              {updateMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Reschedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelDialog} onOpenChange={() => setCancelDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Consultation</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this consultation?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Reason (optional)</label>
              <Textarea
                placeholder="Enter reason for cancellation"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                data-testid="input-cancel-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialog(null)}>
              Keep
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={updateMutation.isPending}
              data-testid="button-confirm-cancel"
            >
              {updateMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Cancel Consultation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
