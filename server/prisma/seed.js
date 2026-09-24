import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash("chorus123", 12);
const ago = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

const alex = await prisma.user.create({ data: {
  email: "demo@chorus.local", username: "alexmorgan", displayName: "Alex Morgan", passwordHash,
  bio: "Information systems student building useful things and learning in public.",
} });
const lena = await prisma.user.create({ data: {
  email: "lena@chorus.local", username: "lenaortiz", displayName: "Lena Ortiz", passwordHash,
  bio: "Product design student. Weekend hiker. Usually carrying a film camera.", avatarUrl: "/uploads/avatar-lena.jpg",
} });
const marcus = await prisma.user.create({ data: {
  email: "marcus@chorus.local", username: "marcuslee", displayName: "Marcus Lee", passwordHash,
  bio: "Music producer and street photographer. Los Angeles, mostly after dark.", avatarUrl: "/uploads/avatar-marcus.jpg",
} });
const amara = await prisma.user.create({ data: {
  email: "amara@chorus.local", username: "amarabrooks", displayName: "Amara Brooks", passwordHash,
  bio: "Junior software engineer. Community mentor. Making tech feel less intimidating.", avatarUrl: "/uploads/avatar-amara.jpg",
} });
const noah = await prisma.user.create({ data: {
  email: "noah@chorus.local", username: "noahpatel", displayName: "Noah Patel", passwordHash,
  bio: "Film student, pickup basketball regular, and accidental night owl.", avatarUrl: "/uploads/avatar-noah.jpg",
} });

await prisma.follow.createMany({ data: [
  { followerId: alex.id, followingId: lena.id }, { followerId: alex.id, followingId: marcus.id },
  { followerId: alex.id, followingId: amara.id }, { followerId: alex.id, followingId: noah.id },
  { followerId: lena.id, followingId: alex.id }, { followerId: lena.id, followingId: amara.id },
  { followerId: marcus.id, followingId: lena.id }, { followerId: marcus.id, followingId: noah.id },
  { followerId: amara.id, followingId: alex.id }, { followerId: amara.id, followingId: lena.id },
  { followerId: noah.id, followingId: marcus.id }, { followerId: noah.id, followingId: alex.id },
] });

const alexPost = await prisma.post.create({ data: {
  authorId: alex.id, createdAt: ago(9),
  content: "The first real Chorus build is running. Profiles, posts, follows, messages—the whole thing finally feels connected.",
} });
const coast = await prisma.post.create({ data: {
  authorId: lena.id, createdAt: ago(24),
  content: "Took the long way home and found this overlook just before sunset. Keeping this one off the itinerary next time.",
  media: { create: { type: "image", url: "/uploads/demo-coast.png", fileName: "coastal-overlook.png" } },
} });
const design = await prisma.post.create({ data: {
  authorId: lena.id, createdAt: ago(430),
  content: "Design critique reminder: if three people misunderstand the same button, the button is the problem—not the people.",
} });
const records = await prisma.post.create({ data: {
  authorId: marcus.id, createdAt: ago(61),
  content: "A record shop with listening stations and no rush to leave. This is what weekends are for.",
  media: { create: { type: "image", url: "/uploads/demo-records.png", fileName: "record-shop.png" } },
} });
const music = await prisma.post.create({ data: {
  authorId: marcus.id, createdAt: ago(680),
  content: "Finished a mix at 1:17 a.m., hated it at 1:20, listened again this morning, and somehow it works. Creative process undefeated.",
} });
const codeReview = await prisma.post.create({ data: {
  authorId: amara.id, createdAt: ago(115),
  content: "Best code-review comment I got this week: ‘This works, but future you deserves a clearer name.’ Fair. Renamed it immediately.",
} });
const mentoring = await prisma.post.create({ data: {
  authorId: amara.id, createdAt: ago(1440),
  content: "Helping someone debug their first API call is a great reminder that every ‘obvious’ skill was confusing once.",
} });
const film = await prisma.post.create({ data: {
  authorId: noah.id, createdAt: ago(178),
  content: "Our short film finally has a complete rough cut. It is messy, twenty seconds too long, and I am ridiculously proud of it.",
} });
const basketball = await prisma.post.create({ data: {
  authorId: noah.id, createdAt: ago(920),
  content: "Pickup game went to 21. We were down 8–17 and somehow won. Nobody filmed it, so naturally the comeback gets better every time I tell it.",
} });

await prisma.like.createMany({ data: [
  { userId: lena.id, postId: alexPost.id }, { userId: marcus.id, postId: alexPost.id },
  { userId: amara.id, postId: alexPost.id }, { userId: noah.id, postId: alexPost.id },
  { userId: alex.id, postId: coast.id }, { userId: marcus.id, postId: coast.id }, { userId: noah.id, postId: coast.id },
  { userId: alex.id, postId: records.id }, { userId: lena.id, postId: records.id },
  { userId: alex.id, postId: codeReview.id }, { userId: lena.id, postId: codeReview.id }, { userId: noah.id, postId: codeReview.id },
  { userId: alex.id, postId: film.id }, { userId: amara.id, postId: film.id },
] });

await prisma.comment.createMany({ data: [
  { postId: alexPost.id, authorId: amara.id, content: "This is a serious upgrade. The interactions feel good already." },
  { postId: alexPost.id, authorId: lena.id, content: "The new profile pages look clean 👏" },
  { postId: coast.id, authorId: alex.id, content: "That view is unreal. Adding this to my weekend list." },
  { postId: records.id, authorId: noah.id, content: "I could lose an entire afternoon in there." },
  { postId: codeReview.id, authorId: marcus.id, content: "Future me could use this advice for file names too." },
] });

await prisma.bookmark.createMany({ data: [
  { userId: alex.id, postId: design.id }, { userId: alex.id, postId: codeReview.id },
] });
await prisma.repost.createMany({ data: [
  { userId: alex.id, postId: records.id }, { userId: lena.id, postId: mentoring.id },
] });

await prisma.message.createMany({ data: [
  { senderId: lena.id, receiverId: alex.id, content: "The new build looks good! I tested photo posting and follows." },
  { senderId: alex.id, receiverId: lena.id, content: "Perfect. I’m working on profile pictures next." },
  { senderId: amara.id, receiverId: alex.id, content: "Your notification flow is working on my account." },
  { senderId: noah.id, receiverId: alex.id, content: "Sent you a test message from the film account 🎬" },
] });

await prisma.notification.createMany({ data: [
  { userId: alex.id, actorId: lena.id, type: "like", postId: alexPost.id },
  { userId: alex.id, actorId: marcus.id, type: "like", postId: alexPost.id },
  { userId: alex.id, actorId: amara.id, type: "comment", postId: alexPost.id },
  { userId: alex.id, actorId: noah.id, type: "follow" },
] });

console.log("Seeded 5 functional test accounts and 9 posts.");
await prisma.$disconnect();
