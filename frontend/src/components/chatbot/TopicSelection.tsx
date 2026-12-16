
import { Bot, MessageSquare, Apple, Dumbbell, ArrowLeft, HelpCircle, Activity, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// AI assistant categories
const assistantTypes = [
  { 
    id: 'vet', 
    label: 'Veterinary Questions', 
    icon: MessageSquare, 
    description: 'Get answers about pet health, vaccines, symptoms, and medical concerns.',
    color: 'text-rose-500 bg-rose-50 border-rose-100',
    hover: 'hover:border-rose-300 hover:bg-rose-50/30',
    chips: [
      "What vaccines does a new puppy need?",
      "Why is my dog scratching his ears so much?",
      "How to tell if a cat has a fever?"
    ]
  },
  { 
    id: 'nutrition', 
    label: 'Nutrition Advice', 
    icon: Apple, 
    description: 'Learn about optimal diets, food choices, and proper feeding charts.',
    color: 'text-emerald-500 bg-emerald-50 border-emerald-100',
    hover: 'hover:border-emerald-300 hover:bg-emerald-50/30',
    chips: [
      "Can cats eat raw chicken safely?",
      "Best diet plan for an overweight dog",
      "Is dry food better than wet food for puppies?"
    ]
  },
  { 
    id: 'training', 
    label: 'Training Tips', 
    icon: Dumbbell, 
    description: 'Get positive reinforcement tips for barking, biting, and leash training.',
    color: 'text-amber-500 bg-amber-50 border-amber-100',
    hover: 'hover:border-amber-300 hover:bg-amber-50/30',
    chips: [
      "How to stop my puppy from biting hands",
      "Leash training tips for stubborn dogs",
      "How to potty train a kitten in 1 week?"
    ]
  }
];

interface TopicSelectionProps {
  onSelectTopic: (topicId: string, initialMsg?: string) => void;
}

const TopicSelection = ({ onSelectTopic }: TopicSelectionProps) => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 flex flex-col gap-8">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b border-sky-100/50 pb-5">
        <div className="text-center sm:text-left flex flex-col items-center sm:items-start gap-1 relative">
          <div className="absolute top-[-20%] left-[-10%] w-24 h-24 bg-sky-200/20 rounded-full blur-2xl pointer-events-none" />
          
          <Badge className="bg-sky-100 hover:bg-sky-100 text-sky-600 border-none font-bold py-1 px-3 rounded-full flex items-center gap-1.5 w-fit">
            <Sparkles size={11} className="fill-sky-500 text-sky-500 animate-pulse" />
            ILovePets AI Smart Assistant • Live & Free
          </Badge>
          
          <h1 className="text-2xl md:text-3xl font-black font-sora text-slate-900 flex items-center gap-2 mt-1">
             AI Pet Companion
          </h1>
          <p className="text-xs md:text-sm text-slate-500 font-semibold leading-relaxed">
            Get instant expert advice about veterinary health, diets, and training methods.
          </p>
        </div>
        
        <Link 
          to="/" 
          className="px-4 py-2 border border-sky-200 text-sky-600 hover:bg-sky-50 text-xs font-bold rounded-full shadow-sm flex items-center gap-1.5 transition-all"
        >
          <ArrowLeft size={13} />
          Back to Website
        </Link>
      </div>
      
      {/* Category selection grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {assistantTypes.map((type) => (
          <Card 
            key={type.id}
            className={`rounded-3xl border border-sky-100 overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 bg-white/90 backdrop-blur-md flex flex-col justify-between ${type.hover}`}
          >
            <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
              <div className="space-y-3.5">
                {/* Icon header */}
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-sm ${type.color}`}>
                  <type.icon size={22} />
                </div>
                
                {/* Description */}
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base font-sora">{type.label}</h3>
                  <p className="text-xs text-slate-500 font-semibold leading-normal mt-1">{type.description}</p>
                </div>
              </div>

              {/* Action */}
              <Button
                onClick={() => onSelectTopic(type.id)}
                className="ilp-btn w-full mt-2 py-2.5 text-sm"
              >
                Start Chatting
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Suggested prompts area */}
      <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md p-6">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
          <HelpCircle className="text-sky-500" size={16} />
          <h3 className="font-extrabold text-slate-850 text-sm font-sora">Popular Questions & Quick Assist</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {assistantTypes.map((type) => (
            <div key={type.id} className="space-y-2">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{type.label}</div>
              <div className="flex flex-col gap-1.5">
                {type.chips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSelectTopic(type.id, chip)}
                    className="text-left text-xs font-semibold text-slate-600 hover:text-sky-600 hover:bg-sky-50/50 p-2.5 rounded-xl border border-slate-100 hover:border-sky-100 bg-white/50 transition-all leading-normal"
                  >
                    "{chip}"
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default TopicSelection;
