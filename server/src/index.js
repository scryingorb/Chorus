import "dotenv/config";
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import multer from "multer";
import { PrismaClient } from "@prisma/client";
import { mkdirSync, existsSync, unlinkSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const prisma = new PrismaClient();
const app = express();
const port = Number(process.env.PORT || 3001);
const jwtSecret = process.env.JWT_SECRET || "unsafe-development-secret";
const here = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(here, "..", "uploads");
mkdirSync(uploadsDir, { recursive: true });

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(uploadsDir, { maxAge: "7d" }));

const mediaStorage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_request, file, callback) => callback(null, `${Date.now()}-${crypto.randomUUID()}${extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "")}`),
});

const upload = multer({
  storage: mediaStorage,
  limits: { fileSize: 25 * 1024 * 1024, files: 4 },
  fileFilter: (_request, file, callback) => {
    const allowed = file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/");
    callback(allowed ? null : new Error("Only image and video uploads are supported."), allowed);
  },
});

const avatarUpload = multer({
  storage: mediaStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype);
    callback(allowed ? null : new Error("Profile pictures must be JPEG, PNG, WebP, or GIF files."), allowed);
  },
});

const seededAvatars = new Set([
  "avatar-lena.jpg",
  "avatar-marcus.jpg",
  "avatar-amara.jpg",
  "avatar-noah.jpg",
]);

function publicUser(user) {
  if (!user) return null;
  const { passwordHash: _passwordHash, email, ...safe } = user;
  return { ...safe, email };
}

function createToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, jwtSecret, { expiresIn: "7d" });
}

async function requireAuth(request, response, next) {
  const value = request.headers.authorization || "";
  const token = value.startsWith("Bearer ") ? value.slice(7) : "";
  try {
    const payload = jwt.verify(token, jwtSecret);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return response.status(401).json({ error: "Your session is no longer valid." });
    request.user = user;
    next();
  } catch {
    response.status(401).json({ error: "Sign in to continue." });
  }
}

function postInclude(userId, fullThread = false) {
  return {
    author: { select: { id: true, username: true, displayName: true, bio: true, avatarUrl: true } },
    media: true,
    comments: {
      ...(fullThread ? {} : { take: 3 }),
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    },
    likes: { where: { userId }, select: { userId: true } },
    bookmarks: { where: { userId }, select: { userId: true } },
    reposts: { where: { userId }, select: { userId: true } },
    _count: { select: { likes: true, comments: true, reposts: true } },
  };
}

function formatPost(post) {
  return {
    id: post.id,
    content: post.content,
    createdAt: post.createdAt,
    author: post.author,
    media: post.media,
    comments: post.comments,
    counts: post._count,
    liked: post.likes.length > 0,
    bookmarked: post.bookmarks.length > 0,
    reposted: post.reposts.length > 0,
  };
}

async function createNotification({ userId, actorId, type, postId = null, commentId = null }, db = prisma) {
  if (!userId || userId === actorId) return;
  await db.notification.create({ data: { userId, actorId, type, postId, commentId } });
}

app.get("/api/health", (_request, response) => response.json({ status: "ok", app: "Chorus" }));

app.post("/api/auth/register", async (request, response) => {
  const email = String(request.body.email || "").trim().toLowerCase();
  const username = String(request.body.username || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
  const displayName = String(request.body.displayName || "").trim();
  const password = String(request.body.password || "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return response.status(400).json({ error: "Enter a valid email address." });
  if (username.length < 3 || username.length > 20) return response.status(400).json({ error: "Username must be 3–20 letters, numbers, or underscores." });
  if (displayName.length < 2 || displayName.length > 40) return response.status(400).json({ error: "Display name must be 2–40 characters." });
  if (password.length < 8) return response.status(400).json({ error: "Password must be at least 8 characters." });
  const duplicate = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] } });
  if (duplicate) return response.status(409).json({ error: duplicate.email === email ? "That email is already registered." : "That username is taken." });
  const user = await prisma.user.create({ data: { email, username, displayName, passwordHash: await bcrypt.hash(password, 12) } });
  response.status(201).json({ token: createToken(user), user: publicUser(user) });
});

app.post("/api/auth/login", async (request, response) => {
  const email = String(request.body.email || "").trim().toLowerCase();
  const password = String(request.body.password || "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return response.status(401).json({ error: "Email or password is incorrect." });
  response.json({ token: createToken(user), user: publicUser(user) });
});

app.get("/api/auth/me", requireAuth, async (request, response) => {
  const counts = await prisma.user.findUnique({ where: { id: request.user.id }, select: { _count: { select: { followers: true, following: true, posts: true } } } });
  response.json({ user: { ...publicUser(request.user), counts: counts._count } });
});

app.put("/api/profile", requireAuth, async (request, response) => {
  const displayName = String(request.body.displayName || "").trim();
  const bio = String(request.body.bio || "").trim();
  if (displayName.length < 2 || displayName.length > 40) return response.status(400).json({ error: "Display name must be 2–40 characters." });
  if (bio.length > 160) return response.status(400).json({ error: "Bio can be up to 160 characters." });
  const user = await prisma.user.update({ where: { id: request.user.id }, data: { displayName, bio } });
  response.json({ user: publicUser(user) });
});

app.put("/api/profile/avatar", requireAuth, avatarUpload.single("avatar"), async (request, response) => {
  if (!request.file) return response.status(400).json({ error: "Choose a profile picture to upload." });
  const oldAvatar = request.user.avatarUrl;
  const user = await prisma.user.update({
    where: { id: request.user.id },
    data: { avatarUrl: `/uploads/${request.file.filename}` },
  });
  if (oldAvatar?.startsWith("/uploads/")) {
    const oldName = oldAvatar.replace("/uploads/", "");
    const oldPath = join(uploadsDir, oldName);
    if (!seededAvatars.has(oldName) && existsSync(oldPath)) unlinkSync(oldPath);
  }
  response.json({ user: publicUser(user) });
});

app.get("/api/feed", requireAuth, async (request, response) => {
  const tab = request.query.tab === "following" ? "following" : "for-you";
  const query = String(request.query.q || "").trim();
  let authorIds;
  if (tab === "following") {
    const follows = await prisma.follow.findMany({ where: { followerId: request.user.id }, select: { followingId: true } });
    authorIds = [request.user.id, ...follows.map((follow) => follow.followingId)];
  }
  const posts = await prisma.post.findMany({
    where: {
      ...(authorIds ? { authorId: { in: authorIds } } : {}),
      ...(query ? { OR: [{ content: { contains: query } }, { author: { displayName: { contains: query } } }, { author: { username: { contains: query } } }] } : {}),
    },
    include: postInclude(request.user.id),
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  response.json({ posts: posts.map(formatPost) });
});

app.get("/api/posts/:id", requireAuth, async (request, response) => {
  const post = await prisma.post.findUnique({
    where: { id: request.params.id },
    include: postInclude(request.user.id, true),
  });
  if (!post) return response.status(404).json({ error: "This post is no longer available." });
  response.json({ post: formatPost(post) });
});

app.post("/api/posts", requireAuth, upload.array("media", 4), async (request, response) => {
  const content = String(request.body.content || "").trim();
  const files = request.files || [];
  if (!content && files.length === 0) return response.status(400).json({ error: "Write something or attach media." });
  if (content.length > 280) return response.status(400).json({ error: "Posts can be up to 280 characters." });
  const post = await prisma.post.create({
    data: {
      content,
      authorId: request.user.id,
      media: { create: files.map((file) => ({ type: file.mimetype.startsWith("video/") ? "video" : "image", url: `/uploads/${file.filename}`, fileName: file.originalname })) },
    },
    include: postInclude(request.user.id),
  });
  response.status(201).json({ post: formatPost(post) });
});

app.delete("/api/posts/:id", requireAuth, async (request, response) => {
  const post = await prisma.post.findUnique({ where: { id: request.params.id }, include: { media: true } });
  if (!post || post.authorId !== request.user.id) return response.status(404).json({ error: "Post not found." });
  await prisma.post.delete({ where: { id: post.id } });
  for (const media of post.media) {
    if (["/uploads/demo-coast.png", "/uploads/demo-records.png"].includes(media.url)) continue;
    const path = join(uploadsDir, media.url.replace("/uploads/", ""));
    if (existsSync(path)) unlinkSync(path);
  }
  response.status(204).end();
});

app.post("/api/posts/:id/like", requireAuth, async (request, response) => {
  const post = await prisma.post.findUnique({ where: { id: request.params.id } });
  if (!post) return response.status(404).json({ error: "Post not found." });
  const key = { userId_postId: { userId: request.user.id, postId: post.id } };
  const existing = await prisma.like.findUnique({ where: key });
  if (existing) await prisma.like.delete({ where: key });
  else {
    await prisma.like.create({ data: { userId: request.user.id, postId: post.id } });
    await createNotification({ userId: post.authorId, actorId: request.user.id, type: "like", postId: post.id });
  }
  response.json({ active: !existing, count: await prisma.like.count({ where: { postId: post.id } }) });
});

app.post("/api/posts/:id/bookmark", requireAuth, async (request, response) => {
  const post = await prisma.post.findUnique({ where: { id: request.params.id } });
  if (!post) return response.status(404).json({ error: "Post not found." });
  const key = { userId_postId: { userId: request.user.id, postId: post.id } };
  const existing = await prisma.bookmark.findUnique({ where: key });
  if (existing) await prisma.bookmark.delete({ where: key });
  else await prisma.bookmark.create({ data: { userId: request.user.id, postId: post.id } });
  response.json({ active: !existing });
});

app.post("/api/posts/:id/repost", requireAuth, async (request, response) => {
  const post = await prisma.post.findUnique({ where: { id: request.params.id } });
  if (!post) return response.status(404).json({ error: "Post not found." });
  const key = { userId_postId: { userId: request.user.id, postId: post.id } };
  const existing = await prisma.repost.findUnique({ where: key });
  if (existing) await prisma.repost.delete({ where: key });
  else {
    await prisma.repost.create({ data: { userId: request.user.id, postId: post.id } });
    await createNotification({ userId: post.authorId, actorId: request.user.id, type: "repost", postId: post.id });
  }
  response.json({ active: !existing, count: await prisma.repost.count({ where: { postId: post.id } }) });
});

app.post("/api/posts/:id/comments", requireAuth, async (request, response) => {
  const content = String(request.body.content || "").trim();
  if (!content || content.length > 280) return response.status(400).json({ error: "Comments must be 1–280 characters." });
  const post = await prisma.post.findUnique({ where: { id: request.params.id } });
  if (!post) return response.status(404).json({ error: "Post not found." });
  const comment = await prisma.$transaction(async (db) => {
    const saved = await db.comment.create({
      data: { postId: post.id, authorId: request.user.id, content },
      include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });
    await createNotification({
      userId: post.authorId, actorId: request.user.id, type: "comment",
      postId: post.id, commentId: saved.id,
    }, db);
    return saved;
  });
  response.status(201).json({ comment });
});

app.get("/api/bookmarks", requireAuth, async (request, response) => {
  const rows = await prisma.bookmark.findMany({ where: { userId: request.user.id }, orderBy: { createdAt: "desc" }, include: { post: { include: postInclude(request.user.id) } } });
  response.json({ posts: rows.map((row) => formatPost(row.post)) });
});

app.get("/api/users/search", requireAuth, async (request, response) => {
  const query = String(request.query.q || "").trim();
  const users = await prisma.user.findMany({
    where: query ? { OR: [{ username: { contains: query } }, { displayName: { contains: query } }, { bio: { contains: query } }] } : { id: { not: request.user.id } },
    select: { id: true, username: true, displayName: true, bio: true, avatarUrl: true, _count: { select: { followers: true } }, followers: { where: { followerId: request.user.id }, select: { followerId: true } } },
    take: 20,
  });
  response.json({ users: users.map(({ followers, ...user }) => ({ ...user, followed: followers.length > 0 })) });
});

app.get("/api/users/:username", requireAuth, async (request, response) => {
  const user = await prisma.user.findUnique({
    where: { username: request.params.username.toLowerCase() },
    select: { id: true, username: true, displayName: true, bio: true, avatarUrl: true, createdAt: true, _count: { select: { posts: true, followers: true, following: true } }, followers: { where: { followerId: request.user.id }, select: { followerId: true } } },
  });
  if (!user) return response.status(404).json({ error: "User not found." });
  const posts = await prisma.post.findMany({
    where: { OR: [{ authorId: user.id }, { reposts: { some: { userId: user.id } } }] },
    include: postInclude(request.user.id),
    orderBy: { createdAt: "desc" },
  });
  const { followers, ...profile } = user;
  response.json({ user: { ...profile, followed: followers.length > 0, isMe: user.id === request.user.id }, posts: posts.map(formatPost) });
});

app.post("/api/users/:id/follow", requireAuth, async (request, response) => {
  if (request.params.id === request.user.id) return response.status(400).json({ error: "You cannot follow yourself." });
  const target = await prisma.user.findUnique({ where: { id: request.params.id } });
  if (!target) return response.status(404).json({ error: "User not found." });
  const key = { followerId_followingId: { followerId: request.user.id, followingId: target.id } };
  const existing = await prisma.follow.findUnique({ where: key });
  if (existing) await prisma.follow.delete({ where: key });
  else {
    await prisma.follow.create({ data: { followerId: request.user.id, followingId: target.id } });
    await createNotification({ userId: target.id, actorId: request.user.id, type: "follow" });
  }
  response.json({ active: !existing, count: await prisma.follow.count({ where: { followingId: target.id } }) });
});

app.get("/api/notifications", requireAuth, async (request, response) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: request.user.id }, orderBy: { createdAt: "desc" }, take: 50,
    include: {
      actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      post: { select: { id: true, content: true } },
      comment: { select: { id: true, content: true } },
    },
  });
  response.json({ notifications, unread: notifications.filter((item) => !item.read).length });
});

app.post("/api/notifications/read", requireAuth, async (request, response) => {
  await prisma.notification.updateMany({ where: { userId: request.user.id, read: false }, data: { read: true } });
  response.status(204).end();
});

app.get("/api/conversations", requireAuth, async (request, response) => {
  const messages = await prisma.message.findMany({ where: { OR: [{ senderId: request.user.id }, { receiverId: request.user.id }] }, orderBy: { createdAt: "desc" }, take: 200 });
  const latest = new Map();
  for (const message of messages) {
    const otherId = message.senderId === request.user.id ? message.receiverId : message.senderId;
    if (!latest.has(otherId)) latest.set(otherId, message);
  }
  const users = await prisma.user.findMany({ where: { id: { in: [...latest.keys()] } }, select: { id: true, username: true, displayName: true, avatarUrl: true } });
  response.json({ conversations: users.map((user) => ({ user, lastMessage: latest.get(user.id) })).sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt)) });
});

app.get("/api/messages/:userId", requireAuth, async (request, response) => {
  const other = await prisma.user.findUnique({ where: { id: request.params.userId }, select: { id: true, username: true, displayName: true, avatarUrl: true } });
  if (!other) return response.status(404).json({ error: "User not found." });
  const messages = await prisma.message.findMany({ where: { OR: [{ senderId: request.user.id, receiverId: other.id }, { senderId: other.id, receiverId: request.user.id }] }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 200 });
  messages.reverse();
  await prisma.message.updateMany({ where: { senderId: other.id, receiverId: request.user.id, read: false }, data: { read: true } });
  response.json({ user: other, messages });
});

app.post("/api/messages/:userId", requireAuth, async (request, response) => {
  const content = String(request.body.content || "").trim();
  if (!content || content.length > 1000) return response.status(400).json({ error: "Messages must be 1–1,000 characters." });
  const receiver = await prisma.user.findUnique({ where: { id: request.params.userId } });
  if (!receiver) return response.status(404).json({ error: "User not found." });
  const message = await prisma.message.create({ data: { senderId: request.user.id, receiverId: receiver.id, content } });
  response.status(201).json({ message });
});

app.use((error, request, response, _next) => {
  console.error(error);
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    const message = request.path.includes("/profile/avatar")
      ? "Profile pictures must be 5 MB or smaller."
      : "Each media file must be 25 MB or smaller.";
    return response.status(400).json({ error: message });
  }
  response.status(500).json({ error: error.message || "Something went wrong." });
});

app.listen(port, () => console.log(`Chorus API running at http://localhost:${port}`));

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

