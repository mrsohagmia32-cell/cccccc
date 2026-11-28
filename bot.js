const http = require("http");

const WEB_APP_URL =
  process.env.WEB_APP_URL ||
  "https://script.google.com/macros/s/AKfycbxz8whI6Z7pRRr829tvLZF0SHF47-aFAM-nFtM_uNFPf1KKlyiB_9Ns5TNsV3X7004e/exec";

const PEXELS_API_KEY =
  process.env.PEXELS_API_KEY ||
  "DiqA3nNE1bXk1CaViv1inoLX9HW18I8g6GtECOhrp6y8kdloYRvRZRCd";

const MAX_BOT_ACCOUNTS = 50;
const TWO_MINUTES_MS = 2 * 60 * 1000;
const TWENTY_MINUTES_MS = 20 * 60 * 1000;

const botAccounts = [];

const BOT_TOPICS = [
  {
    name: "বাংলাদেশ প্রকৃতি [Bot]",
    query: "nature landscape",
    bio: "অটোমেটেড প্রকৃতি ও ফটোগ্রাফি বট",
    loc: "Mymensingh, Bangladesh",
    caption: "প্রকৃতির সৌন্দর্য সবসময়ই মনকে প্রশান্ত করে! 🌿📸 #Bangladesh #Nature"
  },
  {
    name: "টেক আপডেট [Bot]",
    query: "technology coding",
    bio: "প্রযুক্তি ও প্রোগ্রামিং সংবাদ বট",
    loc: "Dhaka, Bangladesh",
    caption: "নতুন প্রযুক্তির সাথে তাল মিলিয়ে এগিয়ে যাওয়ার সময় এখনই! 💻🚀 #TechBD #Coding"
  },
  {
    name: "ফুড কর্নার [Bot]",
    query: "delicious food",
    bio: "খাবার ও রেসিপি শেয়ারিং বট",
    loc: "Chattogram, Bangladesh",
    caption: "আজকের স্পেশাল খাবার! আপনার প্রিয় খাবার কোনটি? 🍲😋 #Foodie #BD"
  },
  {
    name: "ভ্রমণ গাইড [Bot]",
    query: "travel adventure",
    bio: "ভ্রমণ ও দর্শনীয় স্থান বট",
    loc: "Sylhet, Bangladesh",
    caption: "নতুন জায়গায় ঘুরতে যাওয়ার আনন্দই আলাদা! ✈️🌍 #Travel #Explore"
  },
  {
    name: "বই ও সাহিত্য [Bot]",
    query: "books coffee",
    bio: "বই পড়া ও অনুপ্রেরণা বট",
    loc: "Rajshahi, Bangladesh",
    caption: "এক কাপ চা আর প্রিয় একটি বই—বিকেলটা কাটানোর সেরা উপায়। 📚☕ #Books"
  }
];

const POST_IDEAS = [
  { query: "sunset sky", text: "দিনের শেষের এই সুন্দর মুহূর্তটি সবার সাথে শেয়ার করলাম! 🌅✨ #bs_bkook #Evening" },
  { query: "city night lights", text: "রাতের শহরের আলোয় অন্যরকম এক সৌন্দর্য খুঁজে পাওয়া যায়। 🌃✨ #CityLife" },
  { query: "workspace setup", text: "নতুন প্রজেক্ট নিয়ে কাজ শুরু করলাম! সবাই কেমন আছেন? 💻🔥 #WorkMode" },
  { query: "rainy weather", text: "বৃষ্টির দিনে গরম চা আর আড্ডা—কার কার পছন্দ? 🌧️☕ #RainyDay" },
  { query: "mountain river", text: "পাহাড় আর নদীর মিতালি দেখতে কার না ভালো লাগে! 🏞️💚 #Bangladesh" }
];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function fetchPexelsPhoto(query, size = "large") {
  try {
    const page = Math.floor(Math.random() * 15) + 1;
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=10&page=${page}`;
    const res = await fetch(url, {
      headers: { Authorization: PEXELS_API_KEY }
    });
    if (!res.ok) return "";
    const data = await res.json();
    if (data && Array.isArray(data.photos) && data.photos.length > 0) {
      const photo = pickRandom(data.photos);
      return size === "small" ? photo.src.medium : photo.src.large;
    }
  } catch (err) {
    console.error("Pexels error:", err.message);
  }
  return "";
}

async function sendToBsBkook(payload) {
  try {
    const res = await fetch(WEB_APP_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: res.ok, raw: text };
    }
  } catch (err) {
    console.error("Web App request error:", err.message);
    return { ok: false, error: err.message };
  }
}

// প্রতি ২ মিনিটে: নতুন বট অ্যাকাউন্ট খোলা + সেই অ্যাকাউন্ট থেকে একটি পোস্ট
async function createBotAccountAndPost() {
  if (botAccounts.length >= MAX_BOT_ACCOUNTS) {
    console.log("Max bot accounts reached. Publishing post from an existing bot.");
    return createScheduledBotPost();
  }

  const topic = pickRandom(BOT_TOPICS);
  const code = Math.floor(1000 + Math.random() * 9000);
  const handle = `@bot_${code}`;
  const email = `bot${code}@bsbkook.bot`;
  const password = `botpass_${code}`;

  const avatar =
    (await fetchPexelsPhoto("portrait person", "small")) ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${code}`;
  const postImage = await fetchPexelsPhoto(topic.query, "large");

  const signupRes = await sendToBsBkook({
    action: "signup",
    user: {
      handle,
      name: topic.name,
      email,
      password,
      bio: topic.bio,
      location: topic.loc,
      website: "",
      avatar,
      banner: ""
    }
  });

  if (signupRes && signupRes.ok) {
    const botProfile = { handle, name: topic.name, avatar, location: topic.loc };
    botAccounts.push(botProfile);
    console.log(`[2m Bot] Created account: ${handle} (${topic.name})`);

    const postRes = await sendToBsBkook({
      action: "createPost",
      post: {
        id: `botpost_${Date.now()}_${code}`,
        authorName: topic.name,
        authorHandle: handle,
        avatar,
        verified: true,
        content: topic.caption,
        image: postImage,
        gif: "",
        pollJson: "",
        location: topic.loc,
        audience: "Everyone",
        replyToId: "",
        repostOfId: "",
        quoteJson: "",
        likes: Math.floor(Math.random() * 10) + 1,
        reposts: Math.floor(Math.random() * 3),
        replies: 0,
        views: Math.floor(Math.random() * 40) + 10,
        bookmarks: 0,
        createdAt: new Date().toISOString()
      }
    });

    console.log(`[2m Bot] Posted from new account ${handle}:`, postRes.ok ? "SUCCESS" : "FAILED");
  } else {
    console.log(`[2m Bot] Signup response:`, signupRes);
  }
}

// প্রতি ২০ মিনিটে: পুরাতন বট অ্যাকাউন্টগুলো থেকে নতুন পোস্ট
async function createScheduledBotPost() {
  if (botAccounts.length === 0) {
    console.log("[20m Bot] No old bot account yet, creating one first...");
    return createBotAccountAndPost();
  }

  const chosen = pickRandom(botAccounts);
  const idea = pickRandom(POST_IDEAS);
  const photoUrl = await fetchPexelsPhoto(idea.query, "large");

  const postRes = await sendToBsBkook({
    action: "createPost",
    post: {
      id: `botpost_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      authorName: chosen.name,
      authorHandle: chosen.handle,
      avatar: chosen.avatar,
      verified: true,
      content: idea.text,
      image: photoUrl,
      gif: "",
      pollJson: "",
      location: chosen.location || "Bangladesh",
      audience: "Everyone",
      replyToId: "",
      repostOfId: "",
      quoteJson: "",
      likes: Math.floor(Math.random() * 12) + 2,
      reposts: Math.floor(Math.random() * 4),
      replies: 0,
      views: Math.floor(Math.random() * 60) + 15,
      bookmarks: 0,
      createdAt: new Date().toISOString()
    }
  });

  console.log(`[20m Bot] Posted from old account ${chosen.handle}:`, postRes.ok ? "SUCCESS" : "FAILED");
}

const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(
    JSON.stringify({
      status: "running",
      botName: "bs_bkook_bot",
      activeBotAccounts: botAccounts.length,
      intervals: {
        newAccountAndPost: "every 2 minutes",
        oldAccountsScheduledPost: "every 20 minutes"
      }
    })
  );
});

server.listen(PORT, () => {
  console.log(`bs_bkook bot server listening on port ${PORT}`);
});

// শুরুতেই একবার নতুন অ্যাকাউন্ট ও পোস্ট, এরপর প্রতি ২ মিনিটে নতুন অ্যাকাউন্ট+পোস্ট এবং প্রতি ২০ মিনিটে পুরাতনগুলোর পোস্ট
createBotAccountAndPost();
setInterval(createBotAccountAndPost, TWO_MINUTES_MS);
setInterval(createScheduledBotPost, TWENTY_MINUTES_MS);
