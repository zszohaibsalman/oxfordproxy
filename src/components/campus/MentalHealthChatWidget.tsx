import { useEffect, useRef, useState } from 'react';
import { X, Send, Heart, ShieldCheck } from 'lucide-react';

interface Message {
  id: number;
  from: 'advisor' | 'user';
  text: string;
  time: string;
}

const now = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const initialMessages: Message[] = [
  {
    id: 1,
    from: 'advisor',
    text: "Welcome to Student Support. An advisor will be with you shortly. How can we help you today?",
    time: now(),
  },
];

const cannedReplies = [
  "Thank you for sharing. You're not alone — can you tell me a little more?",
  "That sounds really tough. An advisor will join this chat in just a moment.",
  "We're here for you 24/7. Would you like resources for counselling or a quick check-in call?",
];

interface Props {
  open: boolean;
  onClose: () => void;
}

const MentalHealthChatWidget = ({ open, onClose }: Props) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  if (!open) return null;

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const userMsg: Message = { id: Date.now(), from: 'user', text, time: now() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setTimeout(() => {
      const reply = cannedReplies[Math.floor(Math.random() * cannedReplies.length)];
      setMessages((m) => [...m, { id: Date.now() + 1, from: 'advisor', text: reply, time: now() }]);
    }, 900);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] w-[min(380px,calc(100vw-2rem))] rounded-2xl shadow-2xl border border-slate-200 bg-white overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 p-4 flex items-center gap-3 text-white">
        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
          <Heart size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-sm flex items-center gap-2">
            Student Support Chat
            <span className="w-1.5 h-1.5 bg-emerald-200 rounded-full animate-pulse" />
          </div>
          <div className="text-[10px] opacity-90 flex items-center gap-1">
            <ShieldCheck size={10} /> Secure · Confidential · 24/7
          </div>
        </div>
        <button onClick={onClose} aria-label="Close chat" className="p-1 rounded hover:bg-white/20 transition">
          <X size={18} />
        </button>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto bg-slate-50 p-4 space-y-3 max-h-[400px] min-h-[280px]">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed shadow-sm ${
              m.from === 'user'
                ? 'bg-emerald-500 text-white rounded-br-sm'
                : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
            }`}>
              <p>{m.text}</p>
              <p className={`text-[9px] mt-1 ${m.from === 'user' ? 'text-emerald-100' : 'text-slate-400'}`}>{m.time}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 p-3 bg-white flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Type your message…"
          className="flex-1 text-xs px-3 py-2 rounded-full bg-slate-100 border border-transparent focus:border-emerald-400 focus:bg-white focus:outline-none transition"
        />
        <button
          onClick={send}
          aria-label="Send message"
          className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition active:scale-95"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
};

export default MentalHealthChatWidget;
