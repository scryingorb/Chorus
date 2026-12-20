import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowUp, Bookmark, ChevronRight, Copy, Heart, Mail, MessageCircle, MoreHorizontal,
  Repeat2, Share, Trash2, UserRound,
} from "lucide-react";
import { api, mediaUrl } from "./api";
import { Avatar, Dialog, Header, IconButton, Pending, Portrait } from "./Controls";
import { chatUrl, inside, profileUrl, threadUrl, timeAgo, useBack, useMutation, usePosition, useResource, useSession } from "./session";

function imageDescription(item) {
  if (item.url === "/uploads/demo-coast.png") return "Poppies and purple wildflowers on a cliff above the Pacific at sunset";
  if (item.url === "/uploads/demo-records.png") return "Sunlit record bins, shelves of vinyl and a turntable in a warm wood listening room";
  return item.fileName;
}

function Media({ media }) {
  const [zoom, setZoom] = useState(null);
  if (!media.length) return null;
  return <>
    <div className={"media num" + media.length}>{media.map(item =>
      item.type === "video"
        ? <video key={item.id} controls playsInline preload="metadata" aria-label={item.fileName} src={mediaUrl(item.url)}/>
        : <button key={item.id} aria-label="Enlarge photo" className="openPhoto" onClick={() => setZoom(item)}>
            <img src={mediaUrl(item.url)} alt={imageDescription(item)}/>
          </button>
    )}</div>
    {zoom && <Dialog title="Photo" className="viewer" onClose={() => setZoom(null)}>
      <img className="largePhoto" alt={imageDescription(zoom)} src={mediaUrl(zoom.url)}/>
    </Dialog>}
  </>;
}

function Action({ icon: Icon, label, count, kind, active, ...events }) {
  return <button type="button" className={"act " + kind + (active ? " on" : "")}
    aria-label={label} title={label} aria-pressed={active} {...events}>
    <Icon size={20}/>{count !== undefined && <span>{count}</span>}
  </button>;
}

export function Post({ post, detailed = false, replyInput }) {
  const { user, refresh, notify, replyDrafts } = useSession();
  const back = useBack();
  const [menu, setMenu] = useState(null);
  const [busy, run] = useMutation();
  const author = post.author;
  const participants = [...new Map(post.comments.map(c => [c.author.id, c.author])).values()].slice(0, 3);
  const destination = threadUrl(post);
  const close = () => setMenu(null);
  const sharedText = author.displayName + " (@" + author.username + ")\n" +
    (post.content || post.media.map(m => m.fileName).join(", "));

  function change(type) {
    close();
    run(async () => {
      const result = await api("/api/posts/" + post.id + "/" + type, { method: "POST" });
      refresh();
      if (type === "bookmark") notify(result.active ? "Saved to bookmarks" : "Removed from bookmarks");
      if (type === "repost") notify(result.active ? "Reposted to your profile" : "Repost removed");
    });
  }
  function remove() {
    run(async () => {
      await api("/api/posts/" + post.id, { method: "DELETE" });
      replyDrafts.delete(post.id);
      close();
      if (detailed) back();
      refresh();
      notify("Post deleted");
    });
  }
  async function copy() {
    try { await navigator.clipboard.writeText(sharedText); close(); notify("Post text copied"); }
    catch { setMenu("copy"); }
  }

  return <article className={"story" + (detailed ? " lead" : "")} data-post={post.id}>
    <div className="row byline">
      <Portrait person={author} size={43}/>
      <Link className="meta" to={profileUrl(author)} state={inside}>
        <b>{author.displayName}</b><span className="handle">@{author.username}</span>
      </Link>
      <span className="time">·&nbsp; {timeAgo(post.createdAt)}</span><span className="spacer"/>
      <IconButton label="Post options" icon={MoreHorizontal} className="more" onClick={() => setMenu("options")}/>
    </div>
    {post.reposted && <span className="repostHint"><Repeat2 size={14}/> You reposted</span>}
    {post.content && (detailed ? <p className="copy">{post.content}</p> :
      <Link className="copy" to={destination} state={inside}>{post.content}</Link>)}
    <Media media={post.media}/>
    <div className="actions">
      {detailed
        ? <Action icon={MessageCircle} kind="writeReply" label="Write a reply" count={post.counts.comments}
            onClick={() => replyInput.current?.focus()}/>
        : <Link className="act thread" aria-label="Open conversation" title="Open conversation" to={destination} state={inside}>
            <MessageCircle size={20}/><span>{post.counts.comments}</span>
          </Link>}
      <Action icon={Repeat2} kind="repost" label={post.reposted ? "Undo repost" : "Repost"} count={post.counts.reposts}
        active={post.reposted} disabled={busy} onClick={() => change("repost")}/>
      <Action icon={Heart} kind="like" label={post.liked ? "Unlike" : "Like"} count={post.counts.likes}
        active={post.liked} disabled={busy} onClick={() => change("like")}/>
      <span className="spacer"/>
      <Action icon={Bookmark} kind="save" label={post.bookmarked ? "Remove bookmark" : "Bookmark"}
        active={post.bookmarked} disabled={busy} onClick={() => change("bookmark")}/>
      <Action icon={Share} kind="share" label="Copy post" onClick={copy}/>
    </div>
    {!detailed && participants.length > 0 &&
      <Link to={destination} state={inside} className="threadLink">
        <span className="faces">{participants.map(person => <Avatar key={person.id} person={person} size={24}/>)}</span>
        <b>{post.counts.comments} {post.counts.comments === 1 ? "reply" : "replies"}</b>
        <span className="peek">{post.comments[0].content}</span><ChevronRight size={15}/>
      </Link>}
    {menu === "options" && <Dialog title="Post options" onClose={close}>
      <div className="menu">
        <button onClick={copy}><Copy size={20}/>Copy post</button>
        <button onClick={() => change("bookmark")}><Bookmark size={20}/>{post.bookmarked ? "Remove bookmark" : "Bookmark"}</button>
        {user.id === author.id ? <button className="danger" onClick={() => setMenu("delete")}><Trash2 size={20}/>Delete post</button>
          : <>
            <Link to={profileUrl(author)} state={inside} onClick={close}><UserRound size={20}/>View profile</Link>
            <Link to={chatUrl(author)} state={inside} onClick={close}><Mail size={20}/>Send message</Link>
          </>}
      </div>
    </Dialog>}
    {menu === "copy" && <Dialog title="Copy post" onClose={close}>
      <textarea id="clip" data-focus readOnly value={sharedText} rows={6} onFocus={e => e.target.select()}/>
    </Dialog>}
    {menu === "delete" && <Dialog title="Delete this post?" onClose={close} busy={busy}>
      <p className="explain">This permanently removes the post and its replies.</p>
      <div className="confirm row">
        <button className="secondary" disabled={busy} onClick={close}>Cancel</button>
        <button className="primary" disabled={busy} onClick={remove}>Delete</button>
      </div>
    </Dialog>}
  </article>;
}

export function Conversation() {
  const { id } = useParams();
  const location = useLocation();
  const target = new URLSearchParams(location.search).get("reply");
  const { replyDrafts, user, refresh, notify } = useSession();
  const resource = useResource("/api/posts/" + encodeURIComponent(id));
  const post = resource.data?.post;
  const input = useRef(null);
  const highlight = useRef(null);
  const [draft, setDraft] = useState(() => replyDrafts.get(id) || "");
  const [sent, setSent] = useState(null);
  const [busy, run] = useMutation();
  usePosition(!!post, () => {
    const node = highlight.current;
    if (node && node.getBoundingClientRect().bottom > innerHeight - 90) node.scrollIntoView({ block: "center" });
  });
  useLayoutEffect(() => {
    if (sent && post?.comments.some(c => c.id === sent)) {
      window.scrollTo(0, document.documentElement.scrollHeight);
      setSent(null);
    }
  }, [post, sent]);

  function reply(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    run(async () => {
      const { comment } = await api("/api/posts/" + post.id + "/comments", {
        method: "POST", body: JSON.stringify({ content: draft.trim() }),
      });
      if (replyDrafts.get(id) === draft) replyDrafts.delete(id);
      setDraft("");
      setSent(comment.id);
      refresh();
      notify("Reply added");
    });
  }

  return <>
    <Header title="Conversation" back="/"/>
    {!post ? <Pending resource={resource}/> : <>
      <Post post={post} detailed replyInput={input}/>
      <div className="replyHeader"><h2>Replies <span>{post.counts.comments}</span></h2></div>
      <div className="replies">
        {!post.comments.length && <p className="muted noReplies">Be the first to reply.</p>}
        {post.comments.map(comment =>
          <div className="reply row" key={comment.id} aria-current={target === comment.id ? "true" : undefined}
            ref={target === comment.id ? highlight : null}>
            <Portrait person={comment.author} size={36}/>
            <div className="grow">
              <Link className="rName" to={profileUrl(comment.author)} state={inside}>
                <b>{comment.author.displayName}</b><span className="time"> · {timeAgo(comment.createdAt)}</span>
              </Link>
              <p>{comment.content}</p>
            </div>
          </div>)}
      </div>
      <form className="dock row" id="respond" onSubmit={reply}>
        <Avatar person={user} size={34}/>
        <input ref={input} aria-label="Your reply" maxLength={280} value={draft} disabled={busy}
          placeholder={user.id === post.author.id ? "Add a reply…" : "Reply to @" + post.author.username}
          onChange={event => {
            const text = event.target.value;
            setDraft(text);
            if (text) replyDrafts.set(id, text);
            else replyDrafts.delete(id);
          }}/>
        <button className="send" aria-label="Send reply" disabled={busy || !draft.trim()}><ArrowUp size={21}/></button>
      </form>
    </>}
  </>;
}
