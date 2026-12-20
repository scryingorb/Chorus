import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const ago = (minutes) => new Date(Date.now() - minutes * 60_000);

async function seed(db) {
  if (await db.user.count()) {
    console.log("Keeping the existing Chorus accounts and posts.");
    return;
  }
  const passwordHash = await bcrypt.hash("chorus123", 12);
  const users = {};
  const people = [
    ["demo", "Alex Morgan", "Information systems student. Building things for the people I know."],
    ["lena", "Lena Ortiz", "Product design student. Weekend hiker. Usually carrying a film camera."],
    ["marcus", "Marcus Lee", "Music producer and street photographer. Los Angeles, mostly after dark."],
    ["amara", "Amara Brooks", "Software engineer and community mentor. Making tech feel less intimidating."],
    ["noah", "Noah Patel", "Film student, pickup basketball regular and accidental night owl."],
  ];
  for (const [name, displayName, bio] of people) {
    const { id } = await db.user.create({ data: {
      email: name + "@chorus.local", displayName, username: displayName.toLowerCase().replace(" ", ""),
      passwordHash, bio, avatarUrl: name === "demo" ? null : "/uploads/avatar-" + name + ".jpg",
    } });
    users[name] = id;
  }
  const { demo, lena, marcus, amara, noah } = users;
  await db.follow.createMany({ data: [
    [demo, lena], [demo, amara], [lena, demo], [lena, amara], [marcus, lena],
    [marcus, noah], [amara, demo], [amara, lena], [noah, marcus], [noah, demo],
  ].map(([followerId, followingId]) => ({ followerId, followingId })) });

  async function post(authorId, minutes, content, photo) {
    const media = photo ? { create: { type: "image", url: "/uploads/demo-" + photo + ".png", fileName: photo + ".png" } } : undefined;
    return (await db.post.create({ data: { authorId, content, createdAt: ago(minutes), media } })).id;
  }
  const coast = await post(lena, 12, "Took the long way home through Big Sur. Anyone know what those purple flowers are?", "coast");
  const code = await post(amara, 28, "Best code review comment I got this week: “This works, but future you deserves a clearer name.” Fair. Renamed it immediately.");
  const records = await post(marcus, 41, "Found a record shop with listening stations and no rush to leave. What’s the first album you’d put on?", "records");
  const film = await post(noah, 69, "Our short film finally has a complete rough cut. It’s messy, twenty seconds too long, and I’m ridiculously proud of it.");
  const build = await post(demo, 123, "First day with a working build of Chorus. What’s the first thing you’d try?");
  const design = await post(lena, 430, "Design critique reminder: if three people misunderstand the same button, take another look at the button.");
  const mix = await post(marcus, 680, "Finished a mix at 1:17 a.m., hated it at 1:20, listened again this morning, and somehow it works.");
  await post(noah, 920, "Pickup game went to 21. We were down 8–17 and somehow won. Nobody filmed it, so naturally the comeback gets better every time I tell it.");
  await post(amara, 1440, "Helping someone debug their first API call is a great reminder that every “obvious” skill was confusing once.");

  await db.like.createMany({ data: [
    [demo, coast], [marcus, coast], [amara, coast], [lena, records], [noah, records],
    [amara, records], [lena, code], [marcus, code], [noah, code], [demo, film], [amara, film],
    [lena, film], [marcus, film], [marcus, build], [lena, build],
  ].map(([userId, postId]) => ({ userId, postId })) });

  await db.repost.createMany({ data: [
    [demo, mix], [lena, records], [noah, records],
    [amara, film], [marcus, film], [lena, film], [marcus, code], [noah, code],
  ].map(([userId, postId]) => ({ userId, postId })) });
  await db.bookmark.createMany({ data: [
    { userId: demo, postId: code, createdAt: ago(22) }, { userId: demo, postId: design, createdAt: ago(300) },
  ] });
  const reply = (postId, authorId, minutes, content) =>
    db.comment.create({ data: { authorId, postId, content, createdAt: ago(minutes) } });
  await reply(coast, amara, 9, "Lupines! They grow right alongside the poppies.");
  await reply(coast, noah, 7, "Where did you pull over for this view?");
  await reply(coast, lena, 4, "Just south of Garrapata. There’s a little trail down to the bluff.");
  await reply(code, marcus, 18, "Future me could use this advice for file names too.");
  await reply(code, demo, 13, "I have at least four files called final.");
  await reply(records, noah, 37, "Stevie Wonder. The whole second side of Innervisions.");
  await reply(records, amara, 30, "Anything by Sade.");
  await reply(records, lena, 23, "I could lose a whole afternoon in there.");
  await reply(records, marcus, 15, "I did. Worth it.");
  await reply(film, demo, 49, "Save a seat for me.");
  const first = await reply(build, lena, 75, "I want to see how my photos look on here.");
  const latest = await reply(build, amara, 18, "Replying to a post directly from a notification. Like this one.");
  await db.notification.createMany({ data: [
    { userId: demo, actorId: amara, type: "comment", postId: build, commentId: latest.id, createdAt: latest.createdAt },
    { userId: demo, actorId: lena, type: "like", postId: build, createdAt: ago(34) },
    { userId: demo, actorId: noah, type: "follow", read: true, createdAt: ago(62) },
    { userId: demo, actorId: marcus, type: "like", postId: build, read: true, createdAt: ago(66) },
    { userId: demo, actorId: lena, type: "comment", postId: build, commentId: first.id, read: true, createdAt: first.createdAt },
  ] });
  await db.message.createMany({ data: [
    [lena, demo, 15, "Are we still on for the coast this weekend?"],
    [demo, lena, 13, "Absolutely. Same trail as last time?"],
    [lena, demo, 12, "A little farther south this time. I found a new overlook."],
    [demo, lena, 11, "I saw your photo. Those wildflowers!"],
    [lena, demo, 9, "I’ll bring the film camera. Meet at eight?"],
    [amara, demo, 40, "I saved you a spot at the meetup."],
    [noah, demo, 1440, "We finally have a rough cut!"],
    [marcus, demo, 2880, "That shop has a listening room upstairs."],
  ].map(([senderId, receiverId, minutes, content]) => ({ senderId, receiverId, createdAt: ago(minutes), content })) });
  console.log("Seeded five accounts and nine posts.");
}

try {
  await prisma.$transaction(seed, { timeout: 30000 });
} finally {
  await prisma.$disconnect();
}
