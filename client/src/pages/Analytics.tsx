import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, DollarSign, Users, Calendar, Pill, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface AnalyticsData {
  earnings: { date: string; amount: number; count: number }[];
  patients: { date: string; newPatients: number; totalVisits: number }[];
  ailments: { name: string; count: number }[];
  medications: { name: string; count: number; commonFrequencies: string[]; commonDosages: string[] }[];
  visitTypes: { type: string; count: number }[];
  summary: {
    totalEarnings: number;
    totalVisits: number;
    newPatients: number;
    uniqueAilments: number;
    averageEarningsPerVisit: number;
    visitCompletionRate: number;
  };
}

export default function Analytics() {
  const [dateRange, setDateRange] = useState<"week" | "month" | "custom">("month");
  const [startDate, setStartDate] = useState(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState(new Date());

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", { startDate: startDate.toISOString(), endDate: endDate.toISOString() }],
    queryFn: async () => {
      const res = await fetch(`/api/analytics?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`);
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
  });

  const handleDateRangeChange = (range: string) => {
    const now = new Date();
    setDateRange(range as "week" | "month" | "custom");
    
    if (range === "week") {
      setStartDate(startOfWeek(now, { weekStartsOn: 1 }));
      setEndDate(endOfWeek(now, { weekStartsOn: 1 }));
    } else if (range === "month") {
      setStartDate(startOfMonth(now));
      setEndDate(endOfMonth(now));
    }
  };

  const COLORS = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4"];

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
            Analytics & Reports
          </h1>
        </div>

        {/* Date Range Selector */}
        <div className="flex flex-wrap gap-2">
          <Button 
            variant={dateRange === "week" ? "default" : "outline"}
            onClick={() => handleDateRangeChange("week")}
            className={dateRange === "week" ? "bg-gradient-to-r from-blue-500 to-purple-600" : ""}
          >
            This Week
          </Button>
          <Button 
            variant={dateRange === "month" ? "default" : "outline"}
            onClick={() => handleDateRangeChange("month")}
            className={dateRange === "month" ? "bg-gradient-to-r from-blue-500 to-purple-600" : ""}
          >
            This Month
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">
          {format(startDate, "MMM dd, yyyy")} to {format(endDate, "MMM dd, yyyy")}
        </p>
      </div>

      {/* Key Metrics */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <Card className="hover-elevate">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Earnings</p>
                  <p className="text-2xl font-bold">₹{analytics.summary.totalEarnings.toLocaleString()}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Visits</p>
                  <p className="text-2xl font-bold">{analytics.summary.totalVisits}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">New Patients</p>
                  <p className="text-2xl font-bold">{analytics.summary.newPatients}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg per Visit</p>
                  <p className="text-2xl font-bold">₹{analytics.summary.averageEarningsPerVisit.toLocaleString()}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Ailments</p>
                  <p className="text-2xl font-bold">{analytics.summary.uniqueAilments}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completion</p>
                  <p className="text-2xl font-bold">{(analytics.summary.visitCompletionRate * 100).toFixed(0)}%</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Earnings Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Earnings Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analytics?.earnings || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Legend />
                <Line type="monotone" dataKey="amount" stroke="#3b82f6" name="Earnings" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Visit Count Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Visit Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics?.patients || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalVisits" fill="#8b5cf6" name="Total Visits" />
                <Bar dataKey="newPatients" fill="#ec4899" name="New Patients" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Ailments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Ailments</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={analytics?.ailments?.slice(0, 5) || []} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name}: ${value}`} outerRadius={80} fill="#8884d8" dataKey="count">
                  {(analytics?.ailments?.slice(0, 5) || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Visit Types Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Visit Types</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics?.visitTypes || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Medications */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Top Prescribed Medications</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics?.medications?.slice(0, 8) || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={150} />
                <Tooltip />
                <Bar dataKey="count" fill="#f59e0b" name="Prescriptions" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Medication Details with Dosage & Frequency */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Medication Details - Dosage & Frequency Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {analytics?.medications?.slice(0, 10).map((med, idx) => (
                <div key={idx} className="p-4 border border-blue-100 dark:border-blue-900/30 rounded-lg bg-blue-50/30 dark:bg-blue-950/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-blue-900 dark:text-blue-100">{med.name}</h4>
                    <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-sm font-medium">{med.count} prescriptions</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="p-2 bg-white dark:bg-slate-900/30 rounded border border-blue-200 dark:border-blue-800">
                      <p className="text-muted-foreground text-xs mb-1">Common Dosages:</p>
                      <p className="font-medium">
                        {med.commonDosages.length > 0 ? med.commonDosages.join(", ") : "Not specified"}
                      </p>
                    </div>
                    
                    <div className="p-2 bg-white dark:bg-slate-900/30 rounded border border-purple-200 dark:border-purple-800">
                      <p className="text-muted-foreground text-xs mb-1">Common Frequencies:</p>
                      <p className="font-medium">
                        {med.commonFrequencies.length > 0 ? med.commonFrequencies.join(", ") : "Not specified"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
