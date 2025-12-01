import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient } from "@/lib/queryClient";
import { Brain, Mail, Lock, User, LogIn } from "lucide-react";

export default function Auth() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"doctor" | "receptionist">("doctor");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/login";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
          ...(isSignUp && { role }),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Authentication failed");
      }

      toast({ title: "Success", description: isSignUp ? "Account created!" : "Logged in successfully!" });
      
      // Invalidate the auth query cache to force a refresh
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      // Navigate to dashboard
      navigate("/");
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Authentication failed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-purple-50 dark:from-blue-950 dark:via-slate-900 dark:to-purple-950 p-4 relative overflow-hidden">
      {/* Decorative blurred background elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-400 dark:bg-blue-600 opacity-10 blur-3xl rounded-full -translate-x-1/3 -translate-y-1/3"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-400 dark:bg-purple-600 opacity-10 blur-3xl rounded-full translate-x-1/3 translate-y-1/3"></div>
      
      <Card className="w-full max-w-md p-8 space-y-6 relative z-10 shadow-2xl border-0">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Brain className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
            NeuroClinic
          </h1>
          <p className="text-sm text-muted-foreground">
            {isSignUp ? "Join our medical team" : "Welcome back, Dr. Pandey"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-sm font-semibold text-foreground block mb-2.5 flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Email Address
            </label>
            <Input
              type="email"
              placeholder="doctor@neuroclinic.local"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="input-email"
              className="border-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground block mb-2.5 flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Password
            </label>
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="input-password"
              className="border-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900"
            />
          </div>

          {isSignUp && (
            <div>
              <label className="text-sm font-semibold text-foreground block mb-2.5 flex items-center gap-2">
                <User className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Select Your Role
              </label>
              <Select value={role} onValueChange={(val) => setRole(val as "doctor" | "receptionist")}>
                <SelectTrigger data-testid="select-role" className="border-2 border-slate-200 dark:border-slate-700 focus:border-purple-500 dark:focus:border-purple-400">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="doctor">👨‍⚕️ Doctor (Admin)</SelectItem>
                  <SelectItem value="receptionist">👩‍💼 Receptionist (Staff)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-2.5 rounded-lg transition-all duration-200 transform hover:shadow-lg" 
            disabled={loading}
            data-testid="button-submit"
          >
            {loading ? "Loading..." : isSignUp ? "Create Account" : (
              <span className="flex items-center justify-center gap-2">
                <LogIn className="w-4 h-4" />
                Sign In
              </span>
            )}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-3 bg-card text-muted-foreground font-medium">Or continue with</span>
          </div>
        </div>

        <Button 
          type="button" 
          variant="outline" 
          className="w-full border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
          onClick={() => window.location.href = "/api/login"}
          data-testid="button-replit-auth"
        >
          🔐 Replit Auth
        </Button>

        <p className="text-center text-sm text-muted-foreground pt-2">
          {isSignUp ? "Already have an account? " : "Don't have an account? "}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setEmail("");
              setPassword("");
            }}
            className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent font-semibold hover:opacity-80 transition-opacity"
            data-testid="button-toggle-auth"
          >
            {isSignUp ? "Login here" : "Sign up here"}
          </button>
        </p>
      </Card>
    </div>
  );
}
