import React, { useEffect, useState } from "react";

function History() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/history")
      .then((res) => res.json())
      .then((data) => setHistory(data.history));
  }, []);

  return (
    <div>
      <h2>Attempt History</h2>
      {history.map((item) => (
        <div key={item.id} style={{ marginBottom: "10px" }}>
          <strong>{item.problem_title}</strong> | {item.mode} | {item.skill_level || item.judge_status}
        </div>
      ))}
    </div>
  );
}

export default History;