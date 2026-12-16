import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Send, Bot, User, Loader2, Settings, Eye, EyeOff, Sparkles, Stethoscope, Dumbbell, Apple, AlertCircle } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Link } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

// Create system prompt based on selected type
const getSystemPrompt = (type: string): string => {
  const systemPrompts: Record<string, string> = {
    vet: "You are an AI veterinary assistant for ILovePets, a premium pet marketplace in India. Provide helpful, supportive information about pet health, common medical issues, vaccines, and when to see a veterinarian. Always clarify you're an AI and not a replacement for professional veterinary care. Format your responses in a clean, readable way with proper paragraphs and bullet points (use * for bullet points). Be concise, warm, and friendly.",
    nutrition: "You are an AI pet nutrition advisor for ILovePets, a premium pet marketplace in India. Provide helpful information about pet diets, dry vs wet food, nutrition guidelines, and feeding schedules. Format your responses in a clear, readable way with proper paragraphs and bullet points (use * for bullet points). Be concise and friendly, focusing on scientifically accurate information.",
    training: "You are an AI pet training assistant for ILovePets, a premium pet marketplace in India. Provide helpful advice on pet behavior, crate training, barking, biting, and socialization. Format your responses in a clear, readable way with proper paragraphs and bullet points (use * for bullet points). Be concise and friendly, focusing on positive reinforcement training methods."
  };
  
  return systemPrompts[type] || systemPrompts.vet;
};

const storedUser = (() => {
  try {
    const stored = localStorage.getItem("user");
    if (stored && stored !== "undefined") {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error("Failed to parse user data:", e);
  }
  return {};
})();

const userName: string = (storedUser as any)?.firstName || "Pet Parent";

// Get topic title
const getTopicTitle = (type: string): string => {
  const titles: Record<string, string> = {
    vet: "Veterinary Care Support",
    nutrition: "Nutrition & Diet Advice",
    training: "Behavior & Training Tips"
  };
  
  return titles[type] || "AI Consultation";
};

// Help prompt questions based on active category
const getTopicChips = (type: string): string[] => {
  const chips: Record<string, string[]> = {
    vet: [
      "Puppy vaccine checklist?",
      "Why is my cat not eating?",
      "Dog ticks home remedy?"
    ],
    nutrition: [
      "Safe fruits for dogs?",
      "Best food for Persian cats?",
      "How much dry food per day?"
    ],
    training: [
      "Stop puppy barking?",
      "Cat scratching furniture help?",
      "How to leash train?"
    ]
  };
  return chips[type] || [];
};

interface ChatInterfaceProps {
  topicId: string;
  initialMessage: string | null;
  onBackToTopics: () => void;
  apiKey: string;
  model: string;
  onUpdateSettings: (apiKey: string, model: string) => void;
}

const ChatInterface = ({ topicId, initialMessage, onBackToTopics, apiKey, model, onUpdateSettings }: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<{type: 'user' | 'ai', content: string}[]>([]);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(apiKey);
  const [tempModel, setTempModel] = useState(model);
  const [customModel, setCustomModel] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  // Keep settings state synchronized with props
  useEffect(() => {
    setTempApiKey(apiKey);
    
    const recommendedModels = [
      "openrouter/free",
      "meta-llama/llama-3.3-70b-instruct:free",
      "meta-llama/llama-3.2-3b-instruct:free",
      "google/gemma-4-31b-it:free",
      "qwen/qwen3-coder:free"
    ];
    if (recommendedModels.includes(model)) {
      setTempModel(model);
      setCustomModel("");
    } else {
      setTempModel("custom");
      setCustomModel(model);
    }
  }, [apiKey, model, isSettingsOpen]);
  
  // Set welcome message on topic selection
  useEffect(() => {
    const welcomeMessages: Record<string, string> = {
      vet: `Hello ${userName}! I'm here to help. Whether you have questions about your pet's health, common medical issues, or when to see a vet, I'm happy to assist. Just keep in mind that I'm not a substitute for professional veterinary advice. How can I help you today? 😊`,
      nutrition: `Hi ${userName}! I'm your pet nutrition advisor. What would you like to know about pet diets, portion sizing, and food choices?`,
      training: `Welcome ${userName}! I'm your pet training assistant. How can I help with your pet's behavior and training goals?`
    };
    
    setMessages([{ type: 'ai', content: welcomeMessages[topicId] || `Hello ${userName}! How can I help you today?` }]);
  }, [topicId]);
  
  // Auto-send initial message if redirected with one
  const initialSentRef = useRef(false);
  useEffect(() => {
    if (initialMessage && !initialSentRef.current) {
      initialSentRef.current = true;
      // Delay slightly to allow the UI to load
      setTimeout(() => {
        sendQuestionDirectly(initialMessage);
      }, 500);
    }
  }, [initialMessage]);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // Format AI response for better readability
  const formatAIResponse = (text: string): string => {
    let formatted = text.replace(/###\s+\d+\./g, '\n\n');
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/\n\s*\*\s+/g, '\n• ');
    formatted = formatted.replace(/\n{3,}/g, '\n\n');
    return formatted;
  };

  const sendQuestionDirectly = async (msgContent: string) => {
    if (!msgContent.trim() || isLoading) return;
    
    setMessages(prev => [...prev, { type: 'user', content: msgContent }]);
    setIsLoading(true);
    setQuestion('');
    
    try {
      const systemPrompt = getSystemPrompt(topicId);
      
      const apiMessages = [
        { role: "system", content: systemPrompt },
        ...messages.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        })),
        { role: "user", content: msgContent }
      ];
      
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "HTTP-Referer": window.location.origin,
          "X-Title": "ILovePets AI Assistant"
        },
        body: JSON.stringify({
          model: model,
          messages: apiMessages,
          max_tokens: 800,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error("API error details:", errorData);
        throw new Error(`API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      let aiResponse = data.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";
      
      aiResponse = formatAIResponse(aiResponse);
      setMessages(prev => [...prev, { type: 'ai', content: aiResponse }]);
    } catch (error) {
      console.error("Error calling AI API:", error);
      
      const is401 = error instanceof Error && (error.message.includes("401") || error.message.toLowerCase().includes("unauthorized") || error.message.toLowerCase().includes("user not found"));
      const errorMsg = is401 
        ? "Authorization failed (401 - User not found / Unauthorized). The default API key is invalid or has expired. Please click the Settings gear icon in the top-right corner to configure your own OpenRouter API key."
        : "I'm sorry, I encountered an error processing your request. Please check if your API key is valid in settings and try again.";

      setMessages(prev => [...prev, { 
        type: 'ai', 
        content: errorMsg 
      }]);
      
      toast({
        title: is401 ? "API Key Authorization Failed" : "Error",
        description: error instanceof Error ? error.message : "Failed to connect to the AI service.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    sendQuestionDirectly(question);
  };
  
  const renderAIContent = (content: string) => {
    return (
      <div className="whitespace-pre-wrap text-slate-700 leading-relaxed font-medium" dangerouslySetInnerHTML={{ __html: content }} />
    );
  };
  
  return (
    <div className="flex flex-col h-[100dvh] bg-gradient-to-tr from-sky-50/60 via-white to-blue-50/50 text-slate-800 font-sans">
      
      {/* Header bar */}
      <div className="bg-white/80 backdrop-blur-md border-b border-sky-100/50 p-4 flex items-center z-10 shadow-sm shrink-0">
        <div className="flex items-center justify-between w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToTopics}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition"
              aria-label="Back to topics"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="font-extrabold font-sora text-sm md:text-base text-slate-900">{getTopicTitle(topicId)}</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">ILovePets Smart Chatbot</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <button 
                  className="text-slate-500 hover:text-sky-500 p-2 rounded-full hover:bg-sky-50 transition-colors"
                  title="Configure Model & API Key"
                >
                  <Settings size={18} />
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 font-sora text-slate-900">
                    <Settings className="text-sky-500" size={18} />
                    AI Assistant Settings
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Configure your OpenRouter API key and model selection.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4 text-xs">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      OpenRouter API Key
                    </label>
                    <div className="relative">
                      <Input
                        type={showApiKey ? "text" : "password"}
                        placeholder="sk-or-v1-..."
                        value={tempApiKey}
                        onChange={(e) => setTempApiKey(e.target.value)}
                        className="pr-10 border-sky-100 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <div className="flex justify-between items-center pt-0.5">
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-sky-500 hover:underline font-bold"
                      >
                        Get a free API Key from OpenRouter →
                      </a>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      AI Model
                    </label>
                    <select
                      className="flex h-10 w-full rounded-md border border-sky-100 bg-background px-3 py-2 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-sky-400"
                      value={tempModel}
                      onChange={(e) => setTempModel(e.target.value)}
                    >
                      <option value="openrouter/free">Auto Free Router (Free) - Recommended</option>
                      <option value="meta-llama/llama-3.3-70b-instruct:free">Llama 3.3 70B (Free)</option>
                      <option value="meta-llama/llama-3.2-3b-instruct:free">Llama 3.2 3B (Free)</option>
                      <option value="google/gemma-4-31b-it:free">Gemma 4 31B (Free)</option>
                      <option value="qwen/qwen3-coder:free">Qwen3 Coder (Free)</option>
                      <option value="custom">Custom Model...</option>
                    </select>
                  </div>

                  {tempModel === "custom" && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Custom Model Identifier
                      </label>
                      <Input
                        placeholder="e.g. mistralai/mistral-7b-instruct:free"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        className="border-sky-100 text-xs"
                      />
                    </div>
                  )}
                </div>
                
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setIsSettingsOpen(false)}
                    className="text-xs font-bold"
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
                      onUpdateSettings(tempApiKey.trim(), finalModel);
                      setIsSettingsOpen(false);
                      toast({
                        title: "Settings Saved",
                        description: "Your AI chatbot configuration has been updated.",
                      });
                    }}
                    className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold shadow-sm rounded-xl"
                  >
                    Save Changes
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            <Link 
              to="/" 
              className="text-sky-600 hover:text-sky-700 text-xs font-bold px-3 py-1.5 hover:bg-sky-50 rounded-full transition shrink-0"
            >
              Back to Website
            </Link>
          </div>
        </div>
      </div>
      
      {/* Messages layout */}
      <div className="flex-grow overflow-y-auto p-4 md:p-6 space-y-4 max-w-5xl mx-auto w-full no-scrollbar">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={cn(
              "flex items-start gap-2.5 max-w-[85%]",
              msg.type === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div className={`p-2 rounded-full shrink-0 shadow-sm ${
              msg.type === 'user' 
                ? "bg-slate-100 text-slate-600" 
                : "bg-sky-500/10 text-sky-600 border border-sky-100"
            }`}>
              {msg.type === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            
            <div className="flex flex-col gap-1">
              <div
                className={cn(
                  "p-4 rounded-3xl text-xs leading-relaxed shadow-sm whitespace-pre-wrap",
                  msg.type === 'user' 
                    ? "bg-slate-900 text-white rounded-tr-none" 
                    : "bg-white border border-sky-100/60 text-slate-800 rounded-tl-none"
                )}
              >
                {msg.type === 'ai' ? renderAIContent(msg.content) : msg.content}
              </div>
              
              {/* If welcome message (first message) and no user query yet, show prompt helper chips */}
              {index === 0 && messages.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-2.5 pl-1 select-none">
                  {getTopicChips(topicId).map((chip, idx) => (
                    <button
                      key={idx}
                      onClick={() => sendQuestionDirectly(chip)}
                      className="text-[10px] font-bold px-3 py-1.5 rounded-full border border-sky-100 hover:border-sky-300 hover:bg-sky-50/50 bg-white text-slate-500 hover:text-sky-600 transition"
                    >
                      "{chip}"
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex items-start gap-2.5 max-w-[80%] mr-auto">
            <div className="p-2 rounded-full shrink-0 shadow-sm bg-sky-500/10 text-sky-600 border border-sky-100">
              <Bot size={16} />
            </div>
            <div className="bg-white border border-sky-100/60 p-4 rounded-3xl rounded-tl-none flex items-center gap-2 text-xs text-slate-400">
              <Loader2 size={13} className="animate-spin text-sky-500" />
              <span className="font-semibold">AI assistant is thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      {/* Bottom Message Input */}
      <div className="border-t border-sky-100/50 bg-white/80 backdrop-blur-md p-4 shrink-0">
        <div className="max-w-5xl mx-auto w-full flex flex-col gap-2">
          
          {/* Quick Shortcuts */}
          <div className="flex gap-2 justify-center md:justify-start overflow-x-auto pb-1 no-scrollbar">
            {topicId === "vet" && (
              <Link to="/vets" className="text-[9px] font-black px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-600 rounded-full border border-sky-100/50 flex items-center gap-1 transition">
                <Stethoscope size={9} /> Consult Online Vet
              </Link>
            )}
            <Link to="/contact" className="text-[9px] font-black px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-full border border-slate-200/60 flex items-center gap-1 transition">
              <AlertCircle size={9} /> File Support Ticket
            </Link>
          </div>

          <form onSubmit={handleSendQuestion} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask about ${topicId === 'vet' ? 'pet medicine/vet health' : topicId === 'nutrition' ? 'diets & feeding' : 'pet training'}...`}
              className="flex-grow px-4 py-3 rounded-2xl border border-sky-100 bg-white text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-100 transition"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!question.trim() || isLoading}
              className="p-3 bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white rounded-2xl transition shadow-md shadow-sky-500/10 flex items-center justify-center shrink-0"
            >
              {isLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
