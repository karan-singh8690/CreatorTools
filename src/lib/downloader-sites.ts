// ============================================================
// CreatorTools — Video Downloader SEO pages
// One landing page per major yt-dlp-supported site.
// Quality-first: every entry has unique copy + FAQs so pages
// are NOT thin doorway pages. Add more sites by appending here;
// sitemap.ts and /video-downloader pick them up automatically.
// ============================================================
import type { ToolSEO } from '@/lib/seo-config'

export type DownloaderCategory = 'social' | 'video' | 'music' | 'cloud'

export interface DownloaderSite {
  slug: string // URL segment, e.g. 'instagram-video-downloader'
  name: string // display name, e.g. 'Instagram'
  domains: string[] // public domains the tool accepts
  category: DownloaderCategory
  tagline: string // one-line subtitle / hero copy
  intro: string[] // 2 unique paragraphs for the page body
  keywords: string[]
  faq: { question: string; answer: string }[]
}

export const CATEGORY_LABELS: Record<DownloaderCategory, string> = {
  social: 'Social Media',
  video: 'Video Platforms',
  music: 'Music & Audio',
  cloud: 'Cloud Storage',
}

export const downloaderSites: DownloaderSite[] = [
  // ─────────────────── Social Media ───────────────────
  {
    slug: 'instagram-video-downloader',
    name: 'Instagram',
    domains: ['instagram.com', 'instagr.am', 'ddinstagram.com'],
    category: 'social',
    tagline: 'Save Instagram Reels, feed videos and IGTV clips in their original quality — straight from the link.',
    intro: [
      'Instagram packs some of the best short-form video on the internet into Reels, feed posts and IGTV — but the app gives you no way to keep any of it. Paste a public Instagram post link here and the downloader pulls the exact video file Instagram serves to its own player, so the resolution and framing match what you see in the app.',
      'It works with public Reels, feed videos and IGTV uploads. Highlights and Stories are tied to an account login, so those are not supported — if a link opens a login page for you, the downloader cannot read it either.',
    ],
    keywords: ['instagram video downloader', 'instagram reels download', 'download instagram video', 'igtv downloader', 'save instagram reels', 'instagram to mp4'],
    faq: [
      { question: 'Can I download Instagram Reels with this tool?', answer: 'Yes. Paste the link of any public Reel, feed video or IGTV post and the downloader saves it as an MP4 file at the quality Instagram serves. The Reels audio track is included in the file.' },
      { question: 'Why does a private account link fail?', answer: 'The downloader can only read what a logged-out visitor can see. Content from private accounts, Stories and Highlights requires an Instagram login, so those links are outside what this tool supports.' },
      { question: 'How do I copy the right Instagram link?', answer: 'In the Instagram app tap the three-dot menu on a post and choose "Copy link", or open the post in a browser and copy the address from the bar. Anything that looks like instagram.com/reel/… or instagram.com/p/… works.' },
    ],
  },
  {
    slug: 'tiktok-video-downloader',
    name: 'TikTok',
    domains: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com', 'douyin.com', 'iesdouyin.com'],
    category: 'social',
    tagline: 'Download TikTok videos in full HD from any public share link — no app watermark logos added on top.',
    intro: [
      'TikTok makes its videos easy to watch and impossible to keep — sharing is one tap, saving to your camera roll requires the app and account gymnastics. With this tool you just paste the TikTok link (a full tiktok.com URL or the short vm.tiktok.com share link both work) and the original file the platform streams is saved directly to your device.',
      'Short share links like vm.tiktok.com are resolved automatically, so you do not need to expand them first. The file you receive is the same media file TikTok serves to its player, including whatever watermark the upload carries.',
    ],
    keywords: ['tiktok video downloader', 'download tiktok videos', 'tiktok to mp4', 'save tiktok', 'tiktok downloader hd', 'vm.tiktok download'],
    faq: [
      { question: 'Do downloaded TikToks keep the watermark?', answer: 'The downloader saves the same file TikTok serves to its own player, so if the video carries the TikTok watermark, that is part of the file. Watermarks come from the upload, not from this tool.' },
      { question: 'Do short vm.tiktok.com links work?', answer: 'Yes. The short share links TikTok generates are resolved and redirected automatically — paste them exactly as you copied them and the tool follows them to the real video.' },
      { question: 'Can I get just the sound from a TikTok?', answer: 'Yes. Choose an audio-only format such as MP3 or M4A before downloading and the tool extracts the audio track from the video file without re-encoding it.' },
    ],
  },
  {
    slug: 'facebook-video-downloader',
    name: 'Facebook',
    domains: ['facebook.com', 'fb.watch', 'fb.me'],
    category: 'social',
    tagline: 'Save Facebook videos and Reels from public posts and pages as clean MP4 files.',
    intro: [
      'Facebook is one of the biggest video platforms on the web — news clips, reels, page uploads, event highlights — yet it offers no download button anywhere in the interface. Paste a public Facebook video link here and the original MP4 stream Facebook serves is saved straight to your device.',
      'Works with public posts, pages, group posts set to public, and fb.watch share links. Anything restricted to logged-in members — private groups, friends-only posts — cannot be read without a login, so those links are not supported.',
    ],
    keywords: ['facebook video downloader', 'download facebook video', 'fb video download', 'facebook reels downloader', 'fb.watch downloader', 'facebook to mp4'],
    faq: [
      { question: 'Does it work with Facebook Reels?', answer: 'Yes, public Reels download the same way as regular videos — copy the Reel link from the three-dot menu and paste it here.' },
      { question: 'Can I download videos from private Facebook groups?', answer: 'No. The tool reads pages the way a logged-out browser does, so it only sees public content. Private groups and friends-only posts require your personal Facebook login, which this tool never asks for.' },
      { question: 'What is an fb.watch link?', answer: 'fb.watch is Facebook\'s own short-link domain. When you use "Copy link" on mobile, Facebook often produces an fb.watch URL — it redirects to the full video page and works fine here.' },
    ],
  },
  {
    slug: 'twitter-video-downloader',
    name: 'Twitter (X)',
    domains: ['twitter.com', 'x.com', 'mobile.twitter.com', 't.co'],
    category: 'social',
    tagline: 'Download videos from tweets and X posts as MP4 — no app login, no screen recording needed.',
    intro: [
      'X (formerly Twitter) streams video natively in the timeline but hides every download path — no save option, no share-to-gallery, nothing. Paste the tweet URL (twitter.com or x.com links both work) and the video attached to that post is saved as a clean MP4 file at the quality X serves.',
      'GIFs on X are actually MP4 videos behind the scenes, so those download too. Quote tweets and replies work as long as the original post containing the video is public.',
    ],
    keywords: ['twitter video downloader', 'x video downloader', 'download twitter video', 'twitter to mp4', 'save tweets video', 'x.com video download'],
    faq: [
      { question: 'Do x.com links work, or only twitter.com?', answer: 'Both. X migrated all twitter.com addresses to x.com, and the downloader follows either form — including t.co short links inside tweets.' },
      { question: 'Can I download a GIF from a tweet?', answer: 'Yes. What X calls a GIF is stored and served as an MP4 video, so the file you download plays everywhere a normal video does.' },
      { question: 'Why does a tweet fail to download?', answer: 'The most common cause is a protected (private) account — those posts are only visible to approved followers, so no public link can read them. Deleted posts and age-gated media can also fail.' },
    ],
  },
  {
    slug: 'reddit-video-downloader',
    name: 'Reddit',
    domains: ['reddit.com', 'redd.it', 'v.redd.it', 'old.reddit.com'],
    category: 'social',
    tagline: 'Save Reddit videos with their audio track — the file Reddit itself never lets you download.',
    intro: [
      'Reddit-hosted videos (v.redd.it posts) famously have a quirk: the official app and desktop player serve the video and the audio as two separate streams, which is why "saving" a Reddit video usually produces a silent file. This downloader merges what the player merges — you get the complete video with its sound, exactly as it plays on the site.',
      'Crossposts, gallery items and old.reddit.com links all resolve the same way. External links inside a post (YouTube, Imgur, etc.) belong to those platforms, so paste them into the matching page for the best result.',
    ],
    keywords: ['reddit video downloader', 'download reddit video', 'v.redd.it download', 'reddit video with audio', 'save reddit videos', 'reddit to mp4'],
    faq: [
      { question: 'Do Reddit videos download with sound?', answer: 'Yes. Reddit stores the audio track separately from the video, and this downloader stitches them together so the saved file plays with sound in any player.' },
      { question: 'Does it work on old.reddit.com links?', answer: 'Yes — old.reddit.com, new reddit and redd.it short links all point to the same underlying v.redd.it media and resolve fine.' },
      { question: 'Can I download from private or quarantined subreddits?', answer: 'No. Content behind a Reddit login — private subreddits, quarantined communities you must opt into — cannot be read by a public link fetcher.' },
    ],
  },
  {
    slug: 'pinterest-video-downloader',
    name: 'Pinterest',
    domains: ['pinterest.com', 'pin.it', 'pinterest.co.uk', 'pinterest.ca'],
    category: 'social',
    tagline: 'Download video Pins and Idea Pins from pinterest.com and pin.it links in one paste.',
    intro: [
      'Pinterest is no longer just images — video Pins and Idea Pins carry recipes, DIY guides and product demos, and the platform gives you no way to keep them. Paste a Pinterest or pin.it link and the video behind the Pin is saved as a standard MP4 you can watch offline or reshare.',
      'Public Pins from pinterest.com and its regional domains (pinterest.co.uk, pinterest.ca and more) all work, as do pin.it short links. Secret boards require a Pinterest login and are outside the tool\'s reach.',
    ],
    keywords: ['pinterest video downloader', 'download pinterest video', 'pin.it downloader', 'save video pins', 'pinterest to mp4', 'idea pin download'],
    faq: [
      { question: 'Can I download Idea Pins?', answer: 'Yes, public Idea Pins download like any other video Pin. If a Pin is only available to signed-in users, the downloader cannot see it.' },
      { question: 'What about image-only Pins?', answer: 'Image Pins contain no video stream, so the downloader will tell you there is nothing to grab. This tool is specifically for Pins that play video.' },
      { question: 'Do pin.it short links work?', answer: 'Yes — pin.it is Pinterest\'s official share-shortener, and the tool follows the redirect to the full Pin automatically.' },
    ],
  },
  {
    slug: 'linkedin-video-downloader',
    name: 'LinkedIn',
    domains: ['linkedin.com', 'lnkd.in'],
    category: 'social',
    tagline: 'Save public LinkedIn post videos and learning previews as MP4 files.',
    intro: [
      'LinkedIn has quietly become a video-heavy network — talking-head clips, conference talks, product demos — but like everything else on the platform, videos can only be watched while you are logged in. This downloader handles the public-facing side: paste a public post URL and the video is saved as a standard MP4.',
      'lnkd.in short links and regional LinkedIn domains resolve automatically. Posts set to "connections only" or shared inside private groups are authenticated content and cannot be downloaded.',
    ],
    keywords: ['linkedin video downloader', 'download linkedin video', 'linkedin to mp4', 'save linkedin posts video', 'lnkd.in downloader'],
    faq: [
      { question: 'Can I download LinkedIn Learning videos?', answer: 'No. LinkedIn Learning is a paid, subscription-gated service and its course videos require your account session. Only public post videos are supported.' },
      { question: 'Why does my post link need to be public?', answer: 'LinkedIn serves authenticated content only to logged-in members. The downloader fetches links the way an anonymous visitor would, so public posts work and connection-only posts do not.' },
      { question: 'Do lnkd.in short links work?', answer: 'Yes, lnkd.in is LinkedIn\'s official shortener and the tool follows it to the underlying post automatically.' },
    ],
  },
  {
    slug: 'tumblr-video-downloader',
    name: 'Tumblr',
    domains: ['tumblr.com', 'tmblr.co'],
    category: 'social',
    tagline: 'Download videos embedded in Tumblr posts from both tumblr.com and tmblr.co links.',
    intro: [
      'Tumblr posts often embed video from the platform\'s own media host, and nothing in the interface offers a way to keep those files. Paste the post URL and the embedded video is pulled out and saved as a plain MP4 — no re-blog required.',
      'Both full tumblr.com post URLs and tmblr.co short links work. Blogs flagged as private or adult-flagged with an age wall need a Tumblr account, so those links are not readable by the tool.',
    ],
    keywords: ['tumblr video downloader', 'download tumblr video', 'tmblr.co downloader', 'tumblr to mp4', 'save tumblr videos'],
    faq: [
      { question: 'Do tmblr.co short links work?', answer: 'Yes. tmblr.co is Tumblr\'s share shortener and resolves to the full post before the video is extracted.' },
      { question: 'What if a post has multiple videos?', answer: 'Each video in the post is detected and offered as a separate download, so you can pick the one you want.' },
      { question: 'Does it download photos too?', answer: 'This tool focuses on video and audio streams. Static images are usually easy to save directly from the post itself.' },
    ],
  },
  {
    slug: 'vk-video-downloader',
    name: 'VK',
    domains: ['vk.com', 'vk.ru', 'vkvideo.ru'],
    category: 'social',
    tagline: 'Save videos from VK posts, clips and VK Video (vkvideo.ru) in original quality.',
    intro: [
      'VK is the largest social network in much of Eastern Europe, and its video library — posts, clips, and the VK Video portal — is enormous. Everything plays inside VK\'s own player with no download option, so pasting the vk.com or vkvideo.ru link here is the fastest way to end up with a real video file.',
      'Public posts and public community videos are supported. VK content restricted to registered members or private communities requires an authenticated session and cannot be fetched anonymously.',
    ],
    keywords: ['vk video downloader', 'download vk video', 'vkvideo downloader', 'vk clips download', 'vk to mp4', 'save vk videos'],
    faq: [
      { question: 'Does vkvideo.ru work as well as vk.com?', answer: 'Yes. VK Video (vkvideo.ru) links, vk.com post links and VK Clips all resolve through the same downloader.' },
      { question: 'Can I download videos from closed VK communities?', answer: 'Closed and private communities show content only to their members, so an anonymous fetch cannot read those videos. Public community videos work fine.' },
      { question: 'Are VK Clips saved without quality loss?', answer: 'The downloader grabs the exact stream VK serves — whatever quality VK delivers for that clip is what you get, with no re-encoding.' },
    ],
  },
  {
    slug: 'odnoklassniki-video-downloader',
    name: 'Odnoklassniki',
    domains: ['ok.ru', 'odnoklassniki.ru'],
    category: 'social',
    tagline: 'Download videos from OK.ru posts and media sections as standard MP4 files.',
    intro: [
      'Odnoklassniki (OK.ru) hosts a huge amount of video — music clips, TV moments, user uploads — all locked inside its own player. Paste a public ok.ru link and the video stream behind the player is saved as a regular MP4 file.',
      'Public post links and the platform\'s media pages both work. Content that only appears when logged in, such as messages and private groups, is out of reach for any public downloader.',
    ],
    keywords: ['ok.ru downloader', 'odnoklassniki video download', 'ok.ru video downloader', 'download ok.ru videos', 'odnoklassniki to mp4'],
    faq: [
      { question: 'Is ok.ru the same as odnoklassniki.ru?', answer: 'Yes — odnoklassniki.ru redirects to ok.ru, and both URL forms resolve to the same site, so either can be pasted here.' },
      { question: 'Can I download videos sent in OK messages?', answer: 'No. Personal messages are authenticated content tied to your account. Only publicly shared videos are supported.' },
      { question: 'What format are OK videos saved in?', answer: 'As MP4 at the best quality OK serves for that video, with no re-encoding or watermark added.' },
    ],
  },
  {
    slug: 'weibo-video-downloader',
    name: 'Weibo',
    domains: ['weibo.com', 'weibo.cn', 'weibocdn.com'],
    category: 'social',
    tagline: 'Save Weibo post videos — including mobile weibo.cn links — as MP4 without the player.',
    intro: [
      'Weibo is China\'s leading microblogging platform and its timeline is full of video that plays only inside the Weibo app or web player. Paste a public weibo.com post link (or a weibo.cn mobile link) and the underlying video file is saved directly.',
      'Public posts work out of the box. Weibo content that requires a logged-in session — private posts, member-only media — cannot be reached by an anonymous fetcher.',
    ],
    keywords: ['weibo video downloader', 'download weibo video', 'weibo to mp4', 'weibo.cn video download', 'save weibo videos'],
    faq: [
      { question: 'Do mobile weibo.cn links work?', answer: 'Yes. weibo.cn is the mobile version of the same platform and its post links resolve to the same underlying media.' },
      { question: 'Why does a Weibo link sometimes fail?', answer: 'Two common reasons: the post is visible only to logged-in users, or the link is a search-result page rather than a direct post URL. Copy the link from the post itself for best results.' },
      { question: 'Is the video re-encoded?', answer: 'No. The tool saves the same stream Weibo serves to its player — no re-encoding, no watermark stamping.' },
    ],
  },
  {
    slug: 'likee-video-downloader',
    name: 'Likee',
    domains: ['likee.video', 'l.likee.video', 'likee.com'],
    category: 'social',
    tagline: 'Download Likee short videos in HD straight from their share links.',
    intro: [
      'Likee is a short-video platform with effects and stickers similar to TikTok, popular across South Asia and the Middle East. Its share links play inside the app or a web player, and neither offers a save button — paste the likee.video link here and the clip is saved as an MP4.',
      'Public videos download cleanly, including the l.likee.video short share links the app generates. Account-locked content follows the same rule as everywhere else: if it needs a login to watch, it cannot be fetched publicly.',
    ],
    keywords: ['likee downloader', 'likee video download', 'download likee videos', 'likee to mp4', 'likee.video downloader'],
    faq: [
      { question: 'Do Likee share links need to be expanded first?', answer: 'No. Likee\'s l.likee.video short links are followed automatically — paste them as copied from the app.' },
      { question: 'Can I save a Likee without the effects applied?', answer: 'Effects are baked into the video when it is uploaded, so the saved file is exactly what Likee plays — there is no separate "clean" version to fetch.' },
      { question: 'Does it work on iPhone?', answer: 'Yes. The downloader is browser-based, so it works on iOS Safari, Android Chrome, and desktop alike — no app install needed.' },
    ],
  },

  // ─────────────────── Video Platforms ───────────────────
  {
    slug: 'youtube-video-downloader',
    name: 'YouTube',
    domains: ['youtube.com', 'youtu.be', 'm.youtube.com', 'music.youtube.com'],
    category: 'video',
    tagline: 'Save YouTube videos from youtu.be and youtube.com links in every quality the video offers — up to 4K.',
    intro: [
      'YouTube is the largest video library ever built, and yet the platform still gives you nothing but streaming — pause your subscription and your offline queue disappears. This downloader reads the video page the way YouTube\'s own player does and saves the file itself, in any quality the uploader published, from 360p up to 4K and beyond.',
      'youtu.be short links, music.youtube.com audio URLs and regular watch pages all work. Age-restricted videos require an account to view, and members-only content requires a channel membership — those cannot be fetched without your personal login, which the tool never touches.',
    ],
    keywords: ['youtube video downloader', 'download youtube videos', 'youtu.be downloader', 'youtube to mp4', 'save youtube video 1080p', 'youtube 4k download'],
    faq: [
      { question: 'What resolutions can I download YouTube videos in?', answer: 'Every quality the uploader published — commonly 360p to 1080p, and up to 4K when available. The format list is built from the video itself, so you always pick from real, existing streams.' },
      { question: 'Can I save just the audio from a YouTube video?', answer: 'Yes. Music pages and regular videos both offer audio-only downloads (M4A, or MP3 through extraction), which is perfect for podcasts and playlists.' },
      { question: 'Why do age-restricted videos fail?', answer: 'YouTube requires you to sign in to watch those, and this tool never uses your account. A video that plays for a logged-out browser in any region will download; one that demands a login will not.' },
    ],
  },
  {
    slug: 'vimeo-downloader',
    name: 'Vimeo',
    domains: ['vimeo.com', 'player.vimeo.com'],
    category: 'video',
    tagline: 'Download public Vimeo videos in up to their original HD quality — the platform filmmakers actually upload to.',
    intro: [
      'Vimeo is where filmmakers and agencies put their best work, often in higher quality than mainstream video sites. But Vimeo\'s download button only appears to the video\'s owner — everyone else just streams. Paste a public vimeo.com link and the source file is saved at the best quality available for that video.',
      'Public videos and embedded player links (player.vimeo.com) both resolve. Videos gated behind a password or "private — only me" privacy setting are exactly that: private, and not downloadable by any public tool.',
    ],
    keywords: ['vimeo downloader', 'download vimeo videos', 'vimeo to mp4', 'save vimeo video', 'vimeo hd download', 'player.vimeo.com download'],
    faq: [
      { question: 'Can I download password-protected Vimeo videos?', answer: 'No. Password and privacy-restricted videos require Vimeo authentication, which a public downloader cannot provide. Only public and unlisted-embed videos are supported.' },
      { question: 'What quality are Vimeo downloads?', answer: 'Vimeo keeps high-bitrate originals, so public videos usually download at full HD or better — the same stream the player uses, without re-encoding.' },
      { question: 'Do embedded player links work?', answer: 'Yes, player.vimeo.com URLs found in page embeds resolve to the same video and download identically.' },
    ],
  },
  {
    slug: 'dailymotion-downloader',
    name: 'Dailymotion',
    domains: ['dailymotion.com', 'dai.ly'],
    category: 'video',
    tagline: 'Save Dailymotion videos from dai.ly short links and full URLs in the best available quality.',
    intro: [
      'Dailymotion hosts a deep catalog of news, sports and music videos, particularly for European audiences, and like every platform its player has no download control. Paste a dailymotion.com URL or a dai.ly short link and the video is saved as an MP4 at the highest quality the page offers.',
      'Playlists and single videos both work — each item is handled individually. Region-blocked videos behave the same way they do for a normal visitor: if the player refuses to play in your region, the download will too.',
    ],
    keywords: ['dailymotion downloader', 'download dailymotion videos', 'dai.ly download', 'dailymotion to mp4', 'save dailymotion video'],
    faq: [
      { question: 'Do dai.ly short links work?', answer: 'Yes — dai.ly is Dailymotion\'s official short domain, and the tool follows it to the full video page automatically.' },
      { question: 'Can I download several videos from a Dailymotion playlist?', answer: 'Each video needs its own link, so paste the playlist\'s individual video URLs one at a time. The tool handles each paste as a separate download.' },
      { question: 'Why is a region-locked video failing?', answer: 'Dailymotion serves some videos only in certain countries. The downloader fetches from the same server you stream from, so a geo-block applies to downloads exactly as it does to playback.' },
    ],
  },
  {
    slug: 'twitch-downloader',
    name: 'Twitch',
    domains: ['twitch.tv', 'clips.twitch.tv'],
    category: 'video',
    tagline: 'Save Twitch clips and public VODs from clips.twitch.tv and twitch.tv links.',
    intro: [
      'Twitch clips are some of the most shared moments on the internet, yet clips.twitch.tv gives you only a 1080p stream and no save option. Paste a clip link and the clip is downloaded as an MP4 exactly as it plays on the site.',
      'Public channel VODs (past broadcasts) work too, though subscriber-only VODs are behind Twitch authentication and stay out of reach. Note that Twitch deletes VODs after their retention window — downloading is also a good way to keep something before it vanishes.',
    ],
    keywords: ['twitch clip downloader', 'download twitch clips', 'twitch vod downloader', 'save twitch clips', 'twitch to mp4', 'clips.twitch.tv download'],
    faq: [
      { question: 'Can I download Twitch VODs or only clips?', answer: 'Both — public past broadcasts and clips from clips.twitch.tv. Subscriber-only VODs require your Twitch login and are not supported.' },
      { question: 'How long do VOD downloads stay possible?', answer: 'As long as Twitch keeps the VOD online — typically 14 days for regular accounts and 60 days for partners and affiliates. Once Twitch deletes it, nothing can fetch it.' },
      { question: 'Are clips saved with the streamer\'s overlay?', answer: 'The clip is saved exactly as Twitch renders it for playback — extensions and overlays that are part of the broadcast are part of the file.' },
    ],
  },
  {
    slug: 'bilibili-downloader',
    name: 'Bilibili',
    domains: ['bilibili.com', 'b23.tv', 'bilibili.tv'],
    category: 'video',
    tagline: 'Download Bilibili videos — anime, gaming, knowledge content — from b23.tv and bilibili.com links.',
    intro: [
      'Bilibili is China\'s answer to YouTube, with an unmatched catalog of anime, gaming and educational video. Its player streams in segmented chunks with no download option, which makes keeping a video nearly impossible from inside the app. Paste a bilibili.com link or a b23.tv short link here and the full video is saved as MP4.',
      'Both the mainland bilibili.com and international bilibili.tv domains resolve, along with the b23.tv share shortener. Premium (大会员) videos require a Bilibili subscription login and are not supported.',
    ],
    keywords: ['bilibili downloader', 'download bilibili videos', 'b23.tv downloader', 'bilibili to mp4', 'save bilibili video', 'bilibili.tv download'],
    faq: [
      { question: 'Do b23.tv short links work?', answer: 'Yes. b23.tv is Bilibili\'s official share shortener and is followed automatically to the real video page.' },
      { question: 'Can I download Bilibili premium (大会员) videos?', answer: 'No. Premium content requires an active Bilibili membership session, which a public downloader cannot supply. Free videos download without restriction.' },
      { question: 'Does it handle multi-part videos (分P)?', answer: 'Paste the link of the specific part you want — Bilibili\'s multi-part videos expose each part as its own page, and each downloads individually.' },
    ],
  },
  {
    slug: 'rumble-downloader',
    name: 'Rumble',
    domains: ['rumble.com'],
    category: 'video',
    tagline: 'Save Rumble videos in full quality from rumble.com links as standard MP4 files.',
    intro: [
      'Rumble has grown into a major independent video platform, and its library of creator uploads plays entirely inside its own player. Paste a rumble.com video link and the underlying MP4 stream is saved directly — no third-party player, no screen capture.',
      'Public videos download at the best quality Rumble serves. Livestream replays become downloadable once the stream ends and the replay is processed, exactly when the replay appears on the site itself.',
    ],
    keywords: ['rumble downloader', 'download rumble videos', 'rumble to mp4', 'save rumble video', 'rumble.com downloader'],
    faq: [
      { question: 'Can I download a Rumble livestream while it is live?', answer: 'No — while the stream is live there is no finished file to fetch. Once the broadcast ends and Rumble publishes the replay, that replay downloads normally.' },
      { question: 'What format are Rumble downloads?', answer: 'MP4 at the best quality Rumble serves for the video, with the original bitrate preserved rather than re-encoded.' },
      { question: 'Do rumble.com embed links work?', answer: 'Yes, embed URLs resolve to the underlying video page and download the same file.' },
    ],
  },
  {
    slug: 'odysee-downloader',
    name: 'Odysee',
    domains: ['odysee.com'],
    category: 'video',
    tagline: 'Download videos from Odysee — the LBRY-based creator platform — in their original published quality.',
    intro: [
      'Odysee stores creator uploads on the LBRY network, which means the files behind every video are real, addressable content rather than locked player streams. Paste an odysee.com link and the original published file is saved — often at higher quality than the player defaults to.',
      'Public videos and channel content download freely. Private publishes and membership-gated content follow Odysee\'s own access rules and are not anonymously fetchable.',
    ],
    keywords: ['odysee downloader', 'download odysee videos', 'odysee to mp4', 'lbry video download', 'save odysee videos'],
    faq: [
      { question: 'What quality are Odysee downloads?', answer: 'Odysee serves the original file creators uploaded, so downloads usually match the source quality — often better than what the player streams by default.' },
      { question: 'Do Odysee live stream replays download?', answer: 'Yes, once a live stream ends and Odysee publishes the replay, the replay downloads like any other video on the platform.' },
      { question: 'Is there any content Odysee cannot provide?', answer: 'Anything behind a claim-supporters paywall or membership restriction needs authentication, so those links cannot be fetched anonymously.' },
    ],
  },
  {
    slug: 'niconico-downloader',
    name: 'Niconico',
    domains: ['nicovideo.jp', 'nico.ms'],
    category: 'video',
    tagline: 'Save Niconico (nicovideo.jp) videos — Japan\'s iconic Danmaku video platform — as MP4 files.',
    intro: [
      'Niconico (ニコニコ動画) is Japan\'s beloved video platform where scrolling comments (Danmaku) fly across the screen. Its player streams everything with no download path, which is rough when you want to keep a MAD clip or a favorite upload. Paste a nicovideo.jp URL — or the nico.ms short form — and the video file is saved directly.',
      'Public videos download cleanly. Videos restricted by the uploader to logged-in or premium members require a Niconico account and are outside the tool\'s reach.',
    ],
    keywords: ['niconico downloader', 'download nicovideo', 'nicovideo.jp download', 'nico.ms downloader', 'niconico to mp4'],
    faq: [
      { question: 'Do nico.ms short links work?', answer: 'Yes — nico.ms is Niconico\'s official short-link domain and resolves to the same video as the full nicovideo.jp URL.' },
      { question: 'Are the scrolling comments (Danmaku) saved in the video?', answer: 'No. Comments are overlaid live by the Niconico player and are not part of the video file — the download is the clean video without comment overlay.' },
      { question: 'Can premium-only videos download?', answer: 'No. Premium Niconico videos need an authenticated paid session. Public, freely watchable videos are supported.' },
    ],
  },
  {
    slug: 'youku-downloader',
    name: 'Youku',
    domains: ['youku.com', 'v.youku.com'],
    category: 'video',
    tagline: 'Save Youku videos from youku.com links — China\'s long-form video platform — as MP4 files.',
    intro: [
      'Youku is one of China\'s biggest long-form video platforms, hosting everything from TV clips to original shows. Its player delivers segmented streams with no download affordance, so pasting the youku.com link here is the practical way to keep a video for offline use.',
      'Free, publicly playable videos download in the best quality Youku serves. VIP (会员) shows are subscription-gated and require a logged-in Youku account, which the tool never requests.',
    ],
    keywords: ['youku downloader', 'download youku videos', 'youku to mp4', 'v.youku.com download', 'save youku video'],
    faq: [
      { question: 'Can I download Youku VIP shows?', answer: 'No. VIP content requires a paid Youku membership session. Only free, publicly playable videos are supported.' },
      { question: 'What does the video quality depend on?', answer: 'On what Youku serves for that video — the downloader picks the highest quality stream available to a normal logged-out visitor.' },
      { question: 'Do v.youku.com links work?', answer: 'Yes, v.youku.com video pages resolve the same as regular youku.com URLs.' },
    ],
  },
  {
    slug: 'rutube-downloader',
    name: 'RUTUBE',
    domains: ['rutube.ru'],
    category: 'video',
    tagline: 'Download RUTUBE videos — Russia\'s leading video portal — in the quality the player streams.',
    intro: [
      'RUTUBE hosts a vast catalog of Russian TV clips, shows and creator content, all streamed through its own player with no save option. Paste a rutube.ru link and the video stream behind the player is saved as a standard MP4.',
      'Public videos work directly. Videos restricted by region or by the uploader\'s privacy settings follow the same rules a logged-out browser faces, so if playback is blocked in your region, the download will be too.',
    ],
    keywords: ['rutube downloader', 'download rutube videos', 'rutube to mp4', 'rutube.ru download', 'save rutube video'],
    faq: [
      { question: 'Are region-locked RUTUBE videos downloadable?', answer: 'The downloader fetches from the same servers your browser streams from, so a video that refuses to play in your region will refuse to download too.' },
      { question: 'What format are RUTUBE downloads?', answer: 'MP4 at the best quality RUTUBE serves for that video, with no re-encoding applied.' },
      { question: 'Can I download just the audio from a RUTUBE music video?', answer: 'Yes — audio-only formats (MP3/M4A) are offered for every video that has an audio track.' },
    ],
  },
  {
    slug: 'naver-tv-downloader',
    name: 'Naver TV',
    domains: ['tv.naver.com'],
    category: 'video',
    tagline: 'Save Naver TV clips and broadcasts from tv.naver.com links as clean MP4 files.',
    intro: [
      'Naver TV is Korea\'s go-to platform for broadcast clips, K-pop moments and web shows. The player streams with segmented chunks and offers nothing to save with. Paste a tv.naver.com link and the clip is saved as a normal MP4 file at the quality the player uses.',
      'Public clips and streaming pages both work. Naver content requiring a Korean account login — private uploads, some broadcaster content — cannot be fetched anonymously.',
    ],
    keywords: ['naver tv downloader', 'download naver tv videos', 'tv.naver.com download', 'naver to mp4', 'save naver clips'],
    faq: [
      { question: 'Does regular Naver (naver.com) video work too?', answer: 'tv.naver.com links are the video platform and are the right thing to paste. Embedded players on other Naver pages usually link back to tv.naver.com, which downloads fine.' },
      { question: 'Why does a broadcast clip fail?', answer: 'Some Korean broadcast clips are restricted to viewers with a Korean Naver account or by region. Anything the logged-out player blocks, the downloader cannot fetch either.' },
      { question: 'Are subtitles saved with the video?', answer: 'Subtitles on Naver TV are delivered as a separate text layer by the player, not baked into the video file — downloads contain the video and audio only.' },
    ],
  },
  {
    slug: '9gag-video-downloader',
    name: '9GAG',
    domains: ['9gag.com'],
    category: 'video',
    tagline: 'Download 9GAG videos and GIF posts as MP4 files that play anywhere.',
    intro: [
      '9GAG\'s video posts autoplay inside the feed with no download control, and its "GIFs" are actually muted MP4 videos like on every modern platform. Paste a 9gag.com post link and the media file behind the post is saved directly.',
      'Public posts — video memes, GIFs, photo posts with video — all resolve. The tool detects whether the post contains a real video stream and saves it without any re-encoding.',
    ],
    keywords: ['9gag downloader', 'download 9gag videos', '9gag gif download', '9gag to mp4', 'save 9gag video'],
    faq: [
      { question: 'Are 9GAG GIFs actually videos?', answer: 'Yes — modern "GIFs" on 9GAG are MP4 files without sound, so they download as small, high-quality videos instead of huge animated image files.' },
      { question: 'Can I download image posts?', answer: 'This tool handles video media. Plain photo posts are easier saved by long-pressing the image directly in your browser.' },
      { question: 'Does the sound work on 9GAG video downloads?', answer: 'Video posts with audio download with their sound intact; muted GIF-style posts are silent because the source file has no audio track.' },
    ],
  },
  {
    slug: 'imgur-downloader',
    name: 'Imgur',
    domains: ['imgur.com', 'i.imgur.com'],
    category: 'video',
    tagline: 'Save Imgur video posts (MP4 "GIFV") without the slow gallery interface.',
    intro: [
      'Imgur converts uploaded GIFs into MP4 "GIFV" videos for speed, but grabbing the actual file from the site is oddly fiddly. Paste an imgur.com post link and the underlying MP4 or image media is saved straight to your device.',
      'Direct i.imgur.com media links work as well. Deleted posts and gallery items removed by moderators obviously cannot be fetched — the file has to exist on Imgur\'s servers first.',
    ],
    keywords: ['imgur downloader', 'download imgur videos', 'imgur gifv download', 'imgur to mp4', 'save imgur media'],
    faq: [
      { question: 'Why do Imgur GIFs download as MP4?', answer: 'Imgur automatically converts GIF uploads to MP4 (GIFV) because video files are far smaller. The MP4 plays identically and works in every editor.' },
      { question: 'Do direct i.imgur.com links work?', answer: 'Yes — direct media URLs and gallery post pages both resolve to the same underlying file.' },
      { question: 'What if the post was deleted?', answer: 'Once Imgur removes a post, the file no longer exists on their servers and nothing can download it. Only currently hosted media works.' },
    ],
  },
  {
    slug: 'streamable-downloader',
    name: 'Streamable',
    domains: ['streamable.com'],
    category: 'video',
    tagline: 'Download Streamable-hosted videos in full quality — the hosting platform behind countless embeds.',
    intro: [
      'Streamable is a popular video host for forum posts, blog embeds and game highlights, and its clean player famously offers a download link buried two menus deep — when it offers one at all. Paste a streamable.com link and the video saves directly at the source quality.',
      'Both page links and direct video IDs work. Videos deleted by their uploader are gone from Streamable\'s storage and cannot be fetched.',
    ],
    keywords: ['streamable downloader', 'download streamable videos', 'streamable to mp4', 'save streamable video', 'streamable.com download'],
    faq: [
      { question: 'Are Streamable downloads the original quality?', answer: 'Yes — Streamable keeps high-quality sources, and the downloader grabs the stream the player uses without re-encoding.' },
      { question: 'Can I download a Streamable video embedded on another site?', answer: 'Find the streamable.com URL inside the embed (usually in the iframe source) and paste that here — it downloads exactly like a direct link.' },
      { question: 'Do private Streamable videos work?', answer: 'Videos set to private are served only to people with the owner\'s permissions, so they cannot be fetched publicly.' },
    ],
  },
  {
    slug: 'loom-downloader',
    name: 'Loom',
    domains: ['loom.com'],
    category: 'video',
    tagline: 'Save Loom recordings you have a share link for — screen captures, walkthroughs and async updates.',
    intro: [
      'Loom is the workplace standard for async video — product demos, bug reports, onboarding walkthroughs. Its player makes viewers jump through hoops to download a recording they were explicitly sent. Paste a public loom.com share link and the recording saves as MP4.',
      'This works for recordings shared with a public link. Workspace-restricted videos (shared "only with my team") require your company SSO login and stay out of scope — the tool never touches authentication.',
    ],
    keywords: ['loom downloader', 'download loom video', 'loom to mp4', 'save loom recording', 'loom.com download'],
    faq: [
      { question: 'Can I download any Loom recording?', answer: 'Any recording shared with a public link, yes. Recordings restricted to a workspace require SSO login and are not supported.' },
      { question: 'Why would I download a Loom instead of watching it there?', answer: 'Recordings get deleted when accounts change jobs or plans expire. Keeping an MP4 copy protects training material and documentation you depend on.' },
      { question: 'Is the webcam bubble included in the file?', answer: 'Yes — Loom composites the webcam overlay into the video stream, so the downloaded MP4 looks exactly like the player view.' },
    ],
  },
  {
    slug: 'internet-archive-downloader',
    name: 'Internet Archive',
    domains: ['archive.org'],
    category: 'video',
    tagline: 'Save public-domain films, news broadcasts and archived TV from archive.org without the slow web interface.',
    intro: [
      'The Internet Archive preserves an enormous range of video — public-domain films, archived news, old TV broadcasts — and all of it is freely licensed to keep. The site itself is famously slow, so downloading a full film through the web UI can take longer than watching it. Paste an archive.org details link and the file downloads at full speed.',
      'Every publicly listed item works, including multi-file items where you can pick the exact encoding. Since the Archive exists to preserve and share, this is one case where downloading is unambiguously what the platform wants you to do.',
    ],
    keywords: ['archive.org downloader', 'download archive.org videos', 'internet archive download', 'archive.org to mp4', 'save archive.org video'],
    faq: [
      { question: 'Is downloading from the Internet Archive allowed?', answer: 'Yes — the Archive is built on preservation and access. Public-domain and freely licensed items are explicitly there to be downloaded.' },
      { question: 'Why download instead of using the site directly?', answer: 'Speed and reliability. The Archive\'s web interface is famously slow; the downloader fetches the same files with a faster transfer path.' },
      { question: 'Can I pick a specific file from a multi-file item?', answer: 'Yes — items with several encodings expose each file, so you can choose the exact format and size you want.' },
    ],
  },
  {
    slug: 'coub-downloader',
    name: 'Coub',
    domains: ['coub.com'],
    category: 'video',
    tagline: 'Download Coub loops — short, looped video remixes — as seamless MP4 files.',
    intro: [
      'Coub specializes in short looped videos — remixes, highlights, meme edits that loop perfectly. The looping happens in the player, and grabbing the underlying file is not something the interface supports. Paste a coub.com link and the loop is saved as an MP4 that loops just as smoothly.',
      'Public coubs download with their audio. Channel-restricted and deleted coubs follow the platform\'s own visibility rules.',
    ],
    keywords: ['coub downloader', 'download coub videos', 'coub to mp4', 'save coub loops', 'coub.com download'],
    faq: [
      { question: 'Do coub loops repeat seamlessly in the saved file?', answer: 'Yes — the loop points are baked into the video edit itself, so the MP4 loops naturally in any player, not just on Coub.' },
      { question: 'Is the audio saved with the loop?', answer: 'Public coubs download with their audio track. Some coubs are created silent, and those download silent because there is no audio stream.' },
      { question: 'Can I download from a Coub channel in bulk?', answer: 'Each coub has its own link, so paste them individually. There is no channel-wide batch mode.' },
    ],
  },

  // ─────────────────── Music & Audio ───────────────────
  {
    slug: 'soundcloud-downloader',
    name: 'SoundCloud',
    domains: ['soundcloud.com', 'snd.sc', 'on.soundcloud.com'],
    category: 'music',
    tagline: 'Save SoundCloud tracks and sets in the original audio quality — including files the app never lets you keep.',
    intro: [
      'SoundCloud is where producers, podcasters and independent artists publish first, and much of that audio exists nowhere else. Free accounts can only "like" a track; keeping it means the download button the artist may or may not have enabled. Paste a soundcloud.com track link — or the on.soundcloud.com short form — and the audio saves in the original format the platform serves.',
      'Full sets (playlists) resolve track by track, so paste individual track links for the cleanest results. Go+ gated streams and tracks behind a login are not anonymously fetchable, but every freely playable public track works.',
    ],
    keywords: ['soundcloud downloader', 'download soundcloud tracks', 'soundcloud to mp3', 'save soundcloud songs', 'on.soundcloud.com download', 'soundcloud mp4'],
    faq: [
      { question: 'What format are SoundCloud downloads?', answer: 'The original stream format SoundCloud serves — commonly MP3 or Opus — with no re-encoding. You can also request an MP3 conversion for compatibility.' },
      { question: 'Do on.soundcloud.com short links work?', answer: 'Yes, that is SoundCloud\'s current share-link format and it resolves automatically to the full track page.' },
      { question: 'Can I download a whole playlist at once?', answer: 'Paste the links of individual tracks — each downloads separately with its own artwork and metadata. The set page itself does not trigger a bulk download.' },
    ],
  },
  {
    slug: 'bandcamp-downloader',
    name: 'Bandcamp',
    domains: ['bandcamp.com'],
    category: 'music',
    tagline: 'Save Bandcamp tracks and free releases in the quality Bandcamp actually encodes — often FLAC.',
    intro: [
      'Bandcamp is the indie music economy\'s home — and a great deal of its catalog is streaming-only unless you buy. For free name-your-price releases and public previews, pasting the bandcamp.com link saves the audio in the format Bandcamp hosts, which is frequently better than MP3.',
      'Paid albums and tracks remain paid: they download only if the artist made them free or streaming-previewable. Buying music you love on Bandcamp directly is still the best way to support artists — this tool is for keeping the free material accessible offline.',
    ],
    keywords: ['bandcamp downloader', 'download bandcamp tracks', 'bandcamp to mp3', 'save bandcamp music', 'bandcamp flac download'],
    faq: [
      { question: 'Can I download paid Bandcamp albums?', answer: 'No — paid releases require a purchase. The tool handles free and name-your-price releases and public streaming previews only.' },
      { question: 'What format does Bandcamp audio come in?', answer: 'Whatever Bandcamp hosts for that release — often MP3 320, sometimes FLAC. The downloader saves the served format without re-encoding.' },
      { question: 'Is downloading free Bandcamp releases fair to artists?', answer: 'For name-your-price releases, artists choose to make them free. If you love the album, buying it on Bandcamp sends the money straight to the artist — the download is for offline convenience.' },
    ],
  },
  {
    slug: 'mixcloud-downloader',
    name: 'Mixcloud',
    domains: ['mixcloud.com'],
    category: 'music',
    tagline: 'Save DJ sets, radio shows and podcasts from Mixcloud as complete audio files.',
    intro: [
      'Mixcloud hosts hour-long DJ sets and radio shows that YouTube-style platforms cannot legally carry, and it streams them without any download option. Paste a mixcloud.com link and the full set — however long — saves as one continuous audio file.',
      'Public uploads work in full. Because Mixcloud\'s licensing model is built around on-demand streaming, premium/creator-subscription shows are gated and not anonymously fetchable.',
    ],
    keywords: ['mixcloud downloader', 'download mixcloud sets', 'mixcloud to mp3', 'save mixcloud dj sets', 'mixcloud audio download'],
    faq: [
      { question: 'Do hour-long DJ sets download in full?', answer: 'Yes — the entire upload saves as one file, whatever its length, exactly as the player streams it.' },
      { question: 'What about premium or subscriber-only shows?', answer: 'Shows behind Mixcloud\'s creator subscription need an authenticated listener account, so those cannot be fetched. Public uploads are fine.' },
      { question: 'Which audio format will I get?', answer: 'The stream format Mixcloud serves, without re-encoding — with optional MP3 conversion if you need maximum compatibility.' },
    ],
  },

  // ─────────────────── Cloud Storage ───────────────────
  {
    slug: 'terabox-video-downloader',
    name: 'Terabox',
    domains: ['terabox.com', '1024terabox.com', 'teraboxapp.com', '4funbox.com', 'mirrobox.com', 'nephobox.com', 'freeterabox.com', 'momerybox.com', 'tibibox.com', '1024tera.com'],
    category: 'cloud',
    tagline: 'Save videos from Terabox share links (s/ links) without the app, the ads or the slow download queue.',
    intro: [
      'Terabox is the cloud drive behind countless shared video links floating around Telegram and WhatsApp — and opening one means ads, app-install nags, and a download queue that crawls. Paste any public Terabox share link (1024terabox.com, teraboxapp.com, 4funbox.com and the rest of the family) and the video saves directly, skipping the ad wall.',
      'The tool reads the share page the way a browser does, so links that play for a logged-out visitor work, and it automatically follows the many Terabox mirror domains. Password-protected shares require the password owner\'s credentials and are not supported.',
    ],
    keywords: ['terabox downloader', 'terabox video download', '1024terabox downloader', 'terabox link download', 'terabox to mp4', 'teraboxapp downloader', '4funbox downloader'],
    faq: [
      { question: 'Which Terabox domains work?', answer: 'All the common ones — terabox.com, 1024terabox.com, teraboxapp.com, 4funbox.com, mirrobox.com, nephobox.com, freeterabox.com, momerybox.com and tibibox.com. They are all the same service under different brand domains.' },
      { question: 'Why does Terabox make downloading so hard normally?', answer: 'Free Terabox accounts face download speed caps, ads and app-install prompts on every share page. This tool reads the public share page server-side and hands you the file directly, skipping those gates.' },
      { question: 'Can I download password-protected Terabox shares?', answer: 'No. A share that requires its own password needs whoever created it to hand over both the link and the password — that is between the sharer and you, not something a downloader can or should bypass.' },
    ],
  },
]

// ── helpers ──
export function getDownloaderSiteBySlug(slug: string): DownloaderSite | undefined {
  return downloaderSites.find((s) => s.slug === slug)
}

export function getDownloaderSitesByCategory(category: DownloaderCategory): DownloaderSite[] {
  return downloaderSites.filter((s) => s.category === category)
}

const NOUN: Record<DownloaderCategory, string> = {
  social: 'Video',
  video: 'Video',
  music: 'Audio',
  cloud: 'Video',
}

/**
 * Map a DownloaderSite into the shared ToolSEO shape so the existing
 * ToolLandingPage renderer (hero, features, how-it-works, FAQ, JSON-LD)
 * can be reused for downloader pages.
 */
export function toToolSEO(site: DownloaderSite): ToolSEO {
  const noun = NOUN[site.category]
  const isMusic = site.category === 'music'
  const domains = site.domains.slice(0, 3).join(', ')
  const extraDomains = site.domains.length > 3 ? ` and ${site.domains.length - 3} more` : ''

  return {
    slug: site.slug,
    viewId: 'universal-downloader',
    title: `${site.name} ${noun} Downloader`,
    metaTitle: `Free ${site.name} ${noun} Downloader — Save ${site.name} ${isMusic ? 'Audio' : 'Videos'} in ${isMusic ? 'Original Quality' : 'HD'}`,
    metaDescription: `Download ${site.name} ${isMusic ? 'audio' : 'videos'} for free. Paste any public ${site.name} link (${domains}${extraDomains}) and save ${isMusic ? 'tracks' : 'clips'} in the best available quality. No app, no signup, no watermark added.`,
    keywords: site.keywords,
    h1: `${site.name} ${noun} Downloader — Free & Fast`,
    subtitle: site.tagline,
    icon: 'Download',
    color: '#2563EB',
    body: site.intro,
    features: [
      {
        title: 'Original Quality, No Re-encoding',
        desc: `The file you get is the same stream ${site.name} serves to its own player — best available quality, nothing re-compressed.`,
      },
      {
        title: isMusic ? 'Audio-Only Formats' : 'MP4, WebM & Audio Extraction',
        desc: isMusic
          ? 'Save the audio exactly as hosted, with optional MP3/M4A conversion for any device.'
          : 'Pick a video format or pull just the audio track as MP3/M4A before you download.',
      },
      {
        title: 'Works In Your Browser',
        desc: 'No app install, no account, no signup — paste the link on any phone, tablet or desktop and download directly.',
      },
      {
        title: `All ${site.name} Link Types`,
        desc: `Full URLs, share shorteners and mirror domains all resolve automatically — ${domains}${extraDomains}.`,
      },
    ],
    howItWorks: [
      { step: 1, title: `Copy the ${site.name} link`, desc: `Open the ${isMusic ? 'track' : 'video'} on ${site.name} and copy its share link from the share menu or address bar.` },
      { step: 2, title: 'Paste it into the downloader', desc: 'The link is validated and the available formats and qualities are detected automatically.' },
      { step: 3, title: 'Choose a format & download', desc: `Pick your format and the ${isMusic ? 'audio' : 'file'} saves straight to your device — no watermarks or logos added.` },
    ],
    faq: [
      ...site.faq,
      {
        question: 'Can I download private or login-only content?',
        answer: `No. The downloader reads ${site.name} exactly like a logged-out visitor, so only publicly accessible ${isMusic ? 'tracks' : 'content'} works. It never asks for your ${site.name} password — and should never need it.`,
      },
      {
        question: 'Is the downloader free to use?',
        answer: 'Yes, completely free with no signup, no per-download limits beyond fair use, and no watermark added to your files.',
      },
    ],
  }
}
