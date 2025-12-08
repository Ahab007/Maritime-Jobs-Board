import { useEffect, useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { 
  MessageSquare, 
  Send, 
  ArrowLeft, 
  Loader2, 
  User,
  Search,
  Check,
  CheckCheck 
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { ConversationWithParticipant, MessageWithSender, User as UserType } from "@shared/schema";
import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";

function formatMessageTime(date: Date) {
  if (isToday(date)) {
    return format(date, "h:mm a");
  }
  if (isYesterday(date)) {
    return "Yesterday";
  }
  return format(date, "MMM d");
}

function formatDetailedTime(date: Date) {
  if (isToday(date)) {
    return format(date, "h:mm a");
  }
  if (isYesterday(date)) {
    return `Yesterday at ${format(date, "h:mm a")}`;
  }
  return format(date, "MMM d, yyyy 'at' h:mm a");
}

export default function Messages() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messageContent, setMessageContent] = useState("");
  const [initialConversationId, setInitialConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const conversationId = params.get("conversation");
    if (conversationId) {
      setInitialConversationId(conversationId);
      window.history.replaceState({}, "", "/messages");
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Please log in to view your messages.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: conversations, isLoading: conversationsLoading } = useQuery<ConversationWithParticipant[]>({
    queryKey: ["/api/conversations"],
    enabled: isAuthenticated,
    refetchInterval: 10000,
  });

  useEffect(() => {
    if (initialConversationId && conversations && !selectedConversationId) {
      const exists = conversations.some(c => c.id === initialConversationId);
      if (exists) {
        setSelectedConversationId(initialConversationId);
        setInitialConversationId(null);
      }
    }
  }, [initialConversationId, conversations, selectedConversationId]);

  const { data: messages, isLoading: messagesLoading } = useQuery<MessageWithSender[]>({
    queryKey: ["/api/conversations", selectedConversationId, "messages"],
    enabled: !!selectedConversationId,
    refetchInterval: 5000,
  });

  const selectedConversation = conversations?.find(c => c.id === selectedConversationId);

  const sendMessage = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", `/api/conversations/${selectedConversationId}/messages`, {
        content,
      });
      return response.json();
    },
    onSuccess: () => {
      setMessageContent("");
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedConversationId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const markAsRead = useMutation({
    mutationFn: async (conversationId: string) => {
      const response = await apiRequest("PATCH", `/api/conversations/${conversationId}/read`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  useEffect(() => {
    if (selectedConversationId && selectedConversation?.unreadCount && selectedConversation.unreadCount > 0) {
      markAsRead.mutate(selectedConversationId);
    }
  }, [selectedConversationId, selectedConversation?.unreadCount]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageContent.trim()) return;
    sendMessage.mutate(messageContent.trim());
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-6">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold" data-testid="text-messages-title">Messages</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-220px)]">
          <Card className="lg:col-span-1 flex flex-col overflow-hidden">
            <CardHeader className="pb-3 border-b flex-shrink-0">
              <CardTitle className="text-lg flex items-center gap-2">
                Conversations
                {conversations && conversations.length > 0 && (
                  <span className="text-muted-foreground text-sm font-normal">
                    ({conversations.length})
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <ScrollArea className="flex-1">
              <CardContent className="p-2">
                {conversationsLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center gap-3 p-3">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-2 flex-1">
                          <Skeleton className="h-4 w-2/3" />
                          <Skeleton className="h-3 w-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : conversations && conversations.length > 0 ? (
                  <div className="space-y-1">
                    {conversations.map((conversation) => (
                      <button
                        key={conversation.id}
                        onClick={() => setSelectedConversationId(conversation.id)}
                        className={`w-full text-left p-3 rounded-md transition-colors hover-elevate ${
                          selectedConversationId === conversation.id
                            ? "bg-accent"
                            : ""
                        }`}
                        data-testid={`button-conversation-${conversation.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="h-10 w-10 flex-shrink-0">
                            <AvatarImage 
                              src={conversation.otherParticipant.profileImageUrl || undefined} 
                              className="object-cover"
                            />
                            <AvatarFallback>
                              {conversation.otherParticipant.firstName?.charAt(0)}
                              {conversation.otherParticipant.lastName?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`font-medium truncate ${
                                conversation.unreadCount > 0 ? "font-semibold" : ""
                              }`}>
                                {conversation.otherParticipant.firstName || "User"}{" "}
                                {conversation.otherParticipant.lastName || ""}
                              </span>
                              {conversation.lastMessage && (
                                <span className="text-xs text-muted-foreground flex-shrink-0">
                                  {formatMessageTime(new Date(conversation.lastMessage.sentAt!))}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {conversation.lastMessage ? (
                                <p className={`text-sm truncate ${
                                  conversation.unreadCount > 0 
                                    ? "text-foreground font-medium" 
                                    : "text-muted-foreground"
                                }`}>
                                  {conversation.lastMessage.senderId === user?.id && (
                                    <span className="text-muted-foreground mr-1">You:</span>
                                  )}
                                  {conversation.lastMessage.content}
                                </p>
                              ) : (
                                <p className="text-sm text-muted-foreground italic">
                                  No messages yet
                                </p>
                              )}
                              {conversation.unreadCount > 0 && (
                                <span className="ml-auto flex-shrink-0 bg-primary text-primary-foreground text-xs font-medium px-2 py-0.5 rounded-full">
                                  {conversation.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground/30" />
                    <p className="mt-4 text-muted-foreground">No conversations yet</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Start a conversation from an application
                    </p>
                  </div>
                )}
              </CardContent>
            </ScrollArea>
          </Card>

          <Card className="lg:col-span-2 flex flex-col overflow-hidden">
            {selectedConversation ? (
              <>
                <CardHeader className="pb-3 border-b flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="lg:hidden"
                      onClick={() => setSelectedConversationId(null)}
                      data-testid="button-back-conversations"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <Avatar className="h-10 w-10">
                      <AvatarImage 
                        src={selectedConversation.otherParticipant.profileImageUrl || undefined}
                        className="object-cover"
                      />
                      <AvatarFallback>
                        {selectedConversation.otherParticipant.firstName?.charAt(0)}
                        {selectedConversation.otherParticipant.lastName?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">
                        {selectedConversation.otherParticipant.firstName || "User"}{" "}
                        {selectedConversation.otherParticipant.lastName || ""}
                      </p>
                      {selectedConversation.otherParticipant.email && (
                        <p className="text-sm text-muted-foreground">
                          {selectedConversation.otherParticipant.email}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <ScrollArea className="flex-1 p-4">
                  {messagesLoading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
                          <div className="flex items-end gap-2 max-w-[70%]">
                            {i % 2 !== 0 && <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />}
                            <Skeleton className={`h-16 ${i % 2 === 0 ? "w-48" : "w-64"} rounded-lg`} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : messages && messages.length > 0 ? (
                    <div className="space-y-4">
                      {messages.map((message) => {
                        const isOwn = message.senderId === user?.id;
                        return (
                          <div 
                            key={message.id} 
                            className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                          >
                            <div className={`flex items-end gap-2 max-w-[70%] ${isOwn ? "flex-row-reverse" : ""}`}>
                              {!isOwn && (
                                <Avatar className="h-8 w-8 flex-shrink-0">
                                  <AvatarImage 
                                    src={message.sender.profileImageUrl || undefined}
                                    className="object-cover"
                                  />
                                  <AvatarFallback className="text-xs">
                                    {message.sender.firstName?.charAt(0)}
                                    {message.sender.lastName?.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                              )}
                              <div className={`group`}>
                                <div 
                                  className={`px-4 py-2 rounded-lg ${
                                    isOwn 
                                      ? "bg-primary text-primary-foreground" 
                                      : "bg-muted"
                                  }`}
                                >
                                  <p className="break-words">{message.content}</p>
                                </div>
                                <div className={`flex items-center gap-1 mt-1 ${isOwn ? "justify-end" : ""}`}>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDetailedTime(new Date(message.sentAt!))}
                                  </span>
                                  {isOwn && (
                                    message.readAt ? (
                                      <CheckCheck className="h-3 w-3 text-primary" />
                                    ) : (
                                      <Check className="h-3 w-3 text-muted-foreground" />
                                    )
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center">
                        <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground/30" />
                        <p className="mt-4 text-muted-foreground">No messages yet</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Send a message to start the conversation
                        </p>
                      </div>
                    </div>
                  )}
                </ScrollArea>

                <div className="p-4 border-t flex-shrink-0">
                  <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <Input
                      value={messageContent}
                      onChange={(e) => setMessageContent(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1"
                      data-testid="input-message"
                    />
                    <Button 
                      type="submit" 
                      disabled={!messageContent.trim() || sendMessage.isPending}
                      data-testid="button-send-message"
                    >
                      {sendMessage.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground/30" />
                  <p className="mt-4 text-lg font-medium">Select a conversation</p>
                  <p className="text-muted-foreground mt-1">
                    Choose a conversation from the list to view messages
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
