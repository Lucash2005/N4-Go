"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "./page.module.css";

type MeResponse =
  | { authenticated: false }
  | {
      authenticated: true;
      username: string;
      displayName: string;
      ownMessage: string;
      assignedMessage: string;
      assignedUpdatedAt: string | null;
    };

export default function HomePage() {
  const [bootstrapping, setBootstrapping] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [ownMessage, setOwnMessage] = useState("");
  const [assignedMessage, setAssignedMessage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");

  const applyMe = useCallback((data: Extract<MeResponse, { authenticated: true }>) => {
    setAuthed(true);
    setDisplayName(data.displayName);
    setOwnMessage(data.ownMessage);
    setAssignedMessage(data.assignedMessage);
  }, []);

  const refreshMe = useCallback(async () => {
    const res = await fetch("/api/me", { credentials: "same-origin" });
    const data = (await res.json()) as MeResponse;
    if (!data.authenticated) {
      setAuthed(false);
      return false;
    }
    applyMe(data);
    return true;
  }, [applyMe]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refreshMe();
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
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "登入失敗");
        return;
      }
      setPassword("");
      await refreshMe();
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
      setOwnMessage(data.ownMessage ?? ownMessage);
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
      setOwnMessage("");
      setAssignedMessage("");
      setDisplayName("");
      setStatus("");
      setError("");
    } catch {
      setError("登出失敗");
    } finally {
      setBusy(false);
    }
  }

  async function onResetPairing(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/admin/reset-pairing", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "重設失敗");
        return;
      }
      setAdminPassword("");
      setStatus("配對已重新抽籤");
      if (authed) await refreshMe();
    } catch {
      setError("重設失敗，請稍後再試");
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
            四人秘密留言圈。登入後寫下你的話；你會讀到系統為你指定的另一人留言，彼此姓名保密。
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
                  placeholder="paul / wenchi / joanne / lucas"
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
                  placeholder="就是你的名字"
                  required
                />
              </label>
              {error ? <p className={styles.error}>{error}</p> : null}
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
                  <span className={styles.whoLabel}>目前登入</span>
                  <span className={styles.whoName}>{displayName}</span>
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

              <div className={styles.grid}>
                <div className={styles.box}>
                  <h2 className={styles.boxTitle}>你留下的訊息</h2>
                  <p className={styles.boxHint}>只有被系統指定的那一人看得到。可隨時修改後儲存。</p>
                  <textarea
                    className={styles.textarea}
                    value={ownMessage}
                    onChange={(e) => setOwnMessage(e.target.value)}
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
                    {!showAdmin && status ? <p className={styles.status}>{status}</p> : null}
                    {!showAdmin && error ? <p className={styles.error}>{error}</p> : null}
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
            </>
          )}

          <div className={styles.admin}>
            <button
              className={styles.adminToggle}
              type="button"
              onClick={() => setShowAdmin((v) => !v)}
            >
              {showAdmin ? "收起管理員重設" : "管理員重設配對"}
            </button>
            {showAdmin ? (
              <form className={styles.adminPanel} onSubmit={onResetPairing}>
                <label className={styles.label}>
                  管理員密碼
                  <input
                    className={styles.input}
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    autoComplete="off"
                    required
                  />
                </label>
                <div className={styles.buttonRow}>
                  <button className={styles.button} type="submit" disabled={busy}>
                    重新抽籤
                  </button>
                </div>
                {error ? <p className={styles.error}>{error}</p> : null}
                {status ? <p className={styles.status}>{status}</p> : null}
              </form>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
