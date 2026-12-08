import { useEffect, useRef, useState } from "react";
import { Client } from "@gradio/client";
import Markdown from "react-markdown";

type Message = { role: "user" | "assistant"; content: string };

const SPACE = "prasss/chat-rag-portofolio";
const ERROR_REPLY =
  "Sorry, the assistant is unreachable right now. Please try again in a moment.";

const SUGGESTIONS = [
  "What RAG projects has he built?",
  "Which vector DB does he use?",
  "Experience with LangGraph?",
];

const ChatBox = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Promise<Client> | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // Pre-warm Space saat halaman dimuat (free tier tidur, cold start 30-60s).
  useEffect(() => {
    fetch("https://prasss-chat-rag-portofolio.hf.space/gradio_api/info").catch(() => {});
  }, []);

  const getApp = () => {
    if (!appRef.current) appRef.current = Client.connect(SPACE);
    return appRef.current;
  };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setLoading(true);
    setSlow(false);
    // Muncul setelah 7 detik, lalu balik ke "Menghubungkan…" setelah 4 detik.
    const slowTimer = setTimeout(() => setSlow(true), 7000);
    const resetTimer = setTimeout(() => setSlow(false), 11000);

    let reply = ERROR_REPLY;
    try {
      const app = await getApp();
      // Server stateless: kirim pesan saja, history dikirim kosong.
      const res = await app.predict("/chat", [message, []]);
      const answer = (res.data as unknown[])?.[0];
      if (typeof answer === "string" && answer.trim()) reply = answer;
    } catch {
      appRef.current = null; // paksa reconnect di percobaan berikutnya
    }

    clearTimeout(slowTimer);
    clearTimeout(resetTimer);
    setSlow(false);
    setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col w-full h-[480px] md:h-[520px] bg-[var(--component-bg)] border border-[var(--white-icon-tr)] rounded-2xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--white-icon-tr)]">
        <span className="size-2 rounded-full bg-[var(--sec)]" />
        <span className="text-[var(--white)] text-sm font-medium">
          Ask me anything about Prasetya
        </span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center gap-3">
            <p className="text-[var(--white)] text-sm">
              Ask anything about his <span className="text-[var(--sec-2)]">experience</span>, <span className="text-[var(--sec-2)]">projects</span>, or <span className="text-[var(--sec-2)]">stack</span>.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs text-[var(--white)] bg-[var(--white-icon-tr)] border border-[var(--white-icon-tr)] rounded-full px-3 py-1.5 hover:bg-[var(--sec)] hover:text-black hover:border-[var(--sec)] transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "user" ? (
                <p className="text-sm rounded-2xl px-3 py-2 max-w-[85%] whitespace-pre-wrap break-words bg-[var(--sec)] text-black">
                  {m.content}
                </p>
              ) : (
                <div className="text-sm rounded-2xl px-3 py-2 max-w-[85%] break-words bg-[var(--white-icon-tr)] text-[var(--white)] [&_p]:m-0 [&_p+p]:mt-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_li]:my-0.5 [&_strong]:font-semibold [&_strong]:text-[var(--sec-2)] [&_a]:underline">
                  <Markdown>{m.content}</Markdown>
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="text-sm rounded-2xl px-3 py-2 bg-[var(--white-icon-tr)] text-[var(--white-icon)]">
              {slow ? (
                "Sorry this takes a while — free API tier :("
              ) : (
                <span className="flex gap-1 items-center h-5" aria-label="Typing">
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      className="size-1.5 rounded-full bg-current animate-bounce"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 p-4 border-t border-[var(--white-icon-tr)]"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question…"
          aria-label="Message"
          className="flex-1 min-w-0 bg-transparent text-sm text-[var(--white)] placeholder:text-[var(--white-icon)] outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send"
          className="shrink-0 p-2 rounded-xl text-[var(--white)] border border-[var(--white-icon-tr)] hover:bg-[var(--white-icon-tr)] disabled:opacity-40 transition"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-4"
          >
            <path d="M3.4 20.4 21.85 12 3.4 3.6 3.39 10.1 15.5 12 3.39 13.9z" />
          </svg>
        </button>
      </form>
    </div>
  );
};

export default ChatBox;
