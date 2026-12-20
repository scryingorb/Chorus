import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ImagePlus, X } from "lucide-react";
import { api } from "./api";
import { Avatar, Dialog, IconButton } from "./Controls";
import { useSession } from "./session";

export function Composer() {
  const { user, draft, setDraft, showComposer, setComposer, filePicker, previews, notify, refresh } = useSession();
  const { text, files } = draft;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const close = () => { setError(""); setComposer(false); };

  function select(event) {
    const selected = Array.from(event.target.files);
    event.target.value = "";
    const additions = [];
    for (const file of selected) {
      if (files.length + additions.length >= 4 || !/^(image|video)\//.test(file.type) || file.size > 25 * 1024 ** 2) continue;
      const src = URL.createObjectURL(file);
      previews.add(src);
      additions.push({ file, src });
    }
    setError(additions.length < selected.length ? "Choose up to four photos or videos, each 25 MB or less." : "");
    setDraft(current => ({ ...current, files: [...current.files, ...additions] }));
  }

  function release(src) {
    URL.revokeObjectURL(src);
    previews.delete(src);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || (!text.trim() && !files.length)) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("content", text.trim());
    for (const { file } of files) body.append("media", file);
    try {
      await api("/api/posts", { method: "POST", body });
      for (const { src } of files) release(src);
      setDraft({ text: "", files: [] });
      close();
      refresh();
      navigate("/");
      notify("Posted to your feed");
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  return <>
    <input ref={filePicker} id="files" hidden type="file" accept="image/*,video/*" multiple onChange={select}/>
    {showComposer && <Dialog title="New post" onClose={close} className="composer" busy={busy}>
      <form onSubmit={submit}>
        <div className="composition row">
          <Avatar person={user}/>
          <div className="grow">
            <b>{user.displayName}</b>
            <textarea id="draft" data-focus rows={4} disabled={busy} maxLength={280} placeholder="What’s happening?"
              aria-label="Post text" value={text} onChange={event => setDraft({ ...draft, text: event.target.value })}
              onFocus={event => event.target.setSelectionRange(text.length, text.length)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") event.currentTarget.form.requestSubmit();
              }}/>
            <div id="previews">{files.map(({ src, file }, index) =>
              <div className="preview" key={src}>
                {file.type.startsWith("video/") ? <video muted playsInline controls src={src}/> : <img src={src} alt={file.name}/>}
                <IconButton icon={X} size={16} disabled={busy} label={"Remove attachment " + (index + 1)}
                  onClick={() => { release(src); setDraft({ ...draft, files: files.filter(item => item.src !== src) }); setError(""); }}/>
              </div>)}</div>
          </div>
        </div>
        <div className="composeBar row">
          <button type="button" className="mediaButton" disabled={busy || files.length === 4}
            onClick={() => filePicker.current.click()} aria-label="Add photos or videos">
            <ImagePlus size={20}/><span>Photo or video</span>
          </button>
          <span className="spacer"/><span id="count" className={text.length > 260 ? "low" : ""}>{280 - text.length}</span>
          <button id="submitPost" disabled={busy || (!text.trim() && !files.length)} className="primary">{busy ? "Posting…" : "Post"}</button>
        </div>
        {error && <p className="danger" role="alert">{error}</p>}
      </form>
    </Dialog>}
  </>;
}

export function EditProfile({ close }) {
  const { user, setUser, refresh, notify } = useSession();
  const input = useRef(null);
  const [avatar, setAvatar] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => { if (avatar) URL.revokeObjectURL(avatar.url); }, [avatar]);

  function choose(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type) || file.size > 5 * 1024 ** 2) {
      setError("Choose a JPEG, PNG, GIF or WebP up to 5 MB.");
      return;
    }
    setError("");
    setAvatar({ file, url: URL.createObjectURL(file) });
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const data = await api("/api/profile", { method: "PUT", body: JSON.stringify(body) });
      setUser(data.user);
      if (avatar) {
        const photo = new FormData();
        photo.set("avatar", avatar.file);
        const changed = await api("/api/profile/avatar", { method: "PUT", body: photo });
        setUser(changed.user);
      }
      notify("Profile updated");
      close();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); refresh(); }
  }

  return <Dialog title="Edit profile" onClose={close} busy={busy}>
    <form className="editForm" onSubmit={save}>
      <div className="row">
        <Avatar person={avatar ? { ...user, avatarUrl: avatar.url } : user} size={60}/>
        <input hidden type="file" ref={input} accept="image/jpeg,image/png,image/gif,image/webp" onChange={choose}/>
        <button className="secondary" type="button" disabled={busy} onClick={() => input.current.click()}>Change photo</button>
      </div>
      <label>Display name<input data-focus name="displayName" required minLength={2} maxLength={40} defaultValue={user.displayName}/></label>
      <label>Bio<textarea name="bio" rows="3" maxLength={160} defaultValue={user.bio}/></label>
      {error && <p className="danger" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>Save changes</button>
    </form>
  </Dialog>;
}
