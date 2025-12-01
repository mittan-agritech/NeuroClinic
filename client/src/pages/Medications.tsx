import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Plus, Trash2, Pill } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const medicationFormSchema = z.object({
  drugName: z.string().min(1, "Drug name is required"),
  strength: z.string().optional(),
  form: z.string().optional(),
  route: z.string().optional(),
  commonDosages: z.string().optional(),
  commonFrequencies: z.string().optional(),
});

type MedicationFormValues = z.infer<typeof medicationFormSchema>;

interface MedicationLibraryItem {
  id: string;
  drugName: string;
  strength?: string;
  form?: string;
  route?: string;
  commonDosages?: string[];
  commonFrequencies?: string[];
}

export default function Medications() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const isDoctorUser = user?.role === "doctor";

  const { data: medications, isLoading } = useQuery<MedicationLibraryItem[]>({
    queryKey: ["/api/medications"],
  });

  const form = useForm<MedicationFormValues>({
    resolver: zodResolver(medicationFormSchema),
    defaultValues: {
      drugName: "",
      strength: "",
      form: "",
      route: "",
      commonDosages: "",
      commonFrequencies: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: MedicationFormValues) => {
      const payload = {
        drugName: values.drugName,
        strength: values.strength || null,
        form: values.form || null,
        route: values.route || null,
        commonDosages: values.commonDosages ? values.commonDosages.split(",").map(s => s.trim()).filter(Boolean) : [],
        commonFrequencies: values.commonFrequencies ? values.commonFrequencies.split(",").map(s => s.trim()).filter(Boolean) : [],
      };
      
      if (editingId) {
        await apiRequest("PATCH", `/api/medications/${editingId}`, payload);
      } else {
        await apiRequest("POST", "/api/medications", payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medications"] });
      toast({
        title: editingId ? "Medication updated" : "Medication added",
        description: editingId ? "Medication has been updated successfully." : "New medication has been added to your library.",
      });
      form.reset();
      setEditingId(null);
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save medication. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/medications/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      toast({
        title: "Medication deleted",
        description: "Medication has been removed from your library.",
      });
    },
  });

  const handleEdit = (med: MedicationLibraryItem) => {
    setEditingId(med.id);
    form.reset({
      drugName: med.drugName,
      strength: med.strength || "",
      form: med.form || "",
      route: med.route || "",
      commonDosages: med.commonDosages?.join(", ") || "",
      commonFrequencies: med.commonFrequencies?.join(", ") || "",
    });
    setOpen(true);
  };

  const handleAddNew = () => {
    setEditingId(null);
    form.reset();
    setOpen(true);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
            Medication Library
          </h1>
          <p className="text-muted-foreground">Manage your medications for quick recommendations</p>
        </div>

        {isDoctorUser && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleAddNew} className="bg-gradient-to-r from-blue-500 to-purple-600">
                <Plus className="w-4 h-4 mr-2" />
                Add Medication
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Medication" : "Add New Medication"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Update medication details" : "Add a new medication to your library for quick recommendations"}
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="drugName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Drug Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Ibuprofen, Aspirin" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="strength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Strength</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 500mg, 10ml" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="form"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Form</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Tablet, Syrup" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="route"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Route</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Oral, IV" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="commonDosages"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Common Dosages (comma-separated)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., 250mg, 500mg, 1g" {...field} />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">Add dosages you commonly prescribe</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="commonFrequencies"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Common Frequencies (comma-separated)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Once daily, Twice daily, As needed" {...field} />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">Add frequencies you commonly prescribe</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3 justify-end pt-4">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} className="bg-gradient-to-r from-blue-500 to-purple-600">
                    {createMutation.isPending ? "Saving..." : "Save Medication"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
          </Dialog>
        )}
      </div>

      {medications && medications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Pill className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
            <h3 className="font-medium mb-2">No medications yet</h3>
            <p className="text-muted-foreground mb-4">Add medications to your library for quick recommendations</p>
            {isDoctorUser && (
              <Button onClick={handleAddNew} className="bg-gradient-to-r from-blue-500 to-purple-600">
                <Plus className="w-4 h-4 mr-2" />
                Add First Medication
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {medications?.map((med) => (
            <Card key={med.id} className="hover-elevate">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{med.drugName}</h3>
                      {med.strength && <Badge variant="secondary">{med.strength}</Badge>}
                      {med.form && <Badge variant="outline">{med.form}</Badge>}
                    </div>
                    
                    {(med.commonDosages || med.commonFrequencies) && (
                      <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
                        {med.commonDosages && med.commonDosages.length > 0 && (
                          <div className="p-2 bg-blue-50 dark:bg-blue-950/20 rounded">
                            <p className="text-xs text-muted-foreground mb-1">Common Dosages:</p>
                            <p className="font-medium">{med.commonDosages.join(", ")}</p>
                          </div>
                        )}
                        {med.commonFrequencies && med.commonFrequencies.length > 0 && (
                          <div className="p-2 bg-purple-50 dark:bg-purple-950/20 rounded">
                            <p className="text-xs text-muted-foreground mb-1">Common Frequencies:</p>
                            <p className="font-medium">{med.commonFrequencies.join(", ")}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isDoctorUser && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(med)}
                        data-testid={`button-edit-medication-${med.id}`}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(med.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-medication-${med.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
