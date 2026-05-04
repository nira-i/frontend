import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useListFamilyMembers, useSubmitDataEntry, getGetMemberHealthSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Bot, FileText, Loader2, Send } from "lucide-react";

const nlSchema = z.object({
  member_name: z.string().min(1, "Please select a family member"),
  text: z.string().min(3, "Please enter some details"),
});

const structuredSchema = z.object({
  member_name: z.string().min(1, "Please select a family member"),
  entry_type: z.enum(["health", "meal", "exercise", "fridge"]),
  value: z.string().min(1, "Value is required"),
  notes: z.string().optional(),
});

export default function DataEntry() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: familyData, isLoading: isLoadingFamily } = useListFamilyMembers();
  const members = familyData?.members || [];
  
  const submitMutation = useSubmitDataEntry();

  const nlForm = useForm<z.infer<typeof nlSchema>>({
    resolver: zodResolver(nlSchema),
    defaultValues: {
      member_name: "",
      text: "",
    },
  });

  const structuredForm = useForm<z.infer<typeof structuredSchema>>({
    resolver: zodResolver(structuredSchema),
    defaultValues: {
      member_name: "",
      entry_type: "health",
      value: "",
      notes: "",
    },
  });

  const onNlSubmit = (data: z.infer<typeof nlSchema>) => {
    submitMutation.mutate({
      data: {
        entry_type: "natural_language",
        member_name: data.member_name,
        text: data.text
      }
    }, {
      onSuccess: (res) => {
        toast({ title: "Entry saved", description: res.message });
        nlForm.reset({ ...nlForm.getValues(), text: "" });
        queryClient.invalidateQueries({ queryKey: getGetMemberHealthSummaryQueryKey(data.member_name) });
      },
      onError: (err) => {
        toast({ title: "Failed to save", description: "There was an error saving your entry.", variant: "destructive" });
      }
    });
  };

  const onStructuredSubmit = (data: z.infer<typeof structuredSchema>) => {
    submitMutation.mutate({
      data: {
        entry_type: data.entry_type,
        member_name: data.member_name,
        structured_data: {
          value: data.value,
          notes: data.notes
        }
      }
    }, {
      onSuccess: (res) => {
        toast({ title: "Entry saved", description: res.message });
        structuredForm.reset({ ...structuredForm.getValues(), value: "", notes: "" });
        queryClient.invalidateQueries({ queryKey: getGetMemberHealthSummaryQueryKey(data.member_name) });
      },
      onError: (err) => {
        toast({ title: "Failed to save", description: "There was an error saving your entry.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Data Entry</h1>
        <p className="text-muted-foreground mt-2">Log health metrics, meals, and exercise.</p>
      </div>

      <Tabs defaultValue="nl" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="nl" className="flex items-center gap-2">
            <Bot className="h-4 w-4" />
            Natural Language
          </TabsTrigger>
          <TabsTrigger value="structured" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Structured Form
          </TabsTrigger>
        </TabsList>

        <TabsContent value="nl">
          <Card className="shadow-sm border-primary/20">
            <CardHeader className="bg-primary/5 border-b pb-4">
              <CardTitle>Tell NIRA what happened</CardTitle>
              <CardDescription>
                Just type naturally. NIRA will understand and extract the data automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <Form {...nlForm}>
                <form onSubmit={nlForm.handleSubmit(onNlSubmit)} className="space-y-6">
                  <FormField
                    control={nlForm.control}
                    name="member_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Family Member</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select who this is about" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {members.map(member => (
                              <SelectItem key={member.name} value={member.name}>
                                {member.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={nlForm.control}
                    name="text"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>What happened?</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="e.g. Alice had 120/80 blood pressure this morning" 
                            className="min-h-[120px] resize-y"
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Mention the measurement, time, or what was eaten.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full hover-elevate" 
                    disabled={submitMutation.isPending}
                  >
                    {submitMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                    ) : (
                      <><Send className="mr-2 h-4 w-4" /> Submit to NIRA</>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="structured">
          <Card className="shadow-sm">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle>Structured Entry</CardTitle>
              <CardDescription>
                Manually select the fields to log a record.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <Form {...structuredForm}>
                <form onSubmit={structuredForm.handleSubmit(onStructuredSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={structuredForm.control}
                      name="member_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Family Member</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select member" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {members.map(member => (
                                <SelectItem key={member.name} value={member.name}>
                                  {member.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={structuredForm.control}
                      name="entry_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Record Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="health">Health Metric</SelectItem>
                              <SelectItem value="meal">Meal</SelectItem>
                              <SelectItem value="exercise">Exercise</SelectItem>
                              <SelectItem value="fridge">Fridge Inventory</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={structuredForm.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Value / Detail</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 120/80, Chicken Salad, 30 min run" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={structuredForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Any extra context..." className="resize-none" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full hover-elevate" 
                    disabled={submitMutation.isPending}
                  >
                    {submitMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                    ) : (
                      <>Save Record</>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}