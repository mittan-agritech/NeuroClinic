import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  Plus,
  Filter,
  Phone,
  Calendar,
  MoreVertical,
  Eye,
  CalendarPlus,
  Users,
  ArrowUpDown,
} from "lucide-react";
import { calculateAge, formatDate, getInitials } from "@/lib/utils";
import type { Patient, Visit } from "@shared/schema";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";

interface PatientWithLastVisit extends Patient {
  lastVisit?: Visit;
}

function PatientDirectorySkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-32" />
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-[300px]" />
            <Skeleton className="h-10 w-[150px]" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PatientDirectory() {
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("all");

  const { data: patients, isLoading } = useQuery<PatientWithLastVisit[]>({
    queryKey: ["/api/patients"],
  });

  const { data: diagnosisTags } = useQuery<string[]>({
    queryKey: ["/api/diagnosis-tags"],
  });

  const filteredPatients = patients?.filter((patient) => {
    const searchLower = search.toLowerCase();
    const matchesSearch =
      !search ||
      patient.fullName.toLowerCase().includes(searchLower) ||
      patient.patientCode.toLowerCase().includes(searchLower) ||
      patient.primaryPhone?.includes(search);

    if (tagFilter !== "all") {
      const hasTag = patient.lastVisit?.diagnosisTags?.includes(tagFilter);
      return matchesSearch && hasTag;
    }

    return matchesSearch;
  });

  if (isLoading) {
    return <PatientDirectorySkeleton />;
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Patient Directory</h1>
          <p className="text-muted-foreground">
            {patients?.length || 0} patients registered
          </p>
        </div>
        <Link href="/patients/new">
          <Button data-testid="button-add-patient">
            <Plus className="w-4 h-4 mr-2" />
            Add Patient
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative flex-1 w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, code, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-patients"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={tagFilter} onValueChange={setTagFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-tag-filter">
                  <SelectValue placeholder="Filter by diagnosis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Diagnoses</SelectItem>
                  {diagnosisTags?.map((tag) => (
                    <SelectItem key={tag} value={tag}>
                      {tag}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredPatients && filteredPatients.length > 0 ? (
            <ScrollArea className="h-[calc(100vh-300px)]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[300px]">
                      <Button variant="ghost" size="sm" className="h-8 -ml-3">
                        Patient
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Last Visit</TableHead>
                    <TableHead>Next Visit</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatients.map((patient) => {
                    const age = calculateAge(patient.dateOfBirth);
                    return (
                      <TableRow
                        key={patient.id}
                        data-testid={`row-patient-${patient.id}`}
                      >
                        <TableCell>
                          <Link href={`/patients/${patient.id}`}>
                            <div className="flex items-center gap-3 cursor-pointer hover:opacity-80">
                              <Avatar className="h-9 w-9">
                                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                  {getInitials(patient.fullName)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p
                                  className="font-medium"
                                  data-testid={`text-name-${patient.id}`}
                                >
                                  {patient.fullName}
                                </p>
                                <p
                                  className="text-xs text-muted-foreground font-mono"
                                  data-testid={`text-code-${patient.id}`}
                                >
                                  {patient.patientCode}
                                </p>
                              </div>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell>
                          <span data-testid={`text-age-${patient.id}`}>
                            {age ? `${age} yrs` : "-"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                            <span data-testid={`text-phone-${patient.id}`}>
                              {patient.primaryPhone || "-"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                            <span data-testid={`text-last-visit-${patient.id}`}>
                              {patient.lastVisit
                                ? formatDate(patient.lastVisit.visitDate)
                                : "-"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span data-testid={`text-next-visit-${patient.id}`}>
                            {patient.lastVisit?.nextVisitDate
                              ? formatDate(patient.lastVisit.nextVisitDate)
                              : "-"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {patient.lastVisit?.diagnosisTags
                              ?.slice(0, 2)
                              .map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {tag}
                                </Badge>
                              ))}
                            {(patient.lastVisit?.diagnosisTags?.length || 0) >
                              2 && (
                              <Badge variant="outline" className="text-xs">
                                +
                                {(patient.lastVisit?.diagnosisTags?.length ||
                                  0) - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                data-testid={`button-menu-${patient.id}`}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/patients/${patient.id}`}>
                                  <Eye className="w-4 h-4 mr-2" />
                                  View Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link
                                  href={`/patients/${patient.id}/visits/new`}
                                >
                                  <CalendarPlus className="w-4 h-4 mr-2" />
                                  New Visit
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="font-medium mb-1">
                {search ? "No patients found" : "No patients registered"}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search
                  ? "Try adjusting your search or filters"
                  : "Start by adding your first patient"}
              </p>
              {!search && (
                <Link href="/patients/new">
                  <Button data-testid="button-add-first-patient">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Patient
                  </Button>
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
