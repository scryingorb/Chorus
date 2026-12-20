import { useState } from "react";
import { api, setToken } from "./api";
import { Wordmark, wave } from "./Visuals";

export function Auth({ onAuth }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event, demo = false) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = demo ? { email: "demo@chorus.local", password: "chorus123" }
        : Object.fromEntries(new FormData(event.currentTarget));
      const endpoint = register && !demo ? "register" : "login";
      const result = await api("/api/auth/" + endpoint, { method: "POST", body: JSON.stringify(body) });
      setToken(result.token);
      onAuth(result.user);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  return <main className="auth">
    <section className="intro">
      <Wordmark/>
      <h1>Every voice adds<br/>to the <em>chorus.</em></h1>
      <img src={wave} alt=""/>
    </section>
    <section className="signIn">
      <Wordmark/>
      <h2>{register ? "Create your account" : "Welcome back"}</h2>
      <form className="editForm" onSubmit={submit}>
        {register && <>
          <label>Display name<input required name="displayName" autoComplete="name" minLength={2} maxLength={40}/></label>
          <label>Username<input required name="username" autoComplete="username" minLength={3} maxLength={20} pattern="[a-zA-Z0-9_]+"/></label>
        </>}
        <label>Email<input required name="email" type="email" autoComplete="email"/></label>
        <label>Password<input required name="password" type="password" autoComplete={register ? "new-password" : "current-password"}
          minLength={8} placeholder="At least 8 characters"/></label>
        {error && <p role="alert" className="danger">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
      </form>
      {!register && <button className="secondary" onClick={event => submit(event, true)} disabled={busy}>Try the demo account</button>}
      <p>{register ? "Already have an account?" : "New to Chorus?"} <button disabled={busy} onClick={() => {
        setRegister(!register);
        setError("");
      }}>{register ? "Sign in" : "Create an account"}</button></p>
    </section>
  </main>;
}
