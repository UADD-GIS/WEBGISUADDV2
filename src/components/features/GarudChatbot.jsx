import { useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setChatOpen } from "../../lib/redux/slices/uiSlice";
import { createGarudEngine, formatGarudResponseHtml } from "../../services/garudAi.service";
import { downloadCsv } from "../../utils/csvExport";
import { SkeletonLine } from "../common/Skeleton";

const QUICK_QUESTIONS = {
  en: [
    { label: "Bhopal property count", text: "Bhopal ULB total properties" },
    { label: "Floor-wise count", text: "Berasia ULB floor wise property detail" },
    { label: "Unpaid property tax", text: "Bhopal ULB tax unpaid properties" }
  ],
  hi: [
    { label: "इंदौर संपत्ति संख्या", text: "Indore district me total property" },
    { label: "भोपाल बकाया टैक्स", text: "Bhopal nagar nigam me tax unpaid property" },
    { label: "वार्ड अनुसार संपत्ति", text: "Bhopal ULB ward wise property" }
  ]
};

export default function GarudChatbot() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.chatOpen);
  const filters = useAppSelector((s) => s.filters);

  const [language, setLanguage] = useState("en");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "bot",
      text: "Namaste! 👋 Welcome to GARUD AI Assistant. Ask me about live GIS properties, tax, assessment, ABPAS status, new properties, floor counts or area in an MP ULB.",
      choices: [],
      result: null
    }
  ]);

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const engine = useMemo(
    () =>
      createGarudEngine({
        getFilters: () => ({
          district: filtersRef.current.district,
          ulb: filtersRef.current.ulb,
          ward: filtersRef.current.ward
        })
      }),
    []
  );

  async function sendQuestion(rawText, overrides = {}, shownLabel = null) {
    const q = String(rawText || "").trim();
    if (!q || busy) return;

    setBusy(true);
    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, sender: "user", text: shownLabel || q }
    ]);

    try {
      const result = await engine.ask(q, overrides);
      const html = formatGarudResponseHtml(result);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-b`,
          sender: "bot",
          html,
          question: q,
          overrides,
          choices: result?.type === "ask" ? result.choices || [] : [],
          result: result?.type === "result" ? result : null
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-e`,
          sender: "bot",
          text: `GIS query failed: ${err?.message || "Please try again."}`
        }
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleExportCsv(result, question) {
    if (!result) return;
    const rows = [
      ["Question", question],
      ["Area", result.area],
      ["Layer", result.layer.title],
      ["Filter", result.where],
      ["Count", result.count]
    ];
    if (result.groups) {
      rows.push([], [result.groupField?.name || "Group", "Count"]);
      result.groups.forEach((g) => rows.push([g.label, g.count]));
    }
    downloadCsv("garud-ai-report.csv", ["Metric", "Value"], rows);
  }

  function handleClear() {
    engine.reset();
    setMessages([
      {
        id: "welcome",
        sender: "bot",
        text:
          language === "hi"
            ? "नमस्ते! 👋 GARUD AI Assistant में आपका स्वागत है। Live GIS properties, tax, या infrastructure के बारे में पूछें।"
            : "Namaste! 👋 Welcome to GARUD AI Assistant. Ask me about live GIS properties, tax, assessment, ABPAS status, new properties, floor counts or area in an MP ULB.",
        choices: [],
        result: null
      }
    ]);
  }

  return (
    <div className="dashboard-chatbot-shell">
      <button
        id="chatLauncher"
        type="button"
        className="chat-launcher"
        aria-label={open ? "Close chatbot" : "Open AI assistant"}
        title="Click to Open AI assistant"
        aria-controls="chatWidget"
        aria-expanded={open}
        onClick={() => dispatch(setChatOpen(!open))}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5z" />
          <path d="M8 10h8M8 14h5" />
        </svg>
        <span className="launcher-dot" />
      </button>

      <section
        id="chatWidget"
        className={`chat-widget ${open ? "open" : ""}`}
        role="dialog"
        aria-label="AI Assistant"
        aria-modal="false"
      >
        <header className="chat-header">
          <div className="bot-avatar" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="7" width="16" height="13" rx="4" />
              <path d="M12 3v4M9 12h.01M15 12h.01M9 16h6" />
              <path d="M2 12v3M22 12v3" />
            </svg>
          </div>

          <div className="header-info">
            <h2 id="botTitle">
              {language === "hi" ? "गरुड़ AI सहायक" : "GARUD AI Assistant"}
            </h2>
            <div className="status">
              <span className="status-dot" />
              <span id="onlineText">
                {language === "hi" ? "ऑनलाइन · मदद के लिए तैयार" : "Online · Ready to help"}
              </span>
            </div>
          </div>

          <div className="header-actions">
            <button
              className="header-btn"
              id="languageBtn"
              type="button"
              aria-label="Switch language"
              title="Switch language"
              onClick={() => setLanguage((l) => (l === "en" ? "hi" : "en"))}
            >
              {language === "en" ? "हि" : "EN"}
            </button>

            <button
              className="header-btn"
              id="clearBtn"
              type="button"
              aria-label="Clear conversation"
              title="Clear conversation"
              onClick={handleClear}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
                <path d="M10 10v6M14 10v6" />
              </svg>
            </button>

            <button
              className="header-btn"
              id="closeBtn"
              type="button"
              aria-label="Close chatbot"
              title="Close chatbot"
              onClick={() => dispatch(setChatOpen(false))}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </header>

        <div className="chat-body" id="chatBody" aria-live="polite" aria-relevant="additions text">
          <div className="date-label" id="dateLabel">
            {language === "hi" ? "आज" : "TODAY"}
          </div>
          <div id="messages">
            {messages.map((m) => (
              <div key={m.id} className={`message-row ${m.sender === "user" ? "user" : "bot"}`}>
                {m.sender !== "user" && <div className="mini-avatar">AI</div>}
                <div className="message-content">
                  {m.html ? (
                    <div
                      className="message gis-response"
                      dangerouslySetInnerHTML={{ __html: m.html }}
                    />
                  ) : (
                    <div className="message">{m.text}</div>
                  )}

                  {m.choices?.length > 0 && (
                    <div className="suggestion-grid mt-2">
                      {m.choices.map((c, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="ai-result-action"
                          onClick={() =>
                            sendQuestion(m.question, { ...m.overrides, ...c.set }, c.label)
                          }
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {m.result && (
                    <div className="mt-1 flex gap-2">
                      <button
                        type="button"
                        className="ai-result-action text-xs"
                        onClick={() => handleExportCsv(m.result, m.question)}
                      >
                        Export CSV
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="message-row bot">
                <div className="mini-avatar">AI</div>
                <div className="message" style={{ minWidth: "180px" }}>
                  <SkeletonLine width="160px" height="10px" />
                  <SkeletonLine width="120px" height="10px" style={{ marginTop: "6px" }} />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="quick-area" id="quickArea">
          <div className="quick-title" id="quickTitle">
            {language === "hi" ? "जल्दी पूछें" : "Quick questions"}
          </div>
          <div className="quick-questions" id="quickQuestions">
            {QUICK_QUESTIONS[language].map((q) => (
              <button
                key={q.text}
                type="button"
                className="quick-btn"
                onClick={() => sendQuestion(q.text)}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <footer className="chat-footer">
          <form
            id="chatForm"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
          >
            <div className="input-wrap">
              <input
                className="chat-input"
                id="chatInput"
                type="text"
                maxLength={1000}
                value={input}
                disabled={busy}
                onChange={(e) => setInput(e.target.value)}
                placeholder={language === "hi" ? "अपना संदेश लिखें..." : "Type your message..."}
              />
              <button className="send-btn" type="submit" disabled={busy} aria-label="Send message">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </div>
          </form>
          <div className="footer-note" id="footerNote">
            {language === "hi"
              ? "AI के जवाब की जाँच करना उचित है"
              : "AI responses may need verification"}
          </div>
        </footer>
      </section>
    </div>
  );
}
