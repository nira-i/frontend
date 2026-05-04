import { useState } from "react";
import { useListFamilyMembers, useGetMemberHealthSummary, getGetMemberHealthSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, HeartPulse, Droplet, Moon, Calendar, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: familyData, isLoading: isLoadingFamily } = useListFamilyMembers();
  const members = familyData?.members || [];
  
  const [selectedMember, setSelectedMember] = useState<string>("");

  // Auto-select first member when loaded
  if (members.length > 0 && !selectedMember && !isLoadingFamily) {
    setSelectedMember(members[0].name);
  }

  const { data: summary, isLoading: isLoadingSummary } = useGetMemberHealthSummary(selectedMember, {
    query: {
      enabled: !!selectedMember,
      queryKey: getGetMemberHealthSummaryQueryKey(selectedMember)
    }
  });

  const getRecordIcon = (type: string) => {
    switch (type) {
      case "blood_pressure": return <HeartPulse className="h-5 w-5 text-destructive" />;
      case "blood_glucose": return <Droplet className="h-5 w-5 text-blue-500" />;
      case "heart_rate": return <Activity className="h-5 w-5 text-orange-500" />;
      case "sleep": return <Moon className="h-5 w-5 text-indigo-500" />;
      default: return <Activity className="h-5 w-5 text-primary" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome to NIRA</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Your family's private AI health assistant, running locally and securely.
        </p>
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-primary">Family Health Overview</h2>
          <p className="text-sm text-muted-foreground mt-1">Select a family member to view their recent health records and stats.</p>
        </div>
        <div className="w-full sm:w-64 shrink-0">
          {isLoadingFamily ? (
            <Skeleton className="h-10 w-full rounded-md" />
          ) : members.length > 0 ? (
            <Select value={selectedMember} onValueChange={setSelectedMember}>
              <SelectTrigger className="w-full bg-background shadow-sm hover-elevate border-primary/20">
                <SelectValue placeholder="Select family member" />
              </SelectTrigger>
              <SelectContent>
                {members.map(member => (
                  <SelectItem key={member.name} value={member.name}>
                    {member.name} {member.age ? `(${member.age}yo)` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="text-sm text-muted-foreground bg-muted p-2 rounded text-center">
              No family members found
            </div>
          )}
        </div>
      </div>

      {selectedMember ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="col-span-full shadow-sm">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Recent Records for {selectedMember}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingSummary ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : summary?.recent_records && summary.recent_records.length > 0 ? (
                <div className="space-y-6">
                  {summary.recent_records.map((record, i) => (
                    <div key={i} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="mt-1 shrink-0 p-2 bg-background rounded-full shadow-sm border">
                        {getRecordIcon(record.record_type)}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-foreground capitalize">
                            {record.record_type.replace('_', ' ')}
                          </p>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(record.record_date).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-2xl font-bold text-primary tracking-tight">
                          {record.value_display}
                        </p>
                        {record.notes && (
                          <p className="text-sm text-muted-foreground mt-2 bg-muted p-2 rounded-md">
                            "{record.notes}"
                          </p>
                        )}
                        {record.category && (
                          <span className="inline-flex mt-2 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-primary/10 text-primary border-primary/20">
                            {record.category}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-4">
                    <Activity className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground">No recent records</h3>
                  <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
                    There are no health records logged for {selectedMember} yet. Use the Data Entry page to add some.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="shadow-sm bg-accent/30 border-accent-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Health Incidents</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <Skeleton className="h-10 w-16" />
              ) : (
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-bold text-foreground">
                    {summary?.incidents_count || 0}
                  </span>
                  <span className="text-sm text-muted-foreground mb-1">recent alerts</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm bg-primary/5 border-primary/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-muted-foreground">Last Exercise</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <Skeleton className="h-10 w-32" />
              ) : (
                <div className="flex items-end gap-2">
                  <span className="text-xl font-bold text-foreground">
                    {summary?.last_exercise_date ? new Date(summary.last_exercise_date).toLocaleDateString() : 'None recorded'}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : !isLoadingFamily && (
        <div className="text-center py-16 border-2 border-dashed rounded-xl bg-muted/20">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4 text-primary">
            <HeartPulse className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">No Family Members</h2>
          <p className="text-muted-foreground mt-2 max-w-md mx-auto">
            Get started by adding family members through NIRA chat or the API.
          </p>
        </div>
      )}
    </div>
  );
}