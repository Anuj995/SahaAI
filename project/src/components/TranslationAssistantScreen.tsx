import React, { useState, useRef, useEffect } from "react";
import { Mic, Send } from "lucide-react";

type Language = "en" | "hi" | "mr" | "kok" | "kn" | "ru";

interface Message {
  id: string;
  side: "officer" | "visitor";
  original: string;
  translated: string;
}

const languages: { code: Language; name: string; speechCode: string }[] = [
  { code: "en", name: "English", speechCode: "en-US" },
  { code: "hi", name: "Hindi", speechCode: "hi-IN" },
  { code: "mr", name: "Marathi", speechCode: "mr-IN" },
  { code: "kok", name: "Konkani", speechCode: "kok-IN" },
  { code: "kn", name: "Kannada", speechCode: "kn-IN" },
  { code: "ru", name: "Russian", speechCode: "ru-RU" },
];

const TranslationAssistant: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [officerText, setOfficerText] = useState("");
  const [visitorText, setVisitorText] = useState("");
  const [officerLang, setOfficerLang] = useState<Language>("en");
  const [visitorLang, setVisitorLang] = useState<Language>("hi");
  const [micOnOfficer, setMicOnOfficer] = useState(false);
  const [micOnVisitor, setMicOnVisitor] = useState(false);
  const officerRecRef = useRef<any>(null);
  const visitorRecRef = useRef<any>(null);

  // Speak text in selected language
  const speak = (text: string, langCode: string) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langCode;
    window.speechSynthesis.speak(utter);
  };

  // Translate text using Google Translate free endpoint
  const translateText = async (text: string, from: Language, to: Language) => {
    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`
      );
      const data = await res.json();
      return data[0].map((t: any) => t[0]).join("");
    } catch {
      return "❌ Translation failed";
    }
  };

  const addMessage = (side: "officer" | "visitor", original: string, translated: string) => {
    const msg: Message = { id: Date.now().toString(), side, original, translated };
    setMessages(prev => [msg, ...prev]);
    speak(
      translated,
      side === "officer"
        ? languages.find(l => l.code === visitorLang)?.speechCode || "hi-IN"
        : languages.find(l => l.code === officerLang)?.speechCode || "en-US"
    );
  };

  const handleSendText = async (side: "officer" | "visitor") => {
    const text = side === "officer" ? officerText.trim() : visitorText.trim();
    if (!text) return;
    const translated = await translateText(
      text,
      side === "officer" ? officerLang : visitorLang,
      side === "officer" ? visitorLang : officerLang
    );
    addMessage(side, text, translated);
    side === "officer" ? setOfficerText("") : setVisitorText("");
  };

  // Start microphone recognition
  const startMic = (side: "officer" | "visitor") => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Speech Recognition not supported");

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang =
      side === "officer"
        ? languages.find(l => l.code === officerLang)?.speechCode || "en-US"
        : languages.find(l => l.code === visitorLang)?.speechCode || "hi-IN";

    let lastTranscript = "";
    let timer: any;

    rec.onresult = async (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      lastTranscript = transcript;

      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        if (lastTranscript.trim()) {
          const translated = await translateText(
            lastTranscript,
            side === "officer" ? officerLang : visitorLang,
            side === "officer" ? visitorLang : officerLang
          );
          addMessage(side, lastTranscript, translated);
          lastTranscript = "";
        }
      }, 1000);
    };

    rec.onend = () => {
      if ((side === "officer" && micOnOfficer) || (side === "visitor" && micOnVisitor)) {
        rec.start();
      }
    };

    if (side === "officer") officerRecRef.current = rec;
    else visitorRecRef.current = rec;

    rec.start();
  };

  const toggleMic = (side: "officer" | "visitor") => {
    if (side === "officer") {
      setMicOnOfficer(prev => !prev);
      if (!micOnOfficer) startMic("officer");
      else officerRecRef.current?.stop();
    } else {
      setMicOnVisitor(prev => !prev);
      if (!micOnVisitor) startMic("visitor");
      else visitorRecRef.current?.stop();
    }
  };

  const clearChat = () => {
    setMessages([]);
    window.speechSynthesis.cancel();
    setMicOnOfficer(false);
    setMicOnVisitor(false);
    officerRecRef.current?.stop();
    visitorRecRef.current?.stop();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-3xl font-bold text-gray-800">🌍 Translation Chat</h2>
        <button
          onClick={clearChat}
          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
        >
          Clear Chat
        </button>
      </div>

      {/* Chat Box */}
      <div className="flex-1 border rounded-xl p-4 bg-white overflow-y-auto flex flex-col-reverse space-y-3 space-y-reverse shadow-lg"
           style={{ maxHeight: 450 }}
      >
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`max-w-2/3 p-3 rounded-xl shadow-md break-words
              ${msg.side === "officer"
                ? "bg-blue-100 self-start animate-slide-in-left"
                : "bg-yellow-100 self-end animate-slide-in-right"} 
              transform transition-all duration-300`}
          >
            <strong className="text-gray-700">{msg.side === "officer" ? "Officer" : "Visitor"}</strong>
            <div className="italic text-gray-600 mt-1">{msg.original}</div>
            <div className="text-gray-800 mt-1">{msg.translated}</div>
          </div>
        ))}
      </div>

      {/* Officer Input */}
      <div className="flex items-center space-x-2 mt-4">
        <select
          value={officerLang}
          onChange={e => setOfficerLang(e.target.value as Language)}
          className="border rounded-lg p-2 bg-white shadow focus:ring focus:ring-blue-200 transition"
        >
          {languages.map(l => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Officer message..."
          value={officerText}
          onChange={e => setOfficerText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") handleSendText("officer"); }}
          className="flex-1 border rounded-lg p-2 shadow focus:ring focus:ring-blue-200"
        />
        <button
          onClick={() => toggleMic("officer")}
          className={`relative p-3 rounded-full text-white transition ${
            micOnOfficer
              ? "bg-green-600 animate-pulse shadow-lg"
              : "bg-gray-400"
          }`}
          title={micOnOfficer ? "Mic On" : "Mic Off"}
        >
          <Mic />
        </button>
        <button
          onClick={() => handleSendText("officer")}
          className="p-3 bg-blue-600 rounded-full text-white transition"
        >
          <Send />
        </button>
      </div>

      {/* Visitor Input */}
      <div className="flex items-center space-x-2 mt-2">
        <select
          value={visitorLang}
          onChange={e => setVisitorLang(e.target.value as Language)}
          className="border rounded-lg p-2 bg-white shadow focus:ring focus:ring-yellow-200 transition"
        >
          {languages.map(l => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Visitor message..."
          value={visitorText}
          onChange={e => setVisitorText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") handleSendText("visitor"); }}
          className="flex-1 border rounded-lg p-2 shadow focus:ring focus:ring-yellow-200"
        />
        <button
          onClick={() => toggleMic("visitor")}
          className={`relative p-3 rounded-full text-white transition ${
            micOnVisitor
              ? "bg-green-600 animate-pulse shadow-lg"
              : "bg-gray-400"
          }`}
          title={micOnVisitor ? "Mic On" : "Mic Off"}
        >
          <Mic />
        </button>
        <button
          onClick={() => handleSendText("visitor")}
          className="p-3 bg-yellow-500 rounded-full text-white transition"
        >
          <Send />
        </button>
      </div>

      {/* Tailwind Animations */}
      <style>
        {`
          @keyframes slide-in-left {
            0% { opacity: 0; transform: translateX(-50%); }
            100% { opacity: 1; transform: translateX(0); }
          }
          @keyframes slide-in-right {
            0% { opacity: 0; transform: translateX(50%); }
            100% { opacity: 1; transform: translateX(0); }
          }
          .animate-slide-in-left { animation: slide-in-left 0.3s ease forwards; }
          .animate-slide-in-right { animation: slide-in-right 0.3s ease forwards; }
        `}
      </style>
    </div>
  );
};

export default TranslationAssistant;
