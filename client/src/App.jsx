import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Home, Mail, Plus, Search, UserRound, Bell } from "lucide-react";
import { api, getToken, setToken } from "./api";
import { inside, profileUrl, Session, useSession } from "./session";
import { Avatar, Identity, ThemeSwitch } from "./Controls";
import { Wordmark } from "./Visuals";
import { Auth } from "./Auth";
import { Composer } from "./Composer";
import { Conversation } from "./Post";
import { Bookmarks, Discovery, Explore, Profile, Timeline } from "./Feed";
import { Activity, Chat, Inbox } from "./Social";

const entries = [
  ["/", "Home", Home], ["/explore", "Explore", Search], ["/notifications", "Notifications", Bell],
  ["/messages", "Messages", Mail], ["/bookmarks", "Bookmarks", Bookmark], ["/profile", "Profile", UserRound],
];

function Navigation({ unread }) {
  const { pathname } = useLocation();
  const { user, compose } = useSession();
  function item(index, mobile = false) {
    const [path, title, Icon] = entries[index];
    const to = path === "/profile" ? profileUrl(user) : path;
    const active = pathname === to || (index === 3 && pathname.startsWith("/messages/"));
    return <Link key={title} to={to} state={inside} aria-label={title} aria-current={active ? "page" : undefined}
      className={"navItem" + (active ? " active" : "")}>
      <span className="navIcon"><Icon className="icon" size={mobile ? 24 : 22}/>
        {title === "Notifications" && unread && <i className="dot"/>}</span>
      <span className="navLabel">{title}</span>
    </Link>;
  }
  return <>
    <aside className="left">
      <Link className="logo" to="/" aria-label="Chorus home"><Wordmark/></Link>
      <nav aria-label="Main">{entries.map((_, i) => item(i))}</nav>
      <button className="primary newPost" aria-label="New post" onClick={() => compose()}><Plus size={21}/><span>New post</span></button>
      <div className="bottomUser">
        <Link className="row meLink" to={profileUrl(user)} state={inside} aria-label="My profile">
          <Avatar person={user} size={39}/><Identity person={user}/>
        </Link>
        <ThemeSwitch/>
      </div>
    </aside>
    <nav className="mobile" aria-label="Mobile">
      {item(0, true)}{item(1, true)}
      <button className="newMobile" aria-label="New post" onClick={() => compose()}><Plus size={25}/></button>
      {item(4, true)}{item(3, true)}
    </nav>
  </>;
}

function Workspace({ user, setUser, logout }) {
  const [dark, setDark] = useState(() => localStorage.getItem("chorus_theme") === "dark");
  const [revision, setRevision] = useState(0);
  const [follows, setFollows] = useState({});
  const [draft, setDraft] = useState({ text: "", files: [] });
  const [showComposer, setComposer] = useState(false);
  const [unread, setUnread] = useState(false);
  const [notice, setNotice] = useState("");
  const replyDrafts = useRef(new Map()).current;
  const offsets = useRef(new Map()).current;
  const previews = useRef(new Set()).current;
  const filePicker = useRef(null);
  const noticeTimer = useRef();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const chat = path.startsWith("/messages/") || (path === "/messages" && new URLSearchParams(location.search).has("with"));
  const mode = path.startsWith("/posts/") ? "thread" : chat ? "dm" : path.split("/")[1] || "home";

  const refresh = useCallback(() => setRevision(n => n + 1), []);
  const notify = useCallback(message => {
    clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(""), 2300);
  }, []);
  const compose = (chooseFile = false) => {
    setComposer(true);
    if (chooseFile) filePicker.current?.click();
  };

  useLayoutEffect(() => {
    document.body.className = (dark ? "dark " : "") + "on-" + mode;
    localStorage.setItem("chorus_theme", dark ? "dark" : "light");
    document.querySelector('meta[name="theme-color"]').content = dark ? "#131313" : "#f8f7f4";
    const current = entries.find(([url]) => path === url || path.startsWith(url + "/"));
    document.title = "Chorus · " + (mode === "thread" ? "Conversation" : current?.[1] || "Home");
  }, [dark, mode, path]);

  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = previous;
      document.body.className = "";
      document.querySelector('meta[name="theme-color"]').content = "#f8f7f4";
      document.title = "Chorus";
      clearTimeout(noticeTimer.current);
      for (const url of previews) URL.revokeObjectURL(url);
      previews.clear();
    };
  }, [previews]);

  useEffect(() => {
    if (path === "/notifications") return;
    const controller = new AbortController();
    const { signal } = controller;
    const check = () => api("/api/notifications", { signal })
      .then(data => { if (!signal.aborted) setUnread(data.unread > 0); })
      .catch(() => {});
    check();
    const timer = setInterval(check, 30000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [path]);

  useEffect(() => {
    if (path === "/" && new URLSearchParams(location.search).get("compose") === "1") {
      setComposer(true);
      navigate("/", { replace: true });
    }
    function keydown(event) {
      if (event.defaultPrevented || document.querySelector("dialog[open]") ||
          event.target.matches("input,textarea,[contenteditable=true]")) return;
      if (event.key === "Escape" && location.state?.inside) navigate(-1);
      if (event.key === "/" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        const field = document.querySelector(".railSearch input");
        if (field?.offsetWidth) field.focus();
        else if (path === "/explore") document.querySelector(".explore input")?.focus();
        else navigate("/explore", { state: { inside: true, search: true } });
      }
    }
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [location, navigate, path]);

  return <Session.Provider value={{ user, setUser, logout, dark, setDark, replyDrafts, draft, setDraft,
    compose, showComposer, setComposer, filePicker, previews, offsets, notify, unread, setUnread, refresh,
    revision, follows, setFollows }}>
    <a className="skip" href="#main">Skip to content</a>
    <div className="layout">
      <Navigation unread={unread}/>
      <main id="main" tabIndex="-1">
        <Routes>
          <Route path="/" element={<Timeline/>}/>
          <Route path="/explore" element={<Explore/>}/>
          <Route path="/bookmarks" element={<Bookmarks/>}/>
          <Route path="/profile/:username" element={<Profile/>}/>
          <Route path="/posts/:id" element={<Conversation key={location.key}/>}/>
          <Route path="/notifications" element={<Activity/>}/>
          <Route path="/messages" element={chat ? <Chat key={location.key}/> : <Inbox/>}/>
          <Route path="/messages/:userId" element={<Chat key={location.key}/>}/>
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
      </main>
      <Discovery/>
    </div>
    <Composer/>
    <div id="notice" role="status" className={notice ? "visible" : ""}>{notice}</div>
  </Session.Provider>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setChecking(false);
    setFailed(false);
    navigate("/", { replace: true });
  }, [navigate]);

  useEffect(() => {
    const sync = event => {
      if (event.key === "chorus_token" || event.key === null) window.location.reload();
    };
    window.addEventListener("storage", sync);
    window.addEventListener("chorus:expired", logout);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("chorus:expired", logout);
    };
  }, [logout]);
  useEffect(() => {
    if (!checking) return;
    const controller = new AbortController();
    const { signal } = controller;
    api("/api/auth/me", { signal }).then(result => {
      if (!signal.aborted) setUser(result.user);
    }).catch(error => {
      if (!signal.aborted && error.status !== 401) setFailed(true);
    }).finally(() => { if (!signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, [checking]);

  if (checking) return <div className="loading"><Wordmark/></div>;
  if (failed) return <div className="empty"><Wordmark/><p>Chorus couldn’t reach the server.</p>
    <button className="primary" onClick={() => { setFailed(false); setChecking(true); }}>Retry</button>
    <button onClick={logout}>Sign out</button></div>;
  return user ? <Workspace key={user.id} user={user} setUser={setUser} logout={logout}/> : <Auth onAuth={setUser}/>;
}
