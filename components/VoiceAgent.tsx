"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AssistantResponse, ConversationMessage } from "@/lib/types";
import { generateAssistantResponse } from "@/lib/assistant";
import styles from "./VoiceAgent.module.css";

type VoiceAgentProps = {
  onIntent?: (response: AssistantResponse) => void;
  contextSummary: string;
};

type RecognitionInstance = SpeechRecognition | null;

const INITIAL_MESSAGES: ConversationMessage[] = [
  {
    id: "welcome",
    role: "agent",
    content:
      "Hey there! I'm Jarvis, your catalog and operations copilot. Ask me about marketplace listings, daily priorities, or say “start listening” to use voice.",
    createdAt: new Date().toISOString(),
  },
];

export function VoiceAgent({ onIntent, contextSummary }: VoiceAgentProps) {
  const [messages, setMessages] = useState<ConversationMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef<RecognitionInstance>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const messagesRef = useRef<ConversationMessage[]>(INITIAL_MESSAGES);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const speak = useCallback((text: string) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    synthRef.current.speak(utterance);
  }, []);

  const submitMessage = useCallback(
    (content?: string) => {
      const trimmed = (content ?? input).trim();
      if (!trimmed) return;

      const userMessage: ConversationMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const history = [...messagesRef.current, userMessage];
      messagesRef.current = history;
      setMessages(history);
      setInput("");

      const response = generateAssistantResponse(trimmed, {
        messages: history,
        contextSummary,
      });

      const agentMessage: ConversationMessage = {
        id: `agent-${Date.now()}`,
        role: "agent",
        content: response.reply,
        createdAt: new Date().toISOString(),
      };

      const updatedHistory = [...history, agentMessage];
      messagesRef.current = updatedHistory;
      setMessages(updatedHistory);
      if (onIntent) {
        onIntent(response);
      }
      speak(response.reply);
    },
    [contextSummary, input, onIntent, speak],
  );

  useEffect(() => {
    synthRef.current = typeof window !== "undefined" ? window.speechSynthesis : null;

    if (typeof window === "undefined") {
      return;
    }

    const speechWindow = window as Window & { webkitSpeechRecognition?: SpeechRecognitionConstructor; SpeechRecognition?: SpeechRecognitionConstructor };
    const SpeechRecognitionConstructor = speechWindow.webkitSpeechRecognition ?? speechWindow.SpeechRecognition;

    if (!SpeechRecognitionConstructor) {
      recognitionRef.current = null;
      return;
    }

    const instance = new SpeechRecognitionConstructor();
    instance.continuous = false;
    instance.lang = "en-IN";
    instance.interimResults = false;

    instance.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      submitMessage(transcript);
    };

    instance.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = instance;

    return () => {
      instance.onresult = null;
      instance.onend = null;
      instance.stop();
    };
  }, [submitMessage]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Voice recognition is not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const activeSummary = useMemo(() => {
    const lastMessages = messages.slice(-6).map((m) => `${m.role === "agent" ? "Jarvis" : "You"}: ${m.content}`);
    return lastMessages.join("\n");
  }, [messages]);

  return (
     <section className={styles.wrapper} aria-label="Jarvis conversation">
       <header className={styles.header}>
         <div>
           <h1>Jarvis Control Room</h1>
           <p>Conversational cockpit for catalog ops, ready with your latest brief.</p>
         </div>
         <button
           type="button"
           className={`${styles.micButton} ${isListening ? styles.listening : ""}`}
           onClick={toggleListening}
           aria-pressed={isListening}
           aria-label={isListening ? "Stop listening" : "Start voice capture"}
         >
           <span className={styles.micIcon}>🎙️</span>
           {isListening ? "Listening…" : "Start voice"}
         </button>
       </header>

       <div className={styles.messages} data-summary={activeSummary}>
         {messages.map((message) => (
           <article key={message.id} className={`${styles.message} ${message.role === "agent" ? styles.agent : styles.user}`}>
             <div className={styles.messageMeta}>
               <span className={styles.messageRole}>{message.role === "agent" ? "Jarvis" : "You"}</span>
               <time>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
             </div>
             <p>{message.content}</p>
           </article>
         ))}
       </div>

       <form
         className={styles.form}
         onSubmit={(event) => {
           event.preventDefault();
           submitMessage();
         }}
       >
         <textarea
           value={input}
           onChange={(event) => setInput(event.target.value)}
           placeholder="Type a request… e.g. “Plan flipkart listing updates for this week.”"
           rows={3}
           aria-label="Message Jarvis"
         />
         <div className={styles.actions}>
           <button type="submit" className={styles.sendButton} disabled={!input.trim()}>
             Send
           </button>
           <button
             type="button"
             className={styles.speakButton}
             onClick={() => speak(`Here's where we are:\n${contextSummary}`)}
             disabled={isSpeaking}
           >
             Speak summary
           </button>
         </div>
       </form>
     </section>
   );
 }

 export default VoiceAgent;
