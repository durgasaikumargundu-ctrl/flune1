import { useState } from "react";
import { useLocation, Link } from "wouter";
import ParticleBackground from "@/components/ParticleBackground";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import AssistantWorkspace from "@/components/AssistantWorkspace";
import TypingIndicator from "@/components/TypingIndicator";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { FolderKanban, LogOut } from "lucide-react";

type Message = {
  role: "user" | "manager";
  content: string;
  emotion?: "serious" | "excited" | "calm";
  assistants?: string[];
  timestamp: string;
};

type AssistantState = {
  type: "Thinker" | "Writer" | "Coder" | "Researcher" | "Designer";
  status: "idle" | "working" | "done";
  progress: number;
  statusText: string;
};

export default function ChatPage() {
  const [, setLocation] = useLocation();
  const managerName = localStorage.getItem("nexar-manager-name") || "Nexar";
  
  //TODO: remove mock functionality - load messages from Firebase
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "manager",
      content: `Hi! I'm **${managerName}**, your personal AI manager. I coordinate a team of specialized AI assistants to help you accomplish any task. Just tell me what you need!`,
      emotion: "excited",
      assistants: [],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [assistants, setAssistants] = useState<AssistantState[]>([]);
  const [currentEmotion, setCurrentEmotion] = useState<"serious" | "excited" | "calm">("calm");

  const handleSend = async (message: string) => {
    //TODO: remove mock functionality - implement real AI processing
    const userMessage: Message = {
      role: "user",
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setIsProcessing(true);
    setCurrentEmotion("serious");
    
    // Simulate assistant activation
    const activeAssistants: AssistantState[] = [
      { type: "Thinker", status: "working", progress: 0, statusText: "Analyzing request..." },
      { type: "Writer", status: "working", progress: 0, statusText: "Preparing response..." },
    ];
    setAssistants(activeAssistants);
    
    // Simulate progress
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setAssistants((prev) =>
      prev.map((a) => ({ ...a, progress: 50, statusText: a.type === "Thinker" ? "Planning..." : "Drafting..." }))
    );
    
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setAssistants((prev) =>
      prev.map((a) => ({ ...a, status: "done", progress: 100, statusText: "Complete" }))
    );
    
    await new Promise((resolve) => setTimeout(resolve, 500));
    
    const managerResponse: Message = {
      role: "manager",
      content: `I've analyzed your request: "${message}". My team has collaborated to provide you with a comprehensive solution. The Thinker assistant planned the approach, while the Writer assistant crafted the response structure. Here's what we've prepared for you...`,
      emotion: "calm",
      assistants: ["Thinker", "Writer"],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    
    setMessages((prev) => [...prev, managerResponse]);
    setIsProcessing(false);
    setAssistants([]);
    setCurrentEmotion("calm");
  };

  const handleLogout = () => {
    //TODO: remove mock functionality - implement real logout
    localStorage.removeItem("nexar-manager-name");
    setLocation("/");
  };

  return (
    <div className="min-h-screen relative">
      <ParticleBackground emotion={currentEmotion} />
      
      <header className="fixed top-0 left-0 right-0 z-20 backdrop-blur-xl bg-background/80 border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold gradient-text">{managerName}</h1>
            <span className="text-xs text-muted-foreground">Your AI Manager</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" data-testid="button-projects">
                <FolderKanban className="w-4 h-4 mr-2" />
                Projects
              </Button>
            </Link>
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={handleLogout} data-testid="button-logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>
      
      <main className="relative z-10 pt-20 pb-40 px-4">
        <div className="max-w-4xl mx-auto">
          {messages.map((msg, idx) => (
            <ChatMessage key={idx} {...msg} />
          ))}
          
          {isProcessing && assistants.length === 0 && (
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16" />
              <div className="px-6 py-4 rounded-3xl backdrop-blur-xl bg-card/50 border border-card-border">
                <TypingIndicator />
              </div>
            </div>
          )}
          
          <AssistantWorkspace assistants={assistants} isVisible={assistants.length > 0} />
        </div>
      </main>
      
      <ChatInput onSend={handleSend} disabled={isProcessing} />
    </div>
  );
}
