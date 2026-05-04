import { useState, useRef, useEffect } from "react";
import { useNiraChat, useListFamilyMembers } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, User, Send, Loader2, Sparkles } from "lucide-react";

type Message = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I'm NIRA, your family's private health assistant. How can I help you today? You can ask me about health records, log a meal, or ask for health advice."
    }
  ]);
  const [input, setInput] = useState("");
  const [contextMember, setContextMember] = useState<string>("none");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: familyData } = useListFamilyMembers();
  const members = familyData?.members || [];
  const chatMutation = useNiraChat();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");

    const reqData = { message: userMsg.content };
    if (contextMember !== "none") {
      Object.assign(reqData, { member_name: contextMember });
    }

    chatMutation.mutate({ data: reqData }, {
      onSuccess: (res) => {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: "assistant",
          content: res.reply
        }]);
      },
      onError: () => {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: "assistant",
          content: "I'm having trouble connecting to my brain right now. Please check if the Raspberry Pi backend is running."
        }]);
      }
    });
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Chat with NIRA
          </h1>
        </div>
        
        <div className="w-full sm:w-64">
          <Select value={contextMember} onValueChange={setContextMember}>
            <SelectTrigger className="w-full bg-background shadow-sm border-primary/20">
              <SelectValue placeholder="Context (Optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No specific member</SelectItem>
              {members.map(member => (
                <SelectItem key={member.name} value={member.name}>
                  Talking about {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-primary/20 shadow-md">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-6 pb-4">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center shrink-0 shadow-sm mt-1">
                    <Bot className="h-4 w-4 text-primary-foreground" />
                  </div>
                )}
                
                <div 
                  className={`px-4 py-3 rounded-2xl max-w-[85%] sm:max-w-[75%] shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                      : 'bg-muted/50 border border-border text-foreground rounded-tl-sm leading-relaxed'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'user' && (
                  <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center shrink-0 shadow-sm mt-1">
                    <User className="h-4 w-4 text-accent-foreground" />
                  </div>
                )}
              </div>
            ))}
            
            {chatMutation.isPending && (
              <div className="flex gap-4 justify-start">
                <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center shrink-0 shadow-sm mt-1">
                  <Bot className="h-4 w-4 text-primary-foreground" />
                </div>
                <div className="px-5 py-4 rounded-2xl bg-muted/50 border border-border rounded-tl-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-4 bg-background border-t">
          <form onSubmit={handleSend} className="relative flex items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question or log data..."
              className="pr-12 py-6 rounded-full bg-muted/30 border-primary/20 focus-visible:ring-primary shadow-sm"
              disabled={chatMutation.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-2 rounded-full h-8 w-8 hover-elevate transition-transform hover:scale-105"
              disabled={!input.trim() || chatMutation.isPending}
            >
              {chatMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
          <div className="text-center mt-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Processed locally on your device</span>
          </div>
        </div>
      </Card>
    </div>
  );
}