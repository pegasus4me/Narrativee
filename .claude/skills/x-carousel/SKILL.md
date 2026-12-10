---
name: x-carousel
description: Make an X (Twitter) carousel for Narrativee on a creative strategy theme. Writes the slides and the post copy, grounds every number in real Ad Library data, and renders 1080x1350 PNGs in Narrativee's brand. Use when the user asks for X content, a carousel, slides, visual posts or "assets for X" about creative strategy, Meta ads, angles, hooks or competitor research.
---

# X carousel

One carousel = one idea a performance marketer can use tomorrow, proven with something real, ending on a keyword to comment. The reader is whoever picks the next Meta creative test at a DTC brand spending $6–20k a month on Meta.

X shows **4 images per post**, so a carousel is 4 slides: cover, 2 middle slides, CTA. For a longer idea, make a thread: the first post carries 4 slides, the first reply carries up to 4 more.

## Steps

1. **Pick the theme.** Use the user's, or pick one from `references/themes.md` that hasn't been posted yet (look in `marketing/x/` for earlier carousels). Say which one in one line.
2. **Get the proof.** Each theme lists where its evidence comes from. Pull it now, don't invent it:
   - competitor ads: the `narrativee` MCP (`find_competitor`, `competitor_winners`, `view_creatives`); if it needs sign-in, tell the user to run `/mcp`, and meanwhile use treg's Ad Library endpoints;
   - customer comments, reviews, Reddit: treg (`catalog_search` "tiktok comments", "amazon reviews", "reddit search").
   Every number on a slide must come from data read in this session, and keep each one's source (ad link, call) in `notes.md`. A principle with no number is fine; an invented stat is not.
3. **Write the slides** in `marketing/x/<YYYY-MM-DD>-<slug>/carousel.json` (format in `scripts/render.py`):
   - **cover**: the hook. A claim that surprises, under 10 words, one or two words in `*pink*`. No question hooks, no "thread 🧵".
   - **middle**: one idea per slide, a title under 8 words and a body under 30. Prefer a `stat` slide for the strongest number.
   - **cta**: what they get + the keyword, e.g. "Want the 3 ads your competitor keeps paying for?" + `WINNERS`.
   - Brands stay anonymous ("a big DTC pet brand") unless the user says to name them. Use an `image` slide with a real ad only when the brand is named and the user agreed.
4. **Render**: `python3 .claude/skills/x-carousel/scripts/render.py marketing/x/<folder>/carousel.json`. Open every PNG and check: nothing cut off, text readable on a phone, the pink words are the ones that matter. Fix the JSON and re-render until clean.
5. **Write the post** in `post.txt`: under 270 characters (free X allows 280; emoji count double), lowercase casual voice, the insight in the first line, the keyword last: "comment KEYWORD and i'll send it". Never offer something the user can't deliver: the keyword must point to a real skill, report or reply they can send.
6. **Hand over**: show the slides to the user (SendUserFile), paste `post.txt`, and say what the keyword delivers and what the user has to send people who comment.

## Voice

- Talk about the problem and the method (what to test next on Meta and why: competitors' winning ads crossed with what customers say), never list Narrativee app features.
- Plain words, no jargon stacks ("leverage", "unlock", "game-changer"), no hype.
- One idea per slide. If a slide needs two sentences to make sense, split it or cut it.
