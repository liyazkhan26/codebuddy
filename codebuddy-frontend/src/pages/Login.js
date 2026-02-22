import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";

function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.access_token) {
        onLogin(data.access_token);
      } else {
        alert(data.detail || "Invalid credentials");
      }
    } catch (err) {
      alert("Server error. Try again.");
    }
  };

 const handleGoogleSuccess = async (credentialResponse) => {
  try {
    const res = await fetch("http://127.0.0.1:8000/google-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: credentialResponse.credential,
      }),
    });

    const data = await res.json();

    if (res.ok && data.access_token) {
      onLogin(data.access_token);
    } else {
        alert(data.detail || JSON.stringify(data));
    }
  } catch (error) {
    alert("Server error");
  }
};

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.logo}>CodeBuddy</h1>
        <h2 style={styles.title}>Welcome Back</h2>

        <input
          style={styles.input}
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          style={styles.input}
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button style={styles.mainBtn} onClick={handleLogin}>
          Login
        </button>

        <div style={styles.dividerText}>OR</div>

        <div style={{ marginTop: "10px" }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => alert("Google Sign In Failed")}
          />
        </div>

        <p style={styles.linkText}>
          Don’t have an account?{" "}
          <span style={styles.link} onClick={() => navigate("/register")}>
            Create one
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f0f0f",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    width: "420px",
    backgroundColor: "#1a1a1a",
    padding: "40px",
    borderRadius: "20px",
    boxShadow: "0 0 40px rgba(0,0,0,0.6)",
    textAlign: "center",
    color: "white",
  },
  logo: {
    color: "#20a7e0",
    marginBottom: "10px",
  },
  title: {
    marginBottom: "20px",
  },
  input: {
    width: "100%",
    padding: "12px",
    marginTop: "12px",
    borderRadius: "10px",
    border: "1px solid #333",
    backgroundColor: "#222",
    color: "white",
  },
  mainBtn: {
    width: "100%",
    padding: "12px",
    marginTop: "15px",
    borderRadius: "25px",
    border: "none",
    backgroundColor: "#20a7e0",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
  },
  dividerText: {
    marginTop: "20px",
    marginBottom: "10px",
    color: "#888",
  },
  linkText: {
    marginTop: "20px",
    fontSize: "14px",
    color: "#aaa",
  },
  link: {
    color: "#20a7e0",
    cursor: "pointer",
  },
};

export default Login;