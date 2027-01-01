import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Bot, User, Loader2 } from "lucide-react";

// Cute orange cat send icon
const CatSendIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    {/* Cat ears */}
    <path d="M8 2L6 0L4 2L6 4L8 2ZM20 2L18 0L20 4L22 2L20 2Z" fill="#f97316"/>
    {/* Cat head */}
    <circle cx="12" cy="8" r="6" fill="#f97316"/>
    {/* Cat eyes */}
    <circle cx="9" cy="6" r="1" fill="#000"/>
    <circle cx="15" cy="6" r="1" fill="#000"/>
    {/* Cat mouth */}
    <path d="M9 9C9 9.5 10 10 12 10C14 10 15 9.5 15 9" stroke="#000" strokeWidth="1" fill="none"/>
    {/* Send arrow integrated with cat */}
    <path d="M12 11L16 15L12 19L12 16L8 16L8 14L12 14Z" fill="#ff8c42"/>
  </svg>
);

import { apiRequest } from "@/lib/queryClient";
import type { Landmark } from "@shared/schema";

interface ChatMessage {
  id: string;
  type: "user" | "assistant";
  content: string;
  suggestions?: string[];
  timestamp: Date;
}

interface AIAssistantProps {
  landmarks?: Landmark[];
  userLocation?: { lat: number; lng: number } | null;
  isOpen: boolean;
  onToggle: () => void;
}

export function AIAssistant({
  landmarks = [],
  userLocation,
  isOpen,
  onToggle,
}: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      type: "assistant",
      content:
        "Hai! Saya Oyen. Nak cari klinik haiwan, kedai haiwan atau hotel kucing dekat sini? Ask me in English or Bahasa Melayu.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const chatMutation = useMutation({
    mutationFn: async (query: string) => {
      // Prepare conversation history (exclude welcome message)
      const conversationHistory = messages
        .filter((msg) => msg.id !== "welcome")
        .slice(-8) // Keep last 8 messages for context
        .map((msg) => ({
          role:
            msg.type === "user" ? ("user" as const) : ("assistant" as const),
          content: msg.content,
        }));

      const response = await apiRequest("POST", "/api/ai/chat", {
        query,
        landmarks: landmarks.slice(0, 25).map((l) => ({
          title: l.title,
          description: l.description,
          location: l.location,
        })),
        userLocation: userLocation && {
          lat: Number(userLocation.lat.toFixed(2)),
          lng: Number(userLocation.lng.toFixed(2)),
        },
        conversationHistory,
      });
      return await response.json();
    },
    onSuccess: (data, query) => {
      const userMessage: ChatMessage = {
        id: Date.now().toString() + "-user",
        type: "user",
        content: query,
        timestamp: new Date(),
      };

      const assistantMessage: ChatMessage = {
        id: Date.now().toString() + "-assistant",
        type: "assistant",
        content: data.response,
        suggestions: data.suggestions,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setInput("");
    },
    onError: (error) => {

      const errorMessage: ChatMessage = {
        id: Date.now().toString() + "-error",
        type: "assistant",
        content:
          error instanceof Error && error.message.startsWith("503:")
            ? "Chat Oyen belum tersedia. Korang masih boleh guna peta dan cari tempat."
            : "Maaf, mesej tak dapat dihantar. Cuba lagi ya!",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    },
  });

  const handleSend = () => {
    if (!input.trim() || chatMutation.isPending) return;
    chatMutation.mutate(input.trim());
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    // Auto-send the suggestion
    if (!chatMutation.isPending) {
      chatMutation.mutate(suggestion);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <Button
        aria-label="Chat with Oyen"
        onClick={onToggle}
        className="fixed top-20 right-4 h-12 w-12 rounded-full shadow-lg z-50 bg-orange-500 hover:bg-orange-600"
        size="icon"
      >
        <span className="text-2xl">🐱</span>
      </Button>
    );
  }

  return (
    <Card className="fixed top-20 right-4 w-96 max-w-[calc(100vw-2rem)] h-[500px] max-h-[calc(100dvh-6rem)] shadow-lg z-50 flex flex-col bg-orange-50 border-orange-200 overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-orange-100 border-b border-orange-200 flex-shrink-0">
        <CardTitle className="text-lg flex items-center gap-2 text-orange-800">
          <span className="text-xl">🐱</span>
          Oyen
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          className="hover:bg-orange-200"
        >
          ×
        </Button>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 relative min-h-0">
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Ctext x='30' y='35' text-anchor='middle' font-size='20' fill='%23f97316'%3E🐾%3C/text%3E%3C/svg%3E")`,
            backgroundRepeat: "repeat",
            backgroundSize: "60px 60px",
          }}
        ></div>
        <div className="flex-1 p-4 relative z-10 overflow-y-auto overflow-x-hidden min-h-0">
          <div className="space-y-4 w-full">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2 w-full ${
                  message.type === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`flex gap-2 max-w-full ${
                    message.type === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div className="flex-shrink-0">
                    {message.type === "user" ? (
                      <User className="h-6 w-6 rounded-full bg-blue-500 text-white p-1" />
                    ) : (
                      <div className="h-6 w-6 rounded-full bg-orange-500 flex items-center justify-center text-xs">
                        🐱
                      </div>
                    )}
                  </div>
                  <div
                    className={`rounded-lg p-3 min-w-0 max-w-[280px] ${
                      message.type === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-100 dark:bg-gray-800"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap overflow-wrap-anywhere leading-relaxed">
                      {message.content}
                    </p>
                    {message.suggestions && message.suggestions.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <p className="text-xs opacity-70">Suggestions:</p>
                        <div className="flex flex-wrap gap-1">
                          {message.suggestions.map((suggestion, index) => (
                            <Badge
                              key={index}
                              variant="secondary"
                              className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900 text-xs"
                              onClick={() => handleSuggestionClick(suggestion)}
                            >
                              {suggestion}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="flex gap-2 justify-start">
                <div className="h-6 w-6 rounded-full bg-orange-500 flex items-center justify-center text-xs">
                  🐱
                </div>
                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="p-4 border-t border-orange-200 bg-orange-50 relative z-10 flex-shrink-0">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Tanya Oyen tentang kucing..."
              disabled={chatMutation.isPending}
              className="flex-1"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || chatMutation.isPending}
              size="icon"
              className="bg-orange-500 hover:bg-orange-600 text-white"
            >
              <CatSendIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
