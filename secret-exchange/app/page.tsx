"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import styles from "./page.module.css";

type MeResponse =
  | { authenticated: false }
  | {
      authenticated: true;
      gameStarted: boolean;
      joinedCount: number;
      ownMessage: string;
      assignedMessage: string;
    };

export default function HomePage() {
  const [bootstrapping, setBootstrapping] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [joinedCount, setJoinedCount] = useState(0);
  const ownMessageRef = useRef("");
  const savedMessageRef = useRef("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [hostPassword, setHostPassword] = useState("");
  const [ownMessage, setOwnMessage] = useState("");
  const [assignedMessage, setAssignedMessage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const applyMe = useCallback((
    data: Extract<MeResponse, { authenticated: true }>,
    syncOwn: boolean,
  ) => {
    setAuthed(true);
    setGameStarted(Boolean(data.gameStarted));
    setJoinedCount(data.joinedCount ?? 0);
    if (syncOwn || ownMessageRef.current === savedMessageRef.current) {
      ownMessageRef.current = data.ownMessage;
      savedMessageRef.current = data.ownMessage;
      setOwnMessage(data.ownMessage);
    }
    setAssignedMessage(data.assignedMessage);
  }, []);

  const refreshMe = useCallback(async (syncOwn = false) => {
    const res = await fetch("/api/me", { credentials: "same-origin" });
    const data = (await res.json()) as MeResponse;
    if (!data.authenticated) {
      setAuthed(false);
      setGameStarted(false);
      return false;
    }
    applyMe(data, syncOwn);
    return true;
  }, [applyMe]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refreshMe(true);
      } catch {
        if (!cancelled) setError("無法連線到伺服器");
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshMe]);

  useEffect(() => {
    if (!authed) return;
    const id = window.setInterval(() => {
      void refreshMe();
    }, 4000);
    return () => window.clearInterval(id);
  }, [authed, refreshMe]);

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password, joinCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "登入失敗");
        return;
      }
      setPassword("");
      setJoinCode("");
      await refreshMe(true);
    } catch {
      setError("登入失敗，請稍後再試");
    } finally {
      setBusy(false);
    }
  }

  async function onSave() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/message", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: ownMessage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "儲存失敗");
        return;
      }
      const saved = data.ownMessage ?? ownMessage;
      ownMessageRef.current = saved;
      savedMessageRef.current = saved;
      setOwnMessage(saved);
      setAssignedMessage(data.assignedMessage ?? assignedMessage);
      setStatus("已儲存");
    } catch {
      setError("儲存失敗，請稍後再試");
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    setBusy(true);
    setError("");
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      setAuthed(false);
      setUsername("");
      ownMessageRef.current = "";
      savedMessageRef.current = "";
      setOwnMessage("");
      setAssignedMessage("");
      setGameStarted(false);
      setStatus("");
      setError("");
    } catch {
      setError("登出失敗");
    } finally {
      setBusy(false);
    }
  }

  async function onStart() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/admin/start", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hostPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "開始失敗");
        return;
      }
      setHostPassword("");
      await refreshMe();
    } catch {
      setError("開始失敗，請稍後再試");
    } finally {
      setBusy(false);
    }
  }

  async function onRestart() {
    if (!window.confirm("重啟會清除所有資料，大家要重新登入。確定嗎？")) {
      return;
    }
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/admin/reset-pairing", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hostPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "重啟失敗");
        return;
      }
      setAuthed(false);
      setGameStarted(false);
      setJoinedCount(0);
      setOwnMessage("");
      setAssignedMessage("");
      ownMessageRef.current = "";
      savedMessageRef.current = "";
      setUsername("");
      setPassword("");
      setJoinCode("");
      setHostPassword("");
      setStatus("已清除所有資料，請重新登入");
    } catch {
      setError("重啟失敗，請稍後再試");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.shell}>
      <div className={styles.card}>
        <header className={styles.brand}>
          <div className={styles.seal} aria-hidden />
          <h1 className={styles.brandName}>Quiet Ring</h1>
          <p className={styles.brandLead}>
            秘密留言圈，人數不限。登入後寫下你的話；你會讀到系統為你指定的另一人留言，彼此姓名保密。輸入主持人密碼並按下開始後才配對。
          </p>
        </header>

        <section className={styles.panel}>
          {bootstrapping ? (
            <p className={styles.loading}>載入中…</p>
          ) : !authed ? (
            <form className={styles.loginForm} onSubmit={onLogin}>
              <label className={styles.label}>
                名字
                <input
                  className={styles.input}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder="你的名字"
                  required
                />
              </label>
              <label className={styles.label}>
                密碼
                <input
                  className={styles.input}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="第一次請自己設定"
                  required
                />
              </label>
              <label className={styles.label}>
                參加碼
                <input
                  className={styles.input}
                  type="password"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  autoComplete="off"
                  placeholder="第一次加入要填"
                />
              </label>
              <p className={styles.boxHint}>
                人數不限，開始前都可以加入。第一次使用這個名字時，要填參加碼，你輸入的密碼會成為之後登入的密碼。之後用同一個名字登入，不用再填參加碼。密碼和參加碼都不分大小寫。
              </p>
              {error ? <p className={styles.error}>{error}</p> : null}
              {status ? <p className={styles.status}>{status}</p> : null}
              <div className={styles.buttonRow}>
                <button className={styles.button} type="submit" disabled={busy}>
                  進入留言圈
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles.topBar}>
                <div className={styles.who}>
                  <span className={styles.whoLabel}>目前狀態</span>
                  <span className={styles.whoName}>{gameStarted ? "已開始" : "等待開始"}</span>
                </div>
                <button
                  className={`${styles.button} ${styles.buttonGhost}`}
                  type="button"
                  onClick={onLogout}
                  disabled={busy}
                >
                  登出
                </button>
              </div>

              {!gameStarted ? (
                <div className={styles.box}>
                  <h2 className={styles.boxTitle}>還沒開始</h2>
                  <p className={styles.boxHint}>
                    你已登入。輸入主持人密碼並按下開始後，留言就會開始。目前 {joinedCount} 人已登入。
                  </p>
                  <label className={styles.label}>
                    主持人密碼
                    <input
                      className={styles.input}
                      type="password"
                      value={hostPassword}
                      onChange={(e) => setHostPassword(e.target.value)}
                      autoComplete="off"
                      placeholder="只有主持人知道"
                    />
                  </label>
                  <div className={styles.buttonRow}>
                    <button
                      className={styles.button}
                      type="button"
                      onClick={onStart}
                      disabled={busy || joinedCount < 2 || hostPassword.trim() === ""}
                    >
                      開始
                    </button>
                    {joinedCount < 2 ? (
                      <p className={styles.boxHint}>至少要有兩人登入才能開始。</p>
                    ) : null}
                  </div>
                  <div className={styles.buttonRow}>
                    <button
                      className={`${styles.button} ${styles.buttonGhost}`}
                      type="button"
                      onClick={onRestart}
                      disabled={busy || hostPassword.trim() === ""}
                    >
                      重啟
                    </button>
                  </div>
                  {error ? <p className={styles.error}>{error}</p> : null}
                </div>
              ) : (
                <div className={styles.grid}>
                  <div className={styles.box}>
                    <h2 className={styles.boxTitle}>你留下的訊息</h2>
                    <p className={styles.boxHint}>只有被系統指定的那一人看得到。可隨時修改後儲存。</p>
                    <textarea
                      className={styles.textarea}
                      value={ownMessage}
                      onChange={(e) => {
                        ownMessageRef.current = e.target.value;
                        setOwnMessage(e.target.value);
                      }}
                      maxLength={4000}
                      placeholder="寫下你想留下的話…"
                    />
                    <div className={styles.buttonRow}>
                      <button
                        className={styles.button}
                        type="button"
                        onClick={onSave}
                        disabled={busy}
                      >
                        儲存
                      </button>
                      {status ? <p className={styles.status}>{status}</p> : null}
                      {error ? <p className={styles.error}>{error}</p> : null}
                    </div>
                  </div>

                  <div className={styles.box}>
                    <h2 className={styles.boxTitle}>
                      <span className={styles.liveDot} aria-hidden />
                      為你指定的訊息
                    </h2>
                    <p className={styles.boxHint}>
                      不會顯示是誰寫的。內容每幾秒自動更新。
                    </p>
                    <textarea
                      className={styles.textarea}
                      value={assignedMessage}
                      readOnly
                      placeholder="對方還沒寫下任何話…"
                    />
                  </div>
                </div>
              )}

              {gameStarted ? (
                <div className={styles.admin}>
                  <p className={styles.boxHint}>
                    重啟會清除所有資料。之後大家要重新登入，再輸入主持人密碼按開始。
                  </p>
                  <label className={styles.label}>
                    主持人密碼
                    <input
                      className={styles.input}
                      type="password"
                      value={hostPassword}
                      onChange={(e) => setHostPassword(e.target.value)}
                      autoComplete="off"
                      placeholder="只有主持人知道"
                    />
                  </label>
                  <div className={styles.buttonRow}>
                    <button
                      className={styles.button}
                      type="button"
                      onClick={onRestart}
                      disabled={busy || hostPassword.trim() === ""}
                    >
                      重啟
                    </button>
                  </div>
                  {error ? <p className={styles.error}>{error}</p> : null}
                </div>
              ) : null}
            </>
          )}

        </section>
      </div>
    </main>
  );
}
