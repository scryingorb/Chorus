import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Bell, Bookmark, Camera, Compass, Heart, Home, ImagePlus, LogOut, Mail, Menu,
  MessageCircle, MoreHorizontal, Pencil, Plus, Repeat2, Search, Send, Settings,
  Share2, Trash2, UserRound, Users, X,
} from "lucide-react";
import { api, getToken, setToken } from "./api";

const AppContext = createContext(null);

function useApp() {
  return useContext(AppContext);
}

function ChorusLogo({ wordmark = true }) {
  return (
    <span className="brand" aria-label="Chorus">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="23" fill="#e21435" />
        <circle cx="26.5" cy="24" r="3.25" fill="white" />
        <path d="M21 15.5a10.2 10.2 0 0 0 0 17" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M15.3 10.2a17.6 17.6 0 0 0 0 27.6" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" opacity=".9" />
      </svg>
      {wordmark && <strong>chorus</strong>}
    </span>
  );
}

function initials(name = "Chorus") {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function Avatar({ user, size = "md" }) {
  return user?.avatarUrl ? <img className={`avatar avatar-${size}`} src={user.avatarUrl} alt="" /> : <span className={`avatar avatar-${size} avatar-fallback`}>{initials(user?.displayName)}</span>;
}

function timeAgo(value) {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", username: "", displayName: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event, demo = false) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = demo ? { email: "demo@chorus.local", password: "chorus123" } : form;
      const data = await api(`/api/auth/${demo ? "login" : mode}`, { method: "POST", body: JSON.stringify(payload) });
      setToken(data.token);
      onAuth(data.user);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-art">
        <ChorusLogo />
        <div>
          <span className="eyebrow">Find your people</span>
          <h1>Every voice adds<br />to the chorus.</h1>
          <p>Share ideas, photos, and moments with a community built around real conversation.</p>
        </div>
        <div className="auth-bubbles" aria-hidden="true"><span /><span /><span /></div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-logo"><ChorusLogo /></div>
          <p className="eyebrow">{mode === "login" ? "Welcome back" : "Join Chorus"}</p>
          <h2>{mode === "login" ? "Sign in to continue" : "Create your account"}</h2>
          <form onSubmit={submit}>
            {mode === "register" && <><label>Display name<input required value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} placeholder="Your name" /></label><label>Username<input required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} placeholder="yourname" /></label></>}
            <label>Email<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
            <label>Password<input type="password" required minLength="8" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /></label>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button full-button" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
          </form>
          {mode === "login" && <><div className="divider"><span>or</span></div><button className="secondary-button full-button" onClick={(event) => submit(event, true)} disabled={busy}>Try the demo account</button></>}
          <p className="auth-switch">{mode === "login" ? "New to Chorus?" : "Already have an account?"} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
        </div>
      </section>
    </main>
  );
}

function AppShell() {
  const { user, logout, unread } = useApp();
  const location = useLocation();
  const nav = [
    ["/", "Home", Home], ["/explore", "Explore", Compass], ["/notifications", "Notifications", Bell],
    ["/messages", "Messages", Mail], ["/bookmarks", "Bookmarks", Bookmark], [`/profile/${user.username}`, "Profile", UserRound],
  ];
  return (
    <div className="app-shell">
      <aside className="left-rail">
        <Link to="/" className="logo-link"><ChorusLogo /></Link>
        <nav>{nav.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><span><Icon />{label === "Notifications" && unread > 0 && <b>{unread}</b>}</span><em>{label}</em></NavLink>)}</nav>
        <Link to="/?compose=1" className="primary-button new-post"><Plus /> New post</Link>
        <div className="rail-profile"><Avatar user={user} /><span><strong>{user.displayName}</strong><small>@{user.username}</small></span><button onClick={logout} title="Sign out"><LogOut /></button></div>
      </aside>
      <main className="main-column"><Outlet /></main>
      <RightRail />
      <nav className="mobile-nav">{nav.slice(0, 5).map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === "/"} aria-label={label} className={({ isActive }) => isActive ? "active" : ""}><Icon />{label === "Notifications" && unread > 0 && <b>{unread}</b>}</NavLink>)}</nav>
      <div className="mobile-header"><Link to="/profile/me"><Avatar user={user} size="sm" /></Link><ChorusLogo wordmark={false} /><Link className="small-post-button" to="/?compose=1">Post</Link></div>
      {!location.pathname.startsWith("/messages") && <Link to="/?compose=1" className="floating-compose" aria-label="Create post"><Plus /></Link>}
    </div>
  );
}

function RightRail() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState([]);
  const [mix, setMix] = useState([]);
  useEffect(() => {
    Promise.all([api("/api/users/search"), api("/api/feed")])
      .then(([userData, feedData]) => {
        setPeople(userData.users.slice(0, 3));
        setMix([...feedData.posts].sort((a, b) => {
          const score = (post) => post.counts.likes + post.counts.comments + post.counts.reposts;
          return score(b) - score(a) || new Date(b.createdAt) - new Date(a.createdAt);
        }).slice(0, 4));
      })
      .catch(() => {});
  }, []);
  async function toggleFollow(person) {
    const data = await api(`/api/users/${person.id}/follow`, { method: "POST" });
    setPeople((current) => current.map((item) => item.id === person.id ? { ...item, followed: data.active } : item));
  }
  return (
    <aside className="right-rail">
      <form className="search-box" onSubmit={(event) => { event.preventDefault(); navigate(`/explore?q=${encodeURIComponent(query)}`); }}><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Chorus" /></form>
      <section className="rail-card"><h2>In the mix</h2>{mix.length ? mix.map((post) => {
        const interactions = post.counts.likes + post.counts.comments + post.counts.reposts;
        const preview = post.content.trim() || "Shared a new photo or video";
        return <Link className="mix-post" to={`/profile/${post.author.username}`} key={post.id}><small>@{post.author.username} · {timeAgo(post.createdAt)}</small><strong>{preview.length > 72 ? `${preview.slice(0, 72)}…` : preview}</strong><span>{interactions} {interactions === 1 ? "interaction" : "interactions"}</span></Link>;
      }) : <p className="rail-empty">Posts with community activity will show up here.</p>}</section>
      <section className="rail-card"><h2>Fresh voices</h2>{people.map((person) => <div className="person-row" key={person.id}><Link to={`/profile/${person.username}`}><Avatar user={person} size="sm" /></Link><Link className="person-info" to={`/profile/${person.username}`}><strong>{person.displayName}</strong><small>@{person.username}</small></Link><button className={person.followed ? "following-button" : "follow-button"} onClick={() => toggleFollow(person)}>{person.followed ? "Following" : "Follow"}</button></div>)}</section>
      <small className="footer-copy">Terms · Privacy · Community rules · Accessibility · © 2026 Chorus</small>
    </aside>
  );
}

function PageHeader({ title, children }) {
  return <header className="page-header"><h1>{title}</h1>{children}</header>;
}

function Composer({ onCreated, autoFocus = false }) {
  const { user, notify } = useApp();
  const [content, setContent] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef();
  async function submit(event) {
    event.preventDefault();
    if (!content.trim() && files.length === 0) return;
    const form = new FormData();
    form.set("content", content);
    files.forEach((item) => form.append("media", item.file));
    setBusy(true);
    try {
      const data = await api("/api/posts", { method: "POST", body: form });
      onCreated(data.post);
      setContent("");
      files.forEach((item) => URL.revokeObjectURL(item.preview));
      setFiles([]);
      notify("Your post is live");
    } catch (error) { notify(error.message, "error"); }
    finally { setBusy(false); }
  }
  function choose(event) {
    const selected = [...event.target.files];
    const valid = selected.filter((file) => (file.type.startsWith("image/") || file.type.startsWith("video/")) && file.size <= 25 * 1024 * 1024).slice(0, 4 - files.length);
    setFiles((current) => [...current, ...valid.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    event.target.value = "";
  }
  return (
    <form className="composer" onSubmit={submit}>
      <Avatar user={user} />
      <div className="composer-body">
        <textarea autoFocus={autoFocus} value={content} maxLength="280" onChange={(event) => setContent(event.target.value)} placeholder="What’s happening?" />
        {files.length > 0 && <div className={`preview-grid count-${files.length}`}>{files.map((item, index) => <div className="preview-item" key={item.preview}>{item.file.type.startsWith("image/") ? <img src={item.preview} alt="Upload preview" /> : <video src={item.preview} controls />}<button type="button" onClick={() => { URL.revokeObjectURL(item.preview); setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index)); }}><X /></button></div>)}</div>}
        <div className="composer-actions"><div><input ref={inputRef} type="file" accept="image/*,video/*" multiple hidden onChange={choose} /><button type="button" onClick={() => inputRef.current.click()} aria-label="Add photo or video"><ImagePlus /></button><button type="button" onClick={() => notify("Camera recording is planned for the next version")} aria-label="Record video"><Camera /></button></div><span>{content.length ? 280 - content.length : ""}</span><button className="primary-button" disabled={busy || (!content.trim() && files.length === 0)}>{busy ? "Posting…" : "Post"}</button></div>
      </div>
    </form>
  );
}

function PostCard({ post, onUpdate, onDelete }) {
  const { user, notify } = useApp();
  const [replying, setReplying] = useState(false);
  const [comment, setComment] = useState("");
  async function toggle(type) {
    try {
      const data = await api(`/api/posts/${post.id}/${type}`, { method: "POST" });
      const countKey = type === "like" ? "likes" : type === "repost" ? "reposts" : null;
      const activeKey = type === "like" ? "liked" : type === "repost" ? "reposted" : "bookmarked";
      onUpdate({ ...post, [activeKey]: data.active, ...(countKey ? { counts: { ...post.counts, [countKey]: data.count } } : {}) });
    } catch (error) { notify(error.message, "error"); }
  }
  async function addComment(event) {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      const data = await api(`/api/posts/${post.id}/comments`, { method: "POST", body: JSON.stringify({ content: comment }) });
      onUpdate({ ...post, comments: [data.comment, ...(post.comments || [])], counts: { ...post.counts, comments: post.counts.comments + 1 } });
      setComment("");
      setReplying(false);
    } catch (error) { notify(error.message, "error"); }
  }
  async function removePost() {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    try { await api(`/api/posts/${post.id}`, { method: "DELETE" }); onDelete(post.id); notify("Post deleted"); }
    catch (error) { notify(error.message, "error"); }
  }
  async function share() {
    const text = `${post.author.displayName} on Chorus: ${post.content}`;
    if (navigator.share) await navigator.share({ title: "Chorus", text }).catch(() => {});
    else { await navigator.clipboard.writeText(text); notify("Post copied to your clipboard"); }
  }
  return (
    <article className="post-card">
      <Link to={`/profile/${post.author.username}`}><Avatar user={post.author} /></Link>
      <div className="post-body">
        <div className="post-meta"><Link to={`/profile/${post.author.username}`}><strong>{post.author.displayName}</strong> <span>@{post.author.username} · {timeAgo(post.createdAt)}</span></Link>{post.author.id === user.id ? <button onClick={removePost} title="Delete post"><Trash2 /></button> : <button aria-label="More options"><MoreHorizontal /></button>}</div>
        {post.content && <p className="post-content">{post.content}</p>}
        {post.media?.length > 0 && <div className={`post-media count-${post.media.length}`}>{post.media.map((item) => item.type === "image" ? <img key={item.id} src={item.url} alt={item.fileName} /> : <video key={item.id} src={item.url} controls playsInline />)}</div>}
        <div className="post-actions">
          <button onClick={() => setReplying((value) => !value)}><span><MessageCircle /></span>{post.counts.comments}</button>
          <button className={post.reposted ? "reposted" : ""} onClick={() => toggle("repost")}><span><Repeat2 /></span>{post.counts.reposts}</button>
          <button className={post.liked ? "liked" : ""} onClick={() => toggle("like")}><span><Heart className={post.liked ? "filled" : ""} /></span>{post.counts.likes}</button>
          <button className={post.bookmarked ? "bookmarked" : ""} onClick={() => toggle("bookmark")}><span><Bookmark className={post.bookmarked ? "filled" : ""} /></span></button>
          <button onClick={share}><span><Share2 /></span></button>
        </div>
        {replying && <form className="comment-form" onSubmit={addComment}><input autoFocus value={comment} onChange={(event) => setComment(event.target.value)} maxLength="280" placeholder={`Reply to @${post.author.username}`} /><button><Send /></button></form>}
        {post.comments?.length > 0 && <div className="comments">{post.comments.map((item) => <div key={item.id}><Avatar user={item.author} size="xs" /><p><strong>{item.author.displayName}</strong> <span>@{item.author.username}</span><br />{item.content}</p></div>)}</div>}
      </div>
    </article>
  );
}

function PostList({ posts, setPosts, empty = "No posts yet." }) {
  if (!posts.length) return <EmptyState icon={MessageCircle} title={empty} text="When something appears, you’ll find it here." />;
  return posts.map((post) => <PostCard key={post.id} post={post} onUpdate={(next) => setPosts((current) => current.map((item) => item.id === next.id ? next : item))} onDelete={(id) => setPosts((current) => current.filter((item) => item.id !== id))} />);
}

function FeedPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState("for-you");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); api(`/api/feed?tab=${tab}`).then((data) => setPosts(data.posts)).finally(() => setLoading(false)); }, [tab]);
  return (
    <><div className="feed-tabs"><button className={tab === "for-you" ? "active" : ""} onClick={() => setTab("for-you")}>For you</button><button className={tab === "following" ? "active" : ""} onClick={() => setTab("following")}>Following</button></div><Composer autoFocus={searchParams.get("compose") === "1"} onCreated={(post) => setPosts((current) => [post, ...current])} />{loading ? <Loading /> : <PostList posts={posts} setPosts={setPosts} empty={tab === "following" ? "Your following feed is quiet." : "The feed is quiet."} />}</>
  );
}

function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  async function search(event) {
    event?.preventDefault();
    setSearchParams(query ? { q: query } : {});
    setLoading(true);
    try { const [userData, postData] = await Promise.all([api(`/api/users/search?q=${encodeURIComponent(query)}`), api(`/api/feed?q=${encodeURIComponent(query)}`)]); setUsers(userData.users); setPosts(postData.posts); }
    finally { setLoading(false); }
  }
  useEffect(() => { search(); }, []);
  return <><PageHeader title="Explore" /><form className="explore-search" onSubmit={search}><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people and posts" /><button className="primary-button">Search</button></form>{users.length > 0 && <section className="people-results"><h2>People</h2>{users.slice(0, 5).map((person) => <Link key={person.id} to={`/profile/${person.username}`}><Avatar user={person} /><span><strong>{person.displayName}</strong><small>@{person.username}</small><p>{person.bio}</p></span></Link>)}</section>}{loading ? <Loading /> : <PostList posts={posts} setPosts={setPosts} empty="Nothing matched that search." />}</>;
}

function BookmarksPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api("/api/bookmarks").then((data) => setPosts(data.posts)).finally(() => setLoading(false)); }, []);
  return <><PageHeader title="Bookmarks" />{loading ? <Loading /> : <PostList posts={posts} setPosts={setPosts} empty="No bookmarks yet." />}</>;
}

function ProfilePage() {
  const { username } = useParams();
  const { user: me, setUser, notify } = useApp();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({ displayName: "", bio: "" });
  const avatarInputRef = useRef();
  useEffect(() => { api(`/api/users/${username === "me" ? me.username : username}`).then((data) => { setProfile(data.user); setPosts(data.posts); setForm({ displayName: data.user.displayName, bio: data.user.bio }); }); }, [username, me.username]);
  if (!profile) return <Loading />;
  async function follow() { const data = await api(`/api/users/${profile.id}/follow`, { method: "POST" }); setProfile({ ...profile, followed: data.active, _count: { ...profile._count, followers: data.count } }); }
  async function save(event) { event.preventDefault(); try { const data = await api("/api/profile", { method: "PUT", body: JSON.stringify(form) }); setProfile({ ...profile, ...data.user }); setUser((current) => ({ ...current, ...data.user })); setEditing(false); notify("Profile updated"); } catch (error) { notify(error.message, "error"); } }
  async function changeAvatar(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) return notify("Choose a JPEG, PNG, WebP, or GIF image.", "error");
    if (file.size > 5 * 1024 * 1024) return notify("Profile pictures must be 5 MB or smaller.", "error");
    const body = new FormData();
    body.set("avatar", file);
    setUploadingAvatar(true);
    try {
      const data = await api("/api/profile/avatar", { method: "PUT", body });
      setProfile((current) => ({ ...current, avatarUrl: data.user.avatarUrl }));
      setUser((current) => ({ ...current, avatarUrl: data.user.avatarUrl }));
      notify("Profile picture updated");
    } catch (error) { notify(error.message, "error"); }
    finally { setUploadingAvatar(false); }
  }
  return <>
    <section className="profile-hero">
      <div className="profile-cover" />
      <div className="profile-main">
        <div className="profile-avatar-wrap">
          <Avatar user={profile} size="xl" />
          {profile.isMe && <>
            <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={changeAvatar} />
            <button className="avatar-edit-button" onClick={() => avatarInputRef.current?.click()} disabled={uploadingAvatar} aria-label="Change profile picture" title="Change profile picture"><Camera /></button>
          </>}
        </div>
        {profile.isMe ? <button className="secondary-button" onClick={() => setEditing(true)}><Pencil /> Edit profile</button> : <div className="profile-actions"><Link className="icon-button" to={`/messages?with=${encodeURIComponent(profile.id)}`}><Mail /></Link><button className={profile.followed ? "secondary-button" : "primary-button"} onClick={follow}>{profile.followed ? "Following" : "Follow"}</button></div>}
        <h1>{profile.displayName}</h1><span>@{profile.username}</span><p>{profile.bio || "No bio yet."}</p>
        <div className="profile-counts"><b>{profile._count?.following || 0} <span>Following</span></b><b>{profile._count?.followers || 0} <span>Followers</span></b><b>{profile._count?.posts || 0} <span>Posts</span></b></div>
      </div>
    </section>
    {editing && <div className="modal-backdrop" onMouseDown={() => setEditing(false)}><form className="modal" onMouseDown={(event) => event.stopPropagation()} onSubmit={save}><div className="modal-header"><h2>Edit profile</h2><button type="button" onClick={() => setEditing(false)}><X /></button></div><label>Display name<input value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} /></label><label>Bio<textarea maxLength="160" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label><button className="primary-button">Save changes</button></form></div>}
    <PostList posts={posts} setPosts={setPosts} empty="No posts from this account yet." />
  </>;
}

function NotificationsPage() {
  const { setUnread } = useApp();
  const [items, setItems] = useState([]);
  useEffect(() => { api("/api/notifications").then((data) => { setItems(data.notifications); return api("/api/notifications/read", { method: "POST" }); }).then(() => setUnread(0)).catch(() => {}); }, [setUnread]);
  const copy = { like: "liked your post", comment: "commented on your post", repost: "reposted your post", follow: "followed you" };
  return <><PageHeader title="Notifications" />{items.length ? <div className="notification-list">{items.map((item) => <Link key={item.id} to={item.postId ? "/" : `/profile/${item.actor.username}`} className={item.read ? "" : "unread"}><Avatar user={item.actor} /><span><strong>{item.actor.displayName}</strong> {copy[item.type] || "interacted with you"}.<small>{timeAgo(item.createdAt)}{item.post?.content ? ` · ${item.post.content.slice(0, 70)}` : ""}</small></span></Link>)}</div> : <EmptyState icon={Bell} title="Nothing new yet" text="Likes, follows, comments, and reposts will appear here." />}</>;
}

function MessagesPage() {
  const { notify } = useApp();
  const [conversations, setConversations] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPeople, setShowPeople] = useState(false);
  useEffect(() => {
    Promise.all([api("/api/conversations"), api("/api/users/search")])
      .then(([data, users]) => {
        setConversations(data.conversations);
        setPeople(users.users);
        if (!data.conversations.length) setShowPeople(true);
      })
      .catch((error) => notify(error.message, "error"))
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <><PageHeader title="Messages" /><Loading /></>;
  return <>
    <PageHeader title="Messages">
      <button className="icon-button" onClick={() => setShowPeople((value) => !value)} aria-label="Start a new message" title="Start a new message"><Plus /></button>
    </PageHeader>
    {showPeople && <section className="message-starters">
      <h2>Start a conversation</h2>
      {people.length ? people.map((person) => <Link key={person.id} to={`/messages?with=${encodeURIComponent(person.id)}`}><Avatar user={person} /><span><strong>{person.displayName}</strong><small>@{person.username}</small></span></Link>) : <p>No other accounts are available yet.</p>}
    </section>}
    {!showPeople && <div className="conversation-list">
      {conversations.map((item) => <Link key={item.user.id} to={`/messages?with=${encodeURIComponent(item.user.id)}`}><Avatar user={item.user} /><span><strong>{item.user.displayName}</strong><small>@{item.user.username} · {timeAgo(item.lastMessage.createdAt)}</small><p>{item.lastMessage.content}</p></span></Link>)}
      {!conversations.length && <EmptyState icon={Mail} title="No messages yet" text="Use the plus button to start a conversation." />}
    </div>}
  </>;
}

function MessagesRoute() {
  const [searchParams] = useSearchParams();
  const selectedUserId = searchParams.get("with");
  return selectedUserId ? <ChatPage selectedUserId={selectedUserId} /> : <MessagesPage />;
}

function ChatPage({ selectedUserId }) {
  const { user: me, notify } = useApp();
  const { userId: legacyUserId } = useParams();
  const userId = selectedUserId || legacyUserId;
  const [other, setOther] = useState(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef();
  useEffect(() => {
    setLoading(true);
    setError("");
    api(`/api/messages/${userId}`)
      .then((data) => { setOther(data.user); setMessages(data.messages); })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [userId]);
  useEffect(() => {
    const target = endRef.current;
    if (target && typeof target.scrollIntoView === "function") target.scrollIntoView({ block: "end" });
  }, [messages.length, other?.id]);
  async function send(event) {
    event.preventDefault();
    if (!content.trim() || sending) return;
    setSending(true);
    try {
      const data = await api(`/api/messages/${userId}`, { method: "POST", body: JSON.stringify({ content }) });
      setMessages((current) => [...current, data.message]);
      setContent("");
    } catch (reason) { notify(reason.message, "error"); }
    finally { setSending(false); }
  }
  if (loading) return <><PageHeader title="Messages" /><Loading /></>;
  if (error || !other) return <><PageHeader title="Messages"><Link to="/messages" className="icon-button" aria-label="Back to messages"><ArrowLeft /></Link></PageHeader><EmptyState icon={Mail} title="Conversation unavailable" text={error || "That account could not be found."} /></>;
  return <div className="chat-page">
    <PageHeader title={other.displayName}>
      <div className="chat-header-actions"><Link to="/messages" className="icon-button" aria-label="Back to messages"><ArrowLeft /></Link><Link to={`/profile/${other.username}`}><Avatar user={other} size="sm" /></Link></div>
    </PageHeader>
    <div className="message-thread">{messages.length ? messages.map((message) => <div key={message.id} className={message.senderId === me?.id ? "message mine" : "message theirs"}>{String(message.content || "")}<small>{timeAgo(message.createdAt)}</small></div>) : <p className="conversation-beginning">This is the beginning of your conversation with {other.displayName}.</p>}<div ref={endRef} /></div>
    <form className="message-composer" onSubmit={send}><input value={content} onChange={(event) => setContent(event.target.value)} maxLength="1000" placeholder={`Message ${other.displayName}`} autoFocus /><button disabled={!content.trim() || sending} aria-label="Send message"><Send /></button></form>
  </div>;
}

function EmptyState({ icon: Icon, title, text }) { return <div className="empty-state"><Icon /><h2>{title}</h2><p>{text}</p></div>; }
function Loading() { return <div className="loading"><span /><span /><span /></div>; }

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(null);
  function notify(message, type = "success") { setToast({ message, type }); window.clearTimeout(notify.timer); notify.timer = window.setTimeout(() => setToast(null), 3000); }
  function logout() { setToken(null); setUser(null); }
  useEffect(() => {
    if (!getToken()) { setLoading(false); return; }
    api("/api/auth/me").then((data) => setUser(data.user)).catch(logout).finally(() => setLoading(false));
  }, []);
  useEffect(() => { if (user) api("/api/notifications").then((data) => setUnread(data.unread)).catch(() => {}); }, [user]);
  if (loading) return <div className="splash"><ChorusLogo /><Loading /></div>;
  if (!user) return <AuthPage onAuth={setUser} />;
  return <AppContext.Provider value={{ user, setUser, logout, unread, setUnread, notify }}><Routes><Route element={<AppShell />}><Route path="/" element={<FeedPage />} /><Route path="/explore" element={<ExplorePage />} /><Route path="/notifications" element={<NotificationsPage />} /><Route path="/messages" element={<MessagesRoute />} /><Route path="/messages/:userId" element={<ChatPage />} /><Route path="/bookmarks" element={<BookmarksPage />} /><Route path="/profile/:username" element={<ProfilePage />} /><Route path="*" element={<Navigate to="/" replace />} /></Route></Routes>{toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}</AppContext.Provider>;
}
