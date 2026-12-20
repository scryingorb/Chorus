import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { ArrowUp, Bell, Check, CheckCheck, ChevronRight, Heart, Mail, MessageCircle, Repeat2, SquarePen, UserRound } from "lucide-react";
import { api } from "./api";
import { Avatar, Dialog, Header, IconButton, Identity, Pending, Placeholder, Portrait, Tabs } from "./Controls";
import { inside, chatUrl, timeAgo, profileUrl, useSession, useResource, usePosition, useMutation } from "./session";

const notices = {
  like: ["liked your post", Heart], comment: ["replied to your post", MessageCircle],
  follow: ["followed you", UserRound], repost: ["reposted your post", Repeat2],
};

export function Activity() {
  const { setUnread, notify } = useSession();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const tab = params.get("tab") === "replies" ? "replies" : "all";
  const resource = useResource("/api/notifications");
  const data = resource.data;
  usePosition(!!data);
  useEffect(() => {
    if (!data?.unread) { if (data) setUnread(false); return; }
    api("/api/notifications/read", { method: "POST" })
      .then(() => setUnread(false)).catch(error => notify(error.message));
  }, [data, setUnread, notify]);
  const items = data?.notifications.filter(item => tab === "all" || item.type === "comment");

  return <>
    <Header title="Notifications"/>
    <Tabs labels={{ all: "All", replies: "Replies" }} selected={tab}
      onChange={value => setParams(value === "all" ? {} : { tab: value }, { replace: true, state })}/>
    {!data ? <Pending resource={resource}/> : !items.length ?
      <Placeholder title="Nothing new yet" icon={Bell}>Activity on your posts will appear here.</Placeholder> :
      items.map(item => {
        const [action, Icon] = notices[item.type] || ["interacted with you", Bell];
        const quote = item.comment?.content || item.post?.content;
        const anchor = item.commentId ? "?reply=" + encodeURIComponent(item.commentId) : "";
        const to = item.postId ? "/posts/" + item.postId + anchor : profileUrl(item.actor);
        return <Link key={item.id} className={"note row" + (item.read ? "" : " unread")} to={to} state={inside}>
          <span className="noteAvatar"><Avatar person={item.actor} size={44}/>
            <i className={"badge " + item.type}><Icon size={13}/></i></span>
          <span className="grow"><b>{item.actor.displayName}</b> {action}
            <small className="time"> · {timeAgo(item.createdAt)}</small>
            {quote && <span className="quoted">{quote}</span>}
          </span>
          <ChevronRight size={17}/>
        </Link>;
      })}
  </>;
}

function labelDay(value) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  now.setDate(now.getDate() - 1);
  return date.toDateString() === now.toDateString() ? "Yesterday" : date.toLocaleDateString();
}
const clock = value => new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function Inbox() {
  const { user } = useSession();
  const [choosing, setChoosing] = useState(false);
  const inbox = useResource("/api/conversations", 10000);
  const people = useResource(choosing ? "/api/users/search" : null);
  usePosition(!!inbox.data);
  return <>
    <Header title="Messages"><IconButton icon={SquarePen} label="New message" onClick={() => setChoosing(true)}/></Header>
    {!inbox.data ? <Pending resource={inbox}/> : !inbox.data.conversations.length ?
      <Placeholder title="No messages yet" icon={Mail} action={() => setChoosing(true)} label="New message">
        Start a private conversation.
      </Placeholder> :
      inbox.data.conversations.map(({ user: person, lastMessage: last }) =>
        <Link to={chatUrl(person)} state={inside} className="inbox row" key={person.id}>
          <Avatar person={person} size={49}/>
          <span className="conversation grow">
            <span className="row"><b>{person.displayName}</b><span className="spacer"/>
              <small>{labelDay(last.createdAt) === "Today" ? clock(last.createdAt) : labelDay(last.createdAt)}</small>
            </span>
            <span>{last.senderId === user.id ? "You: " : ""}{last.content}</span>
          </span>
        </Link>)}
    {choosing && <Dialog title="New message" onClose={() => setChoosing(false)}>
      {!people.data ? <Pending resource={people}/> : <div className="menu">
        {!people.data.users.length && <p>No other accounts are available yet.</p>}
        {people.data.users.map(person => <Link className="row" key={person.id} to={chatUrl(person)} state={inside}>
          <Avatar person={person} size={38}/><Identity person={person}/>
        </Link>)}
      </div>}
    </Dialog>}
  </>;
}

export function Chat() {
  const { user, refresh } = useSession();
  const [params] = useSearchParams();
  const id = useParams().userId || params.get("with");
  const endpoint = "/api/messages/" + encodeURIComponent(id);
  const resource = useResource(endpoint, 5000);
  const other = resource.data?.user;
  const messages = resource.data?.messages || [];
  const lastId = messages.at(-1)?.id;
  const [content, setContent] = useState("");
  const [busy, run] = useMutation();
  const input = useRef(null);
  const stick = useRef(true);
  usePosition(!!other, () => window.scrollTo(0, document.documentElement.scrollHeight));
  useEffect(() => {
    const handle = () => { stick.current = document.documentElement.scrollHeight - scrollY - innerHeight < 100; };
    window.addEventListener("scroll", handle);
    return () => window.removeEventListener("scroll", handle);
  }, []);
  useLayoutEffect(() => {
    if (lastId && stick.current) window.scrollTo(0, document.documentElement.scrollHeight);
  }, [lastId]);

  function send(event) {
    event.preventDefault();
    if (!content.trim()) return;
    run(async () => {
      await api(endpoint, { method: "POST", body: JSON.stringify({ content: content.trim() }) });
      stick.current = true;
      setContent("");
      refresh();
      requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    });
  }

  return <>
    <Header title={!other ? "Messages" : null} back="/messages">
      {other && <Link to={profileUrl(other)} state={inside} className="row" aria-label={"View " + other.displayName}>
        <Avatar person={other} size={38}/><Identity person={other}/>
      </Link>}
    </Header>
    {!other ? <Pending resource={resource}/> : <>
      <div className="chat">
        <div className="chatBio">
          <Portrait person={other} size={68}/><h2>{other.displayName}</h2><span>@{other.username}</span>
        </div>
        {messages.map((message, index) => {
          const mine = message.senderId === user.id;
          const day = labelDay(message.createdAt);
          return <div key={message.id}>
            {(!index || day !== labelDay(messages[index - 1].createdAt)) && <div className="stamp">{day}</div>}
            <div className={"line" + (mine ? " mine" : "")}>
              {!mine && <Avatar person={other} size={30}/>}
              <div><p>{message.content}</p><small>{clock(message.createdAt)}
                {mine && (message.read ? <CheckCheck size={14} aria-label="Read"/> : <Check size={14} aria-label="Sent"/>)}
              </small></div>
            </div>
          </div>;
        })}
      </div>
      <form id="message" className="dock row" onSubmit={send}>
        <input aria-label="Message" ref={input} value={content} maxLength={1000} autoComplete="off" disabled={busy}
          onChange={e => setContent(e.target.value)} placeholder={"Message " + other.displayName.split(" ")[0]}/>
        <button className="send" disabled={busy || !content.trim()} aria-label="Send message"><ArrowUp size={21}/></button>
      </form>
    </>}
  </>;
}
