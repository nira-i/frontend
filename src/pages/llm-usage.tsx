import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetLlmUsage, useGetNiraConfig, useUpdateNiraConfig } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Settings2, Cpu, Loader2, Link as LinkIcon, Database } from "lucide-react";

const configSchema = z.object({
  backend_url: z.string().url("Must be a valid URL (e.g. http://localhost:8000)"),
});

export default function LlmUsage() {
  const { toast } = useToast();
  const { data: usageData, isLoading: isLoadingUsage } = useGetLlmUsage();
  const { data: configData, isLoading: isLoadingConfig } = useGetNiraConfig();
  const updateConfig = useUpdateNiraConfig();

  const form = useForm<z.infer<typeof configSchema>>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      backend_url: "",
    },
  });

  // Init form
  useEffect(() => {
    if (configData?.backend_url) {
      form.reset({ backend_url: configData.backend_url });
    }
  }, [configData, form]);

  const onSubmit = (data: z.infer<typeof configSchema>) => {
    updateConfig.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Configuration saved", description: "Backend URL updated successfully." });
      },
      onError: () => {
        toast({ title: "Update failed", description: "Could not save configuration.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Settings2 className="h-7 w-7 text-primary" />
          Settings & Usage
        </h1>
        <p className="text-muted-foreground mt-2">Manage your connection and monitor AI compute costs.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <Card className="shadow-sm border-primary/10">
            <CardHeader className="bg-primary/5 pb-4 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <LinkIcon className="h-4 w-4" /> Connection
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingConfig ? (
                <div className="space-y-4">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="backend_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Backend URL</FormLabel>
                          <FormControl>
                            <Input placeholder="http://192.168.1.100:8000" {...field} />
                          </FormControl>
                          <FormDescription className="text-xs">
                            The IP address of your Raspberry Pi running NIRA.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex items-center gap-2 text-sm pt-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${configData?.connected ? 'bg-green-500' : 'bg-destructive animate-pulse'}`} />
                      <span className="text-muted-foreground font-medium">
                        {configData?.connected ? 'Connected to local server' : 'Disconnected'}
                      </span>
                    </div>

                    <Button type="submit" className="w-full mt-4" disabled={updateConfig.isPending}>
                      {updateConfig.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Save Config
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-accent-border/50">
            <CardHeader className="bg-accent/30 pb-4 border-b border-accent-border/30">
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="h-4 w-4" /> Active Model
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingConfig ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Provider:</span>
                    <Badge variant="outline" className="font-mono bg-background">
                      {configData?.active_provider || 'OpenAI'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Model:</span>
                    <Badge className="font-mono bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
                      {configData?.active_model || 'gpt-4o-mini'}
                    </Badge>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="shadow-sm h-full">
            <CardHeader className="pb-4 border-b">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Cpu className="h-5 w-5 text-primary" /> LLM Usage History
                  </CardTitle>
                  <CardDescription className="mt-1.5">
                    {usageData?.period || 'Last 30 days'}
                  </CardDescription>
                </div>
                
                {!isLoadingUsage && usageData && (
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground font-medium uppercase tracking-wider mb-1">Est. Cost</div>
                    <div className="text-2xl font-bold text-foreground">
                      ${(usageData.total_cost_usd || 0).toFixed(4)}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {usageData.total_tokens.toLocaleString()} total tokens
                    </div>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-0 p-0">
              {isLoadingUsage ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : usageData?.entries && usageData.entries.length > 0 ? (
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Agent</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead className="text-right">Tokens</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usageData.entries.map((entry, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(entry.timestamp).toLocaleString(undefined, {
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}
                        </TableCell>
                        <TableCell className="font-medium">{entry.agent}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] py-0 font-mono">
                            {entry.model}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          <span className="text-muted-foreground mr-1 text-xs">I/O:</span>
                          {entry.input_tokens}/{entry.output_tokens}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          ${(entry.estimated_cost_usd || 0).toFixed(5)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  <Cpu className="h-8 w-8 mx-auto text-muted mb-3" />
                  <p>No usage data available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}