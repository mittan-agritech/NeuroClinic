import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Plus, Trash2, Microscope } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const testFormSchema = z.object({
  testName: z.string().min(1, "Test name is required"),
  testType: z.string().optional(),
  unit: z.string().optional(),
  normalRangeLow: z.string().optional(),
  normalRangeHigh: z.string().optional(),
  commonValues: z.string().optional(),
  description: z.string().optional(),
});

type TestFormValues = z.infer<typeof testFormSchema>;

interface TestLibraryItem {
  id: string;
  testName: string;
  testType?: string;
  unit?: string;
  normalRangeLow?: string;
  normalRangeHigh?: string;
  commonValues?: string[];
  description?: string;
}

export default function Tests() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const isDoctorUser = user?.role === "doctor";

  const { data: tests, isLoading } = useQuery<TestLibraryItem[]>({
    queryKey: ["/api/tests"],
  });

  const form = useForm<TestFormValues>({
    resolver: zodResolver(testFormSchema),
    defaultValues: {
      testName: "",
      testType: "",
      unit: "",
      normalRangeLow: "",
      normalRangeHigh: "",
      commonValues: "",
      description: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: TestFormValues) => {
      const payload = {
        testName: values.testName,
        testType: values.testType || null,
        unit: values.unit || null,
        normalRangeLow: values.normalRangeLow || null,
        normalRangeHigh: values.normalRangeHigh || null,
        commonValues: values.commonValues ? values.commonValues.split(",").map(s => s.trim()).filter(Boolean) : [],
        description: values.description || null,
      };
      
      if (editingId) {
        await apiRequest("PATCH", `/api/tests/${editingId}`, payload);
      } else {
        await apiRequest("POST", "/api/tests", payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests"] });
      toast({
        title: editingId ? "Test updated" : "Test added",
        description: editingId ? "Test has been updated successfully." : "New test has been added to your library.",
      });
      form.reset();
      setEditingId(null);
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save test. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/tests/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      toast({
        title: "Test deleted",
        description: "Test has been removed from your library.",
      });
    },
  });

  const handleEdit = (test: TestLibraryItem) => {
    setEditingId(test.id);
    form.reset({
      testName: test.testName,
      testType: test.testType || "",
      unit: test.unit || "",
      normalRangeLow: test.normalRangeLow || "",
      normalRangeHigh: test.normalRangeHigh || "",
      commonValues: test.commonValues?.join(", ") || "",
      description: test.description || "",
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
            Test Library
          </h1>
          <p className="text-muted-foreground">Manage medical tests and diagnostic procedures</p>
        </div>

        {isDoctorUser && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleAddNew} className="bg-gradient-to-r from-blue-500 to-purple-600">
                <Plus className="w-4 h-4 mr-2" />
                Add Test
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Test" : "Add New Test"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Update test details" : "Add a new medical test to your library"}
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="testName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Test Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Complete Blood Count, MRI Brain" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="testType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Test Type</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Blood, Imaging, ECG" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., mg/dL, mmol/L" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="normalRangeLow"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Normal Range Low</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 70" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="normalRangeHigh"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Normal Range High</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 100" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="commonValues"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Common Values (comma-separated)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., 80, 90, 100" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Complete blood count for anemia screening" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : editingId ? "Update Test" : "Add Test"}
                </Button>
              </form>
            </Form>
          </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4">
        {tests && tests.length > 0 ? (
          tests.map((test) => (
            <Card key={test.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <Microscope className="w-5 h-5 text-primary" />
                      {test.testName}
                    </CardTitle>
                    {test.description && (
                      <p className="text-sm text-muted-foreground mt-1">{test.description}</p>
                    )}
                  </div>
                  {isDoctorUser && (
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(test)}
                        data-testid={`button-edit-test-${test.id}`}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate(test.id)}
                        data-testid={`button-delete-test-${test.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {test.testType && <Badge variant="secondary">{test.testType}</Badge>}
                  {test.unit && (
                    <Badge variant="outline">
                      Unit: {test.unit}
                    </Badge>
                  )}
                </div>
                {(test.normalRangeLow || test.normalRangeHigh) && (
                  <p className="text-sm text-muted-foreground">
                    Normal Range: {test.normalRangeLow || "N/A"} - {test.normalRangeHigh || "N/A"}
                  </p>
                )}
                {test.commonValues && test.commonValues.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Common Values:</p>
                    <div className="flex flex-wrap gap-1">
                      {test.commonValues.map((val) => (
                        <Badge key={val} variant="outline" className="text-xs">
                          {val}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Microscope className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="font-medium mb-1">No tests added yet</h3>
              <p className="text-sm text-muted-foreground">Create your first medical test library entry</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
