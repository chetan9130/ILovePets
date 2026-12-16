
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import TopicSelection from '@/components/chatbot/TopicSelection';
import ChatInterface from '@/components/chatbot/ChatInterface';
import { toast } from "@/hooks/use-toast";
import Header from "@/components/Header";

// Default model and API key loaded from environment variables
const DEFAULT_MODEL = (import.meta.env.VITE_OPENROUTER_MODEL as string) || "openrouter/free";
const DEFAULT_API_KEY = (import.meta.env.VITE_OPENROUTER_API_KEY as string) || "";

const ChatbotPage = () => {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [initialMessage, setInitialMessage] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem("oscpets_api_key") || DEFAULT_API_KEY;
  });
  const [model, setModel] = useState(() => {
    const saved = localStorage.getItem("oscpets_model");
    const deprecatedModels = [
      "google/gemma-2-9b-it:free",
      "meta-llama/llama-3.1-8b-instruct:free",
      "meta-llama/llama-3-8b-instruct:free",
      "nvidia/llama-nemotron-rerank-vl-1b-v2:free",
      "qwen/qwen-2.5-72b-instruct:free",
      "qwen/qwen-2.5-72b-instruct"
    ];
    if (saved && deprecatedModels.includes(saved)) {
      localStorage.setItem("oscpets_model", DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    return saved || DEFAULT_MODEL;
  });

  const handleUpdateSettings = (newKey: string, newModel: string) => {
    setApiKey(newKey);
    setModel(newModel);
    localStorage.setItem("oscpets_api_key", newKey);
    localStorage.setItem("oscpets_model", newModel);
  };
  
  const handleSelectTopic = (topicId: string, initialMsg?: string) => {
    setSelectedTopic(topicId);
    if (initialMsg) {
      setInitialMessage(initialMsg);
    } else {
      setInitialMessage(null);
    }
    
    toast({
      title: "Topic Selected",
      description: `Connected to ILovePets AI for ${topicId === 'vet' ? 'veterinary assistance' : topicId === 'nutrition' ? 'nutrition advice' : 'behavior training'}.`,
    });
  };
  
  const handleBackToTopics = () => {
    setSelectedTopic(null);
    setInitialMessage(null);
  };
  
  return (
    <>
      <Helmet>
        <title>Chat with ILovePets AI | ILovePets</title>
      </Helmet>
      
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        {!selectedTopic && (
          <>
            <Header />
            <div className="pt-28"></div>
          </>
        )}
        {selectedTopic ? (
          <ChatInterface 
            topicId={selectedTopic} 
            initialMessage={initialMessage}
            onBackToTopics={handleBackToTopics} 
            apiKey={apiKey}
            model={model}
            onUpdateSettings={handleUpdateSettings}
          />
        ) : (
          <TopicSelection onSelectTopic={handleSelectTopic} />
        )}
      </div>
    </>
  );
};

export default ChatbotPage;
