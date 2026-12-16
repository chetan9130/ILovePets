import { useState, useEffect } from "react";
import {
  Bot,
  X,
  MessageSquare,
  Apple,
  Dumbbell,
  MapPin,
  Loader2,
  Settings,
  Eye,
  EyeOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

/* ---------------- USER INFO ---------------- */
const storedUser = JSON.parse(localStorage.getItem("osc_user") || localStorage.getItem("user") || "{}");
const userName = storedUser?.firstName || "User";

/* ---------------- AI TYPES ---------------- */
const assistantTypes = [
  {
    id: "vet",
    label: "Veterinary Questions",
    icon: MessageSquare,
    description: "Get answers about pet health and medical concerns",
  },
  {
    id: "nutrition",
    label: "Nutrition Advice",
    icon: Apple,
    description: "Learn about proper diet and feeding for your pets",
  },
  {
    id: "training",
    label: "Training Tips",
    icon: Dumbbell,
    description: "Get guidance on pet behavior and training techniques",
  },
];

const DEFAULT_MODEL = (import.meta.env.VITE_OPENROUTER_MODEL as string) || "google/gemma-2-9b-it:free";
const DEFAULT_API_KEY = (import.meta.env.VITE_OPENROUTER_API_KEY as string) || "";

const PetAIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<
    { type: "user" | "ai"; content: string }[]
  >([]);
  
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem("oscpets_api_key") || DEFAULT_API_KEY;
  });
  const [model, setModel] = useState(() => {
    const saved = localStorage.getItem("oscpets_model");
    if (saved === "qwen/qwen-2.5-72b-instruct:free") {
      localStorage.setItem("oscpets_model", DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    return saved || DEFAULT_MODEL;
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(apiKey);
  const [tempModel, setTempModel] = useState(model);
  const [customModel, setCustomModel] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  // Sync settings when props/state changes or settings modal opens
  useEffect(() => {
    setTempApiKey(apiKey);
    
    const recommendedModels = [
      "openrouter/free",
      "google/gemma-2-9b-it:free",
      "meta-llama/llama-3.1-8b-instruct:free",
      "meta-llama/llama-3-8b-instruct:free",
      "qwen/qwen-2.5-72b-instruct"
    ];
    if (recommendedModels.includes(model)) {
      setTempModel(model);
      setCustomModel("");
    } else {
      setTempModel("custom");
      setCustomModel(model);
    }
  }, [apiKey, model, isSettingsOpen]);

  const handleUpdateSettings = (newKey: string, newModel: string) => {
    setApiKey(newKey);
    setModel(newModel);
    localStorage.setItem("oscpets_api_key", newKey);
    localStorage.setItem("oscpets_model", newModel);
  };

  const toggleAssistant = () => setIsOpen(!isOpen);

  /* ---------------- TYPE SELECTION ---------------- */
  const handleTypeSelection = (typeId: string) => {
    setSelectedType(typeId);

    const welcomeMessages: Record<string, string> = {
      vet: `Hello ${userName}! 👋 I’m your veterinary assistant. How can I help with your pet’s health today?`,
      nutrition: `Hi ${userName}! 🐾 I’m your pet nutrition advisor. What would you like to know?`,
      training: `Welcome ${userName}! 🐕 I’m your pet training assistant. How can I help today?`,
    };

    setMessages([{ type: "ai", content: welcomeMessages[typeId] }]);
  };

  const handleBackToTopics = () => {
    setSelectedType(null);
    setMessages([]);
  };

  /* ---------------- SEND MESSAGE ---------------- */
  const handleSendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setMessages((prev) => [...prev, { type: "user", content: question }]);
    setIsLoading(true);

    try {
      const systemPrompts: Record<string, string> = {
        vet: `You are an AI veterinary assistant for ILovePets in India.
The user's name is ${userName}. Address them by name.
Give helpful medical guidance but clarify you are not a replacement for a vet.
Be friendly and concise.`,

        nutrition: `You are an AI pet nutrition advisor for ILovePets.
The user's name is ${userName}. Address them personally.
Give accurate diet and feeding advice.`,

        training: `You are an AI pet training assistant for ILovePets.
The user's name is ${userName}. Be encouraging and positive.
Focus on reward-based training.`,
      };

      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            Referer: window.location.origin,
            "X-Title": "ILovePets AI Assistant",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompts[selectedType!] },
              ...messages.map((m) => ({
                role: m.type === "user" ? "user" : "assistant",
                content: m.content,
              })),
              { role: "user", content: question },
            ],
            max_tokens: 500,
          }),
        }
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error("API error details:", errorData);
        throw new Error(`API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const aiReply =
        data.choices?.[0]?.message?.content ||
        "Sorry, I couldn’t generate a response.";

      setMessages((prev) => [...prev, { type: "ai", content: aiReply }]);
    } catch (err) {
      console.error("Error calling AI API:", err);
      const is401 = err instanceof Error && (err.message.includes("401") || err.message.toLowerCase().includes("unauthorized") || err.message.toLowerCase().includes("user not found"));
      const errorMsg = is401 
        ? "Authorization failed (401 - User not found / Unauthorized). The default API key is invalid or has expired. Please click the Settings gear icon in the top-right corner to configure your own OpenRouter API key."
        : "Failed to connect to AI service. Please check your API key.";

      setMessages((prev) => [...prev, { type: "ai", content: errorMsg }]);
      
      toast({
        title: is401 ? "API Key Authorization Failed" : "AI Error",
        description: err instanceof Error ? err.message : "Failed to connect to AI service.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setQuestion("");
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={toggleAssistant}
        className="fixed right-6 bottom-6 bg-osc-blue text-white p-3 rounded-full shadow-lg z-40"
      >
        <Bot size={24} />
      </button>

      {/* Panel */}
      <div
        className={cn(
          "fixed right-0 top-0 bottom-0 w-full sm:w-96 bg-white z-50 transition-transform",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="p-4 bg-osc-blue text-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Bot size={18} />
            <span>ILovePets AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <button 
                  className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors animate-pulse"
                  title="AI Assistant Settings"
                >
                  <Settings size={18} />
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[360px] w-[90%] max-h-[90vh] overflow-y-auto rounded-lg text-black">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-black">
                    <Settings className="text-osc-blue" size={18} />
                    AI Settings
                  </DialogTitle>
                  <DialogDescription>
                    Configure your OpenRouter API key and model.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-2 text-left">
                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none text-gray-700">
                      OpenRouter API Key
                    </label>
                    <div className="relative">
                      <Input
                        type={showApiKey ? "text" : "password"}
                        placeholder="sk-or-v1-..."
                        value={tempApiKey}
                        onChange={(e) => setTempApiKey(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <div className="flex justify-between items-center">
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-osc-blue hover:underline font-semibold"
                      >
                        Get a free API Key from OpenRouter →
                      </a>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none text-gray-700">
                      AI Model
                    </label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={tempModel}
                      onChange={(e) => setTempModel(e.target.value)}
                    >
                      <option value="openrouter/free">Auto Free Models Router (Free)</option>
                      <option value="google/gemma-2-9b-it:free">Gemma 2 9B IT (Free)</option>
                      <option value="meta-llama/llama-3.1-8b-instruct:free">Llama 3.1 8B Instruct (Free)</option>
                      <option value="meta-llama/llama-3-8b-instruct:free">Llama 3 8B Instruct (Free)</option>
                      <option value="qwen/qwen-2.5-72b-instruct">Qwen 2.5 72B Instruct (Paid)</option>
                      <option value="custom">Custom Model...</option>
                    </select>
                  </div>

                  {tempModel === "custom" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium leading-none text-gray-700">
                        Custom Model Identifier
                      </label>
                      <Input
                        placeholder="e.g. mistralai/mistral-7b-instruct:free"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                      />
                    </div>
                  )}
                </div>
                
                <DialogFooter className="gap-2 sm:gap-0 mt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsSettingsOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="button" 
                    onClick={() => {
                      const finalModel = tempModel === "custom" ? customModel.trim() : tempModel;
                      if (!tempApiKey.trim()) {
                        toast({
                          title: "Error",
                          description: "API Key cannot be empty.",
                          variant: "destructive"
                        });
                        return;
                      }
                      if (tempModel === "custom" && !finalModel) {
                        toast({
                          title: "Error",
                          description: "Please specify a custom model identifier.",
                          variant: "destructive"
                        });
                        return;
                      }
                      handleUpdateSettings(tempApiKey.trim(), finalModel);
                      setIsSettingsOpen(false);
                      toast({
                        title: "Settings Saved",
                        description: "Your AI chatbot configuration has been updated.",
                      });
                    }}
                  >
                    Save Changes
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <X onClick={toggleAssistant} className="cursor-pointer text-white/80 hover:text-white" />
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col h-full">
          {selectedType === null ? (
            assistantTypes.map((t) => (
              <button
                key={t.id}
                onClick={() => handleTypeSelection(t.id)}
                className="p-3 border rounded-lg mb-3 text-left"
              >
                <p className="font-semibold">{t.label}</p>
                <p className="text-sm text-gray-500">{t.description}</p>
              </button>
            ))
          ) : (
            <>
              <button
                onClick={handleBackToTopics}
                className="text-sm text-osc-blue mb-2"
              >
                ← Back
              </button>

              <div className="flex-grow overflow-y-auto space-y-3">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={cn(
                      "p-3 rounded-lg max-w-[85%]",
                      msg.type === "user"
                        ? "bg-osc-blue text-white ml-auto"
                        : "bg-gray-100"
                    )}
                  >
                    <p className="text-xs opacity-70 mb-1">
                      {msg.type === "user" ? userName : "ILovePets AI"}
                    </p>
                    {msg.content}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex items-center gap-2 text-sm">
                    <Loader2 className="animate-spin" size={14} /> Thinking...
                  </div>
                )}
              </div>

              <form onSubmit={handleSendQuestion} className="mt-2 flex gap-2">
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask something, ${userName}...`}
                />
                <Button disabled={isLoading}>Send</Button>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default PetAIAssistant;
