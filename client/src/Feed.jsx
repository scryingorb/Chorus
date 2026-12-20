import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Bell, Bookmark, Image, ImagePlus, LogOut, Mail, Search } from "lucide-react";
import { chatUrl, inside, threadUrl, timeAgo, usePosition, useResource, useSession } from "./session";
import { Avatar, Follow, Header, IconButton, Pending, PersonRow, Placeholder, Portrait, Tabs, ThemeSwitch } from "./Controls";
import { Wordmark, Cover, wave } from "./Visuals";
import { EditProfile } from "./Composer";
import { Post } from "./Post";

function Posts({ list, children }) {
  return list.length ? list.map(post => <Post key={post.id} post={post}/>) : children;
}

function useTab(defaultValue, other) {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const selected = params.get("tab") === other ? other : defaultValue;
  function select(value) {
    setParams(value === other ? { tab: value } : {}, { replace: true, state });
  }
  return [selected, select];
}

export function Timeline() {
  const { user, draft, compose, unread } = useSession();
  const [tab, select] = useTab("for-you", "following");
  const resource = useResource("/api/feed?tab=" + tab);
  const navigate = useNavigate();
  usePosition(!!resource.data);
  return <>
    <header className="homeHead">
      <div className="mobileTop">
        <Portrait person={user} size={34}/>
        <Link to="/" className="logo" aria-label="Chorus home"><Wordmark/></Link>
        <Link to="/notifications" state={inside} className="navItem" aria-label="Notifications">
          <span className="navIcon"><Bell size={24}/>{unread && <i className="dot"/>}</span>
        </Link>
      </div>
      <h1>Home</h1>
      <Tabs labels={{ "for-you": "For you", following: "Following" }} selected={tab} onChange={select}/>
    </header>
    <div className="quick row">
      <Portrait person={user} size={38}/>
      <button className="prompt" onClick={() => compose()}>{draft.text || (draft.files.length ? "Resume attachment draft" : "What’s happening?")}</button>
      <IconButton icon={ImagePlus} label="Add a photo or video" className="addPic" size={21} onClick={() => compose(true)}/>
    </div>
    {resource.data ? <Posts list={resource.data.posts}>
      <Placeholder title="Your feed is quiet" action={() => navigate("/explore")} label="Explore people">Follow someone to see their posts.</Placeholder>
    </Posts> : <Pending resource={resource}/>}
  </>;
}

function SearchField({ query = "", rail = false }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  function submit(event) {
    event.preventDefault();
    const value = event.currentTarget.elements.query.value.trim();
    navigate("/explore" + (value ? "?q=" + encodeURIComponent(value) : ""), { state: inside });
  }
  return <form className={rail ? "searchBox railSearch" : "searchBox"} role="search" onSubmit={submit}>
    <button className="ib" aria-label="Search"><Search size={19}/></button>
    <input type="search" name="query" aria-label="Search people and posts" autoComplete="off" defaultValue={query}
      placeholder={rail ? "Search Chorus" : "Search people and posts"} autoFocus={!rail && state?.search}/>
  </form>;
}

function InTheMix({ posts }) {
  const { user } = useSession();
  const score = p => p.counts.likes + p.counts.comments + p.counts.reposts;
  const popular = posts.filter(p => p.author.id !== user.id).sort((a, b) => score(b) - score(a)).slice(0, 3);
  if (!popular.length) return null;
  return <section className="mix">
    <div className="mixTop"><img src={wave} alt=""/><h2>In the mix</h2></div>
    {popular.map((post, index) =>
      <Link className="mixItem" to={threadUrl(post)} state={inside} key={post.id} aria-label={"Open post by " + post.author.displayName}>
        <small className="rank">0{index + 1}</small>
        <span><span className="muted">@{post.author.username} · {timeAgo(post.createdAt)}</span>
          <b>{post.content || "Shared a photo or video"}</b>
        </span>
        <ArrowUpRight size={17}/>
      </Link>)}
  </section>;
}

export function Discovery() {
  const [wide, setWide] = useState(() => matchMedia("(min-width: 916px)").matches);
  useEffect(() => {
    const screen = matchMedia("(min-width: 916px)");
    const resize = () => setWide(screen.matches);
    screen.addEventListener("change", resize);
    return () => screen.removeEventListener("change", resize);
  }, []);
  return wide ? <Sidebar/> : null;
}

function Sidebar() {
  const posts = useResource("/api/feed");
  const people = useResource("/api/users/search");
  const fresh = [...(people.data?.users || [])].sort((a, b) =>
    Number(a.followed) - Number(b.followed) || a.username.localeCompare(b.username)).slice(0, 3);
  return <aside className="side">
    <SearchField rail/>
    {posts.data && <InTheMix posts={posts.data.posts}/>}
    {fresh.length > 0 && <section className="fresh"><h2>Fresh voices</h2>
      {fresh.map(person => <PersonRow key={person.id} person={person}/>)}
    </section>}
  </aside>;
}

export function Explore() {
  const [params, setParams] = useSearchParams();
  const query = (params.get("q") || "").trim();
  const suffix = "?q=" + encodeURIComponent(query.replace(/^@/, ""));
  const people = useResource("/api/users/search" + suffix);
  const posts = useResource("/api/feed" + suffix);
  const ready = !!(people.data && posts.data);
  usePosition(ready);
  return <>
    <Header title="Explore"/>
    <div className="explore">
      <SearchField key={query} query={query}/>
      {!query && posts.data && <div className="mobileMix"><InTheMix posts={posts.data.posts}/></div>}
      {people.data?.users.length > 0 && <>
        <h2>{query ? "People" : "Fresh voices"}</h2>
        {people.data.users.map(person => <PersonRow person={person} key={person.id}/>)}
      </>}
      {posts.data?.posts.length > 0 && <h2>Posts</h2>}
    </div>
    {!ready ? <Pending resource={people.error ? people : posts}/> : <Posts list={posts.data.posts}>
      {!people.data.users.length && <Placeholder title="Nothing found" label="Clear search" action={() => setParams({})}>
        Try a different name or a shorter phrase.
      </Placeholder>}
    </Posts>}
  </>;
}

export function Bookmarks() {
  const navigate = useNavigate();
  const resource = useResource("/api/bookmarks");
  usePosition(!!resource.data);
  return <>
    <Header title="Bookmarks"/>
    {!resource.data ? <Pending resource={resource}/> : <Posts list={resource.data.posts}>
      <Placeholder title="No bookmarks yet" icon={Bookmark} label="Go home" action={() => navigate("/")}>
        Tap the bookmark on a post to keep it here.
      </Placeholder>
    </Posts>}
  </>;
}

export function Profile() {
  const { user, logout } = useSession();
  const { username } = useParams();
  const [tab, select] = useTab("all", "media");
  const [editing, setEditing] = useState(false);
  const resource = useResource("/api/users/" + encodeURIComponent(username === "me" ? user.username : username));
  usePosition(!!resource.data);
  if (!resource.data) return <><Header title="Profile" back="/"/><Pending resource={resource}/></>;
  const { user: person, posts } = resource.data;
  const own = person.id === user.id;
  const visible = tab === "media" ? posts.filter(p => p.media.length) : posts;
  return <>
    <Header title="Profile" back="/">
      {own && <><ThemeSwitch/><IconButton icon={LogOut} label="Sign out" onClick={logout}/></>}
    </Header>
    <div className="profileHeader">
      <Cover username={person.username}/>
      <div className="profileContent">
        <div className="row profileActions">
          <Avatar person={person} size={86}/><span className="spacer"/>
          {own ? <button className="secondary" onClick={() => setEditing(true)}>Edit profile</button>
            : <>
              <Link className="ib secondary" to={chatUrl(person)} state={inside}
                aria-label={"Message " + person.displayName}><Mail size={20}/></Link>
              <Follow person={person}/>
            </>}
        </div>
        <h2>{person.displayName}</h2><span className="muted">@{person.username}</span>
        <p>{person.bio}</p>
        <div className="stats"><span><b>{person._count.following}</b> Following</span>
          <span><b>{person._count.followers}</b> Followers</span></div>
      </div>
      <Tabs labels={{ all: "Posts", media: "Media" }} selected={tab} onChange={select}/>
    </div>
    <Posts list={visible}>
      {tab === "media" ? <Placeholder title="No photos or videos" icon={Image}>Media shared here will appear in this tab.</Placeholder>
        : <Placeholder title="No posts yet">New posts will appear here.</Placeholder>}
    </Posts>
    {editing && <EditProfile close={() => setEditing(false)}/>}
  </>;
}
