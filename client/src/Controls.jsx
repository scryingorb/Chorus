import { useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Moon, Search, Sun, X } from "lucide-react";
import { api, mediaUrl } from "./api";
import { inside, profileUrl, useBack, useMutation, useSession } from "./session";

export function IconButton({ icon: Icon, label, size = 20, className = "", ...props }) {
  return <button type="button" aria-label={label} title={label} className={"ib " + className} {...props}>
    <Icon size={size} aria-hidden="true" />
  </button>;
}

export function ThemeSwitch() {
  const { dark, setDark } = useSession();
  return <IconButton icon={dark ? Sun : Moon} label={dark ? "Use light mode" : "Use dark mode"}
    className="theme" onClick={() => setDark(!dark)} />;
}

export function Avatar({ person, size = 42 }) {
  const initials = person.displayName.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.34 }}>
    {person.avatarUrl ? <img alt="" src={mediaUrl(person.avatarUrl)}/> : initials}
  </span>;
}

export function Portrait({ person, size }) {
  return <Link className="avatarBtn" to={profileUrl(person)} state={inside} aria-label={"View " + person.displayName}>
    <Avatar person={person} size={size} />
  </Link>;
}

export function Identity({ person }) {
  return <span className="identity"><strong>{person.displayName}</strong><span>@{person.username}</span></span>;
}

export function Follow({ person }) {
  const { user, refresh, follows, setFollows } = useSession();
  const [busy, run] = useMutation();
  if (person.id === user.id) return null;
  const following = follows[person.id] ?? person.followed;
  function toggle() {
    run(async () => {
      const { active } = await api("/api/users/" + person.id + "/follow", { method: "POST" });
      setFollows(prev => ({ ...prev, [person.id]: active }));
      refresh();
    });
  }
  return <button type="button" disabled={busy} aria-pressed={following}
    aria-label={(following ? "Unfollow " : "Follow ") + person.displayName}
    className={following ? "secondary compact" : "compact inkBtn"} onClick={toggle}>
    {following ? <><Check size={15}/> Following</> : "Follow"}
  </button>;
}

export function PersonRow({ person }) {
  return <div className="row person">
    <Link to={profileUrl(person)} state={inside} className="row grow">
      <Avatar person={person} size={40}/><Identity person={person}/>
    </Link>
    <Follow person={person}/>
  </div>;
}

export function Header({ title, back, children }) {
  const goBack = useBack(back);
  return <header className="pageHead">
    {back && <IconButton icon={ArrowLeft} label="Back" onClick={goBack}/>}
    {title && <h1>{title}</h1>}{children}
  </header>;
}

export function Tabs({ labels, selected, onChange }) {
  return <div className="tabs">{Object.entries(labels).map(([key, label]) =>
    <button key={key} type="button" className={selected === key ? "chosen" : ""}
      aria-pressed={selected === key} onClick={() => onChange(key)}>{label}</button>)}</div>;
}

export function Placeholder({ title, children, icon: Icon = Search, action, label }) {
  return <div className="empty"><Icon size={32}/><h2>{title}</h2><p>{children}</p>
    {action && <button className="secondary" onClick={action}>{label}</button>}</div>;
}

export function Pending({ resource }) {
  return resource.error
    ? <Placeholder title={resource.error.status === 404 ? "Unavailable" : "Couldn’t load this view"}
        action={resource.retry} label="Try again">{resource.error.message}</Placeholder>
    : <div className="loading" role="status">Loading…</div>;
}

export function Dialog({ title, onClose, className = "", busy = false, children }) {
  const ref = useRef(null);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("[data-focus]")?.focus();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className={className} aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={event => {
      if (event.target !== ref.current || busy) return;
      const bounds = ref.current.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
    }}>
    <div className="dialogHead row">
      <h2 id={heading}>{title}</h2><span className="spacer"/>
      <IconButton icon={X} label="Close" onClick={onClose} disabled={busy}/>
    </div>
    {children}
  </dialog>;
}
