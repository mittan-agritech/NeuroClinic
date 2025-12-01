import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@shared/schema";

function SettingsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <Skeleton className="h-8 w-32" />
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function Settings() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [consultationFee, setConsultationFee] = useState("2000");
  const [isSaving, setIsSaving] = useState(false);

  const { isLoading, refetch } = useQuery({
    queryKey: ["/api/settings/consultation_fee"],
    queryFn: async () => {
      const response = await fetch("/api/settings/consultation_fee");
      if (!response.ok) return null;
      const data = await response.json();
      setConsultationFee(data.value || "2000");
      return data;
    },
    enabled: !!user?.email && user.role === "doctor",
    staleTime: 0,
  });

  if (!user) {
    return <SettingsSkeleton />;
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/auth/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName }),
      });

      if (!response.ok) {
        throw new Error("Failed to update profile");
      }

      toast({ title: "Profile updated successfully" });
    } catch (error) {
      toast({ 
        title: "Failed to update profile", 
        variant: "destructive" 
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveFee = async () => {
    if (!consultationFee || isNaN(Number(consultationFee))) {
      toast({ title: "Please enter a valid fee amount", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const response = await fetch("/api/settings/consultation_fee", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: consultationFee }),
      });

      if (!response.ok) {
        throw new Error("Failed to update fee");
      }

      toast({ title: "Consultation fee updated successfully" });
      refetch();
    } catch (error) {
      toast({ 
        title: "Failed to update consultation fee", 
        variant: "destructive" 
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>Update your profile details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <div className="px-3 py-2 rounded-md bg-muted text-sm">
              {user.email || "-"}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="firstName" className="text-sm font-medium">
                First Name
              </label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                data-testid="input-first-name"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="lastName" className="text-sm font-medium">
                Last Name
              </label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                data-testid="input-last-name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <div className="px-3 py-2 rounded-md bg-muted text-sm">
              {user.role === "doctor" ? "Doctor" : "Staff"}
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={isSaving}
            data-testid="button-save-settings"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>

      {user.role === "doctor" && (
        <Card>
          <CardHeader>
            <CardTitle>Clinic Settings</CardTitle>
            <CardDescription>Manage your clinic preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="consultationFee" className="text-sm font-medium">
                Default Consultation Fee (₹)
              </label>
              <Input
                id="consultationFee"
                type="number"
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
                placeholder="2000"
                data-testid="input-consultation-fee"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground">
                This fee will be applied to new consultation visits. Follow-up visits remain free within 48 hours.
              </p>
            </div>

            <Button
              onClick={handleSaveFee}
              disabled={isSaving || isLoading}
              data-testid="button-save-fee"
            >
              {isSaving ? "Saving..." : "Save Fee"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
