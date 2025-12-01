import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format, startOfDay, endOfDay, parseISO, isWithinInterval, formatISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CalendarIcon,
  Video,
  Phone,
  Stethoscope,
  Clock,
  Filter,
  Calendar as CalendarListIcon,
} from "lucide-react";
import {
  formatTime,
  calculateAge,
  getStatusColor,
  getPaymentStatusColor,
  formatCurrency,
  cn,
} from "@/lib/utils";
import { formatTimeIST } from "@/lib/timezone";
import type { Visit, Patient, Payment } from "@shared/schema";
import { visitStatuses, visitTypes } from "@shared/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface VisitWithDetails extends Visit {
  patient: Patient;
  payment?: Payment;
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

function VisitsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-32" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function Visits() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const { data: visits, isLoading } = useQuery<VisitWithDetails[]>({
    queryKey: ["/api/visits"],
  });

  const filteredVisits = visits?.filter((visit) => {
    const matchesStatus = statusFilter === "all" || visit.status === statusFilter;
    const matchesType = typeFilter === "all" || visit.visitType === typeFilter;
    
    let matchesDate = true;
    if (selectedDate) {
      // Extract date portion (YYYY-MM-DD) from visit date ISO string and compare
      const visitDateStr = (visit.visitDate as unknown as string).split("T")[0];
      const selectedDateStr = formatISO(selectedDate, { representation: "date" });
      matchesDate = visitDateStr === selectedDateStr;
    }

    return matchesStatus && matchesType && matchesDate;
  });

  const sortedVisits = filteredVisits?.sort(
    (a, b) => new Date(a.visitDate).getTime() - new Date(b.visitDate).getTime()
  );

  if (isLoading) {
    return <VisitsSkeleton />;
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Visits</h1>
          <p className="text-muted-foreground">
            {filteredVisits?.length || 0} visits found
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "justify-start text-left font-normal",
                  !selectedDate && "text-muted-foreground"
                )}
                data-testid="button-date-picker"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                initialFocus
              />
              <div className="p-2 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => setSelectedDate(undefined)}
                >
                  Clear date
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]" data-testid="select-status-filter">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {visitStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[130px]" data-testid="select-type-filter">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {visitTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {sortedVisits && sortedVisits.length > 0 ? (
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="space-y-4 pr-4">
            {sortedVisits.map((visit) => {
              const age = calculateAge(visit.patient.dateOfBirth);
              return (
                <Card key={visit.id} data-testid={`card-visit-${visit.id}`}>
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {visit.patient.fullName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <Link href={`/patients/${visit.patient.id}`}>
                            <h3
                              className="font-medium hover:text-primary cursor-pointer"
                              data-testid={`text-patient-name-${visit.id}`}
                            >
                              {visit.patient.fullName}
                            </h3>
                          </Link>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{age ? `${age} yrs` : "-"}</span>
                            <span className="text-muted-foreground/50">|</span>
                            <span className="font-mono text-xs">
                              {visit.patient.patientCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant="outline"
                              className="text-xs flex items-center gap-1"
                            >
                              <VisitTypeIcon type={visit.visitType} />
                              {visit.visitType}
                            </Badge>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Clock className="w-3.5 h-3.5" />
                              {formatTime(visit.visitDate)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Badge
                          className={`${getStatusColor(visit.status)} border-0`}
                          data-testid={`badge-status-${visit.id}`}
                        >
                          {visit.status}
                        </Badge>

                        {visit.payment && (
                          <div className="flex items-center gap-2">
                            <span
                              className="text-sm font-medium"
                              data-testid={`text-amount-${visit.id}`}
                            >
                              {formatCurrency(visit.payment.amount)}
                            </span>
                            <Badge
                              className={`${getPaymentStatusColor(visit.payment.paymentStatus)} border-0 text-xs`}
                            >
                              {visit.payment.paymentStatus}
                            </Badge>
                          </div>
                        )}

                        <Link href={`/patients/${visit.patient.id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            data-testid={`button-view-${visit.id}`}
                          >
                            View Patient
                          </Button>
                        </Link>
                      </div>
                    </div>

                    {visit.chiefComplaint && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium">Chief Complaint:</span>{" "}
                          {visit.chiefComplaint}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CalendarListIcon className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-medium mb-1">No visits found</h3>
            <p className="text-sm text-muted-foreground">
              {selectedDate
                ? `No visits scheduled for ${format(selectedDate, "PPP")}`
                : "No visits match your filters"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
