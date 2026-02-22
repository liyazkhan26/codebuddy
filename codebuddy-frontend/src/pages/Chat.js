import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import buddyLogo from "../assets/codebuddy-logo.png"; 

function Chat({ onLogout }) {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [activeChatId, setActiveChatId] = useState(null); // ✅ added
  const [openMenuId, setOpenMenuId] = useState(null);

  const chatEndRef = useRef(null);

  const handleDeleteChat = async (id) => {
  try {
    await fetch(`http://localhost:8000/history/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    setHistory(prev => prev.filter(chat => chat.id !== id));

    if (activeChatId === id) {
      setMessages([]);
      setActiveChatId(null);
    }

    setOpenMenuId(null);

  } catch (error) {
    console.error("Delete failed", error);
  }
};

  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      @keyframes blinkDots {
        0% { opacity: 0.2; }
        20% { opacity: 1; }
        100% { opacity: 0.2; }
      }
      @keyframes blinkCursor {
        0% { opacity: 1; }
        50% { opacity: 0; }
        100% { opacity: 1; }
      }
      @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
      }

    @keyframes wave {
    0% { transform: rotate(0deg); }
    15% { transform: rotate(14deg); }
    30% { transform: rotate(-8deg); }
    40% { transform: rotate(14deg); }
    50% { transform: rotate(-4deg); }
    60% { transform: rotate(10deg); }
    70% { transform: rotate(0deg); }
    }
    `;
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    if (!token) {
      navigate("/");
      return;
    }
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setUserEmail(payload.sub);
    } catch {}
  }, [token, navigate]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("http://localhost:8000/history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setHistory(data.history || []);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchHistory();
  }, [fetchHistory, token]);

  // ✅ NEW FUNCTION — Load Previous Chat
  const handleSelectHistory = (item) => {
    setActiveChatId(item.id);
    if (item.conversation) {
      setMessages(item.conversation);
    }
  };

  const typeEffect = (text) => {
    let index = 0;
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "" },
    ]);

    const interval = setInterval(() => {
      index += 2; 
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].content = text.slice(0, index);
        return updated;
      });

      if (index >= text.length) {
        clearInterval(interval);
        setLoading(false);
      }
    }, 1);
  };

  const handleSubmit = async () => {
    if (!input.trim() || loading) return;
    const userText = input;
    setMessages((prev) => [...prev, { role: "user", content: userText }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          problem_title: userText,
          problem_description: "",
          user_code: "",
        }),
      });
      const data = await res.json();
      typeEffect(data.explanation || "No response");
      fetchHistory();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const userInitial = userEmail ? userEmail.charAt(0).toUpperCase() : "U";

  const CodeBlock = ({ language, value }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
      navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div style={styles.codeContainer}>
        <div style={styles.codeWrapper}>
          <div style={styles.codeFloatingBtns}>
            <button
              style={styles.codeIconBtn}
              onClick={handleCopy}
              title="Copy Code"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              {copied && <span style={styles.copyFeedback}>Copied!</span>}
            </button>
          </div>

          <SyntaxHighlighter
            language={language}
            style={oneDark}
            customStyle={styles.codeBlock}
          >
            {value}
          </SyntaxHighlighter>
        </div>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={{ ...styles.sidebar, width: collapsed ? "70px" : "260px" }}>
        <div>
          <button style={styles.collapseBtn} onClick={() => setCollapsed(!collapsed)}>☰</button>
          {!collapsed && (
            <>
              <div style={styles.logo}>CodeBuddy</div>
              <button style={styles.newChatButton} onClick={() => {
                setMessages([]);
                setActiveChatId(null);
              }}>
                + New Chat
              </button>

              <div style={styles.chatHeading}>Your Chats</div>
            </>
          )}
        </div>
{/* ✅ CHAT HISTORY CLICKABLE */}
{!collapsed && (
  <div style={styles.chatList}>
    {history.map((item) => (
      <div
        key={item.id}
        style={{
          ...styles.chatItem,
          background:
            activeChatId === item.id ? "#2563eb" : "#1f2937",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {/* Chat Title */}
        <div
          style={{ flex: 1 }}
          onClick={() => handleSelectHistory(item)}
        >
          {item.problem_title}
        </div>

        {/* 3 DOT MENU */}
        <div style={styles.menuWrapper}>
          <span
            style={styles.menuDots}
            onClick={() =>
              setOpenMenuId(
                openMenuId === item.id ? null : item.id
              )
            }
          >
            ⋮
          </span>

          {openMenuId === item.id && (
            <div style={styles.dropdown}>
              <div
                style={styles.deleteOption}
                onClick={() => handleDeleteChat(item.id)}
              >
                Delete
              </div>
            </div>
          )}
        </div>
      </div>
    ))}
  </div>
)}

        <div style={styles.userSection}>
          <div style={styles.userRow}>
            <div style={styles.avatar}>{userInitial}</div>
            {!collapsed && (
              <div>
                <div style={styles.userEmail}>{userEmail}</div>
                <div style={styles.logout} onClick={onLogout}>Logout</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={styles.main}>
        <div style={styles.chatArea}>

            {messages.length === 0 && (
    <div style={styles.welcomeContainer}>
      <h1 style={styles.welcomeTitle}>
        Heyy Buddy <span style={styles.wave}>👋</span>
      </h1>
      <p style={styles.welcomeSubtitle}>
        What’s up? Ready to solve something awesome today?
      </p>
    </div>
  )}
          {messages.map((msg, index) => (
            <div key={index} style={msg.role === "user" ? styles.userMessage : styles.aiWrapper}>
              {msg.role === "assistant" && (
                <img src={buddyLogo} alt="CodeBuddy" style={styles.aiLogo} />
              )}
              <div style={styles.messageContent}>
                {msg.role === "assistant" ? (
                  <>
                    <ReactMarkdown
                      components={{
                        code({ inline, className, children }) {
                          const match = /language-(\w+)/.exec(className || "");
                          return !inline && match ? (
                            <CodeBlock language={match[1]} value={String(children)} />
                          ) : (
                            <code style={styles.inlineCode}>{children}</code>
                          );
                        },
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                    {loading && index === messages.length - 1 && (
                      <span style={styles.cursor}>|</span>
                    )}
                  </>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div style={styles.thinking}>
              <span style={{ ...styles.dot, animationDelay: "0s" }}></span>
              <span style={{ ...styles.dot, animationDelay: "0.2s" }}></span>
              <span style={{ ...styles.dot, animationDelay: "0.4s" }}></span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div style={styles.inputWrapper}>
          <div style={styles.inputBox}>
            <input
              placeholder="Ask CodeBuddy..."
              value={input}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              style={styles.input}
            />
            <button onClick={handleSubmit} disabled={loading} style={styles.sendButton}>➤</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: { display: "flex", height: "100vh", background: "linear-gradient(135deg,#0f172a,#0d1117)", color: "white" },
  sidebar: { display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#111827", padding: "20px" },
  collapseBtn: { background: "none", border: "none", color: "white", fontSize: "20px", cursor: "pointer" },
  logo: { fontSize: "22px", fontWeight: "bold", margin: "20px 0" },
  newChatButton: { padding: "10px", background: "#2563eb", border: "none", borderRadius: "10px", color: "white", cursor: "pointer" },
  chatList: { flex: 1, overflowY: "auto", marginTop: "20px" },
  chatItem: { padding: "10px", borderRadius: "8px", marginBottom: "8px", background: "#1f2937", cursor: "pointer" },
  userSection: { borderTop: "1px solid #2a2a2a", paddingTop: "15px" },
  userRow: { display: "flex", alignItems: "center", gap: "10px" },
  avatar: { width: "45px", height: "45px", borderRadius: "50%", background: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold" },
  userEmail: { fontSize: "14px" },
  logout: { fontSize: "12px", color: "#aaa", cursor: "pointer" },
  main: { flex: 1, display: "flex", flexDirection: "column" },
  chatArea: { flex: 1, padding: "40px 15%", overflowY: "auto" },
  userMessage: { alignSelf: "flex-end", background: "#2563eb", padding: "12px 18px", borderRadius: "18px", marginBottom: "20px", maxWidth: "60%" },
  aiWrapper: { display: "flex", alignItems: "flex-start", marginBottom: "25px" },
  aiLogo: { width: "40px", height: "40px", borderRadius: "50%", marginRight: "12px", objectFit: "cover" },
  messageContent: { background: "#161b22", padding: "18px", borderRadius: "14px", maxWidth: "80%" },
  
  // Updated Styles for Code Block and Icon
  codeContainer: { position: "relative", margin: "1.5rem 0" },
  codeWrapper: { position: "relative", borderRadius: "8px", overflow: "hidden" },
  codeFloatingBtns: { position: "absolute", top: "12px", right: "12px", zIndex: 10 },
  codeIconBtn: { 
    background: "rgba(255, 255, 255, 0.08)", 
    border: "1px solid rgba(255, 255, 255, 0.1)", 
    borderRadius: "6px", 
    color: "#a0a0a0", 
    padding: "6px", 
    cursor: "pointer", 
    display: "flex", 
    alignItems: "center", 
    transition: "all 0.2s" 
  },
  copyFeedback: { fontSize: "11px", marginLeft: "8px", color: "#10b981" },
  codeBlock: { margin: 0, padding: "20px", borderRadius: "8px", fontSize: "14px" },
  
  inlineCode: { background: "#222", padding: "3px 6px", borderRadius: "6px" },
  thinking: { display: "flex", gap: "6px", padding: "10px 50px" },
  dot: { width: "8px", height: "8px", backgroundColor: "#3b82f6", borderRadius: "50%", animation: "blinkDots 1.4s infinite" },
  cursor: { marginLeft: "4px", animation: "blinkCursor 1s infinite" },
  inputWrapper: { padding: "25px", display: "flex", justifyContent: "center" },
  inputBox: { width: "750px", display: "flex", background: "#161b22", borderRadius: "50px", padding: "6px" },
  input: { flex: 1, background: "transparent", border: "none", outline: "none", color: "white", padding: "16px" },
  sendButton: { width: "55px", height: "55px", borderRadius: "50%", background: "#2563eb", border: "none", color: "white", cursor: "pointer" },

  chatHeading: {  
  marginTop: "20px",  
  marginBottom: "-10px",  
  fontSize: "14px",  
  color: "#9ca3af",  
  fontWeight: "600",  
},

welcomeContainer: {
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  alignItems: "center",
  textAlign: "center",
  animation: "fadeIn 0.8s ease",
},

welcomeTitle: {
  fontSize: "42px",
  fontWeight: "700",
  background: "linear-gradient(90deg, #3b82f6, #6366f1)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  marginBottom: "15px",
},

welcomeSubtitle: {
  fontSize: "18px",
  color: "#9ca3af",
},

wave: {
  display: "inline-block",
  animation: "wave 2s infinite",
},
};

export default Chat;