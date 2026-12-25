---
title: "Adding full-text search to my Astro blog with Pagefind"
date: "2026-03-21T16:00:00+09:00"
draft: false
tags: [Astro, Pagefind, React, Full-text search]
description: "How I set up astro-pagefind, and how I built a custom search UI directly on the Pagefind API instead of using Pagefind UI."
---

I added full-text search to my Astro blog with Pagefind.

This post covers the following.

- How to add Pagefind to an Astro app with astro-pagefind
- How to build a custom search UI on the API, without Pagefind UI
- How I implemented a `⌘K` command palette for search

## Environment

| Package | Version |
|-----------|----------|
| Astro | 5.16.x |
| astro-pagefind | 1.8.x |
| React | 19.x |

## Background

My blog already had a search page, but I had thrown it together and left it at that. The blog doubles as my portfolio, so I wanted to do search properly too, and I reworked both its features and its design.

This post is a write-up of how that went.

## What is Pagefind?

Here's the official site.

<https://pagefind.app/>

Pagefind is a full-text search library for static sites, written in Rust.
What sets it apart is that it **crawls your HTML at build time and generates an index**.

It's developed by [CloudCannon](https://cloudcannon.com/), a company that offers a CMS for static sites. Its GitHub repository is also updated regularly.

The official site describes it like this.

> Pagefind is a fully static search library that aims to perform well on large sites, while using as little of your users' bandwidth as possible, and without hosting any infrastructure.

According to the official site, the network payload stays under 300 KB even for a 10,000-page site, and that includes the Pagefind library itself.[^1]


## Why I chose Pagefind

There are several ways to add full-text search to a static site.

| Library / service | Approach | Characteristics |
|--------------|---------------|----------------------------------|
| Algolia | External SaaS | Feature-rich, but ties you to an external service[^5] |
| Fuse.js | Client-side | The client has to load the data for every post[^6] |
| Lunr.js | Client-side | You can build the index in advance, but the client has to load all of it[^7] |
| **Pagefind** | **Generated at build time** | **Crawls the HTML at build time and generates an index**[^8] |

I went with Pagefind for these reasons.

- It doesn't depend on an external service the way Algolia does, and there's no server to host
- The client doesn't have to load the data for every post, so it's lighter than Fuse.js or Lunr.js
- The index is generated at build time, so the initial load on the client doesn't get heavier as the number of posts grows

### An aside: how popular is Pagefind?

Pagefind was released in 2022, so it's newer than the other libraries I compared above.
On [npmcharts](https://npmcharts.com/compare/pagefind,fuse.js,lunr,algoliasearch), its downloads are still well behind those of Fuse.js and Lunr.js, but it has more than 5,000 GitHub stars, and my impression is that it's growing.

## Setting up astro-pagefind

To add Pagefind to Astro, I use an integration called astro-pagefind. There are really only two things to do. Here's the GitHub repository.

<https://github.com/shishkin/astro-pagefind>

### 1. Install the package

Install it with your package manager. I used pnpm.

```bash
# npm
npm install astro-pagefind

# pnpm
pnpm add astro-pagefind
```

### 2. Add the integration to astro.config.mjs

```javascript
import pagefind from "astro-pagefind";

export default defineConfig({
  integrations: [react(), sitemap(), pagefind()],
});
```

That's all it takes for the Pagefind index to be generated automatically at build time. You don't need to pass any options to `pagefind()`, either. When you run the build, files such as `pagefind.js` are written to `dist/pagefind/`.

> [!note] Search on the dev server needs a build
> Pagefind creates its index by crawling the built HTML. Once you've run `pnpm build`, search works on the dev server too, using that index. You need to run the build the first time, and again after you add posts.

### 3. Show the search UI

astro-pagefind also comes with a default UI component.

```astro
---
import Search from "astro-pagefind/components/Search";
---

<Search id="search" className="pagefind-ui" uiOptions={{ showImages: false }} />
```

Just placing this component gives you a search form based on Pagefind UI. My blog used this approach at first, too.

## From Pagefind UI to a custom UI

### Why I switched

Pagefind UI is built with Svelte internally[^2] and has its own scoped CSS. My blog's design system is built with Tailwind CSS and CSS variables, so I ran into a problem: **Pagefind UI didn't fit into my existing design system as it was**.

Specifically:

- Its font sizes and padding don't match the design tokens used across the site
- Fixing that by overriding the CSS takes selectors that depend on Pagefind UI's internal structure

Here's the search page with Pagefind UI, and then after I switched to a custom UI. The screenshots in this post show the Japanese version of the site.

![The search page with Pagefind UI](/images/posts/astro-pagefind-search/search-pagefind-ui.png)
*Before: the default Pagefind UI component*

![The search page with the custom UI](/images/posts/astro-pagefind-search/search-custom-ui.png)
*After: a custom UI built on the Pagefind API*

I figured that building the UI myself would give me more freedom over the design than customizing it with CSS overrides, and would end up being simpler.

So I decided to build my own UI directly on the Pagefind API.

### How Pagefind UI and the Pagefind API differ

There are two ways to use Pagefind.

|              | Pagefind UI (`pagefind-ui.js`) | Pagefind API (`pagefind.js`) |
|--------------|--------------------------------|------------------------------|
| **What you get** | A complete UI with a search form and results | The search API only |
| **Customization** | Adjustments through UI options | Completely up to you |
| **CSS** | Comes with Svelte scoped CSS | None |
| **Good for** | Adding search quickly | Matching your design system |

## Building a SearchBox with the Pagefind API

The Pagefind API has a simple interface: you `import` it and call `search()`.

Pagefind's `.js` files are generated after the build, so you load them with a dynamic `import()` instead of a regular `import` statement.

```typescript
// Load Pagefind (use a dynamic import, because the file is generated after the build)
const pagefindPath = "/pagefind/pagefind.js";
const pf = await import(/* @vite-ignore */ pagefindPath);
await pf.init();

// Run a search
const response = await pf.search("astro");

// Get the data for each result (loaded lazily)
const data = await response.results[0].data();
console.log(data.url);        // "/posts/astro/..."
console.log(data.meta.title); // "Post title"
console.log(data.excerpt);    // "...the search keyword, <mark>highlighted</mark>..."
```

Each result from `search()` has a function called `data()`, and the detailed data isn't fetched until you call it. Even when there are a lot of results, you only have to call `data()` for the ones you show.

You can implement search with just `search()` and `data()`, so I found it a pretty simple API.

### Implementing the SearchBox component

Using this, I made a React component for the `/search` page. The official Pagefind documentation also recommends loading it with a dynamic import.[^3]

```tsx
export function SearchBox() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const pagefindRef = useRef<Pagefind | null>(null);
  const allResultsRef = useRef<PagefindResult[]>([]);

  // Run a search: call data() for the first 5 results only
  const performSearch = useCallback(async (pf: Pagefind, searchQuery: string) => {
    const response = await pf.search(searchQuery);
    allResultsRef.current = response.results;

    const loaded = await Promise.all(
      response.results.slice(0, 5).map((r) => r.data()),
    );
    setResults(loaded.map((d) => ({
      url: d.url,
      title: d.meta.title,
      excerpt: d.excerpt,
    })));
  }, []);

  // Initialization: load Pagefind and restore the search query from the URL parameter
  useEffect(() => {
    async function loadPagefind() {
      try {
        const pagefindPath = "/pagefind/pagefind.js";
        const pf = await import(/* @vite-ignore */ pagefindPath);
        await pf.init();
        pagefindRef.current = pf;

        // Make it possible to search directly with ?q=keyword
        const params = new URLSearchParams(window.location.search);
        const q = params.get("q");
        if (q) {
          setQuery(q);
          performSearch(pf, q);
        }
      } catch {
        // pagefind not available (dev mode)
      }
    }
    loadPagefind();
  }, [performSearch]);

  // ... (input handler, "Show more", and the UI)
}
```

There are two key points.

1. **Lazy loading**: `allResultsRef` holds all the results, and "Show more" calls `data()` for the next ones
2. **URL parameter**: `?q=keyword` takes you straight to the search results

> [!note] About `/* @vite-ignore */`
> Pagefind's `.js` files are generated after the build, so they don't exist yet while Vite is building. Adding `/* @vite-ignore */` keeps Vite from trying to statically analyze this import path and failing.[^4] For the same reason, `import()` fails on the dev server until you've run a build, so you need to wrap it in `try/catch`.

When I tried searching on the preview server after a build, the results came back almost instantly. With the number of posts a personal blog has, I doubt it would ever feel slow.


## Implementing the ⌘K command palette

Separately from the SearchBox, I also made a command palette for search that you can open from any page. A lot of recent web apps, such as the GitHub and Vercel dashboards, open search with `⌘K`, so I tried it on my own blog.

It uses the same Pagefind API as the SearchBox, but the command palette differs in the following ways.

- It's built on the HTML `<dialog>` element, with the Esc key left to the browser's native behavior and backdrop clicks handled with `onClick`
- A 200 ms debounce cuts down on unnecessary API calls while you type
- Results are limited to 8, so you can get to the post you want quickly

### Registering the ⌘K shortcut

A global keyboard shortcut opens and closes the `<dialog>`. When you open it with the element's `showModal()`, the browser takes care of closing it with the Esc key. Closing it by clicking the backdrop isn't provided automatically, so I implemented that with `onClick` on the `<dialog>` element.

```tsx
export function CommandPalette() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const openDialog = useCallback(() => {
    dialogRef.current?.showModal();
    setTimeout(() => inputRef.current?.focus(), 0);
    loadPagefind(); // Preload Pagefind when the dialog opens
  }, [loadPagefind]);

  // Toggle with ⌘K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) {
          dialogRef.current.close();
        } else {
          openDialog();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [openDialog]);

  return (
    <dialog ref={dialogRef} className="...">
      <input ref={inputRef} type="text" placeholder="Search posts..." />
      {/* Search results */}
    </dialog>
  );
}
```

### Debounced search

A 200 ms debounce keeps the API from being called on every keystroke. I also limited the results to 8 to keep the command palette feeling quick.

```tsx
// Run a debounced search every time the query changes
useEffect(() => {
  if (!query.trim()) {
    setResults([]);
    return;
  }

  clearTimeout(debounceRef.current);
  debounceRef.current = setTimeout(async () => {
    setIsLoading(true);
    const pf = await loadPagefind();
    if (!pf) return;

    const response = await pf.search(query);
    const data = await Promise.all(
      response.results.slice(0, 8).map((r) => r.data()),
    );
    setResults(
      data.map((d) => ({
        url: d.url,
        title: d.meta.title,
        excerpt: d.excerpt,
      })),
    );
    setIsLoading(false);
  }, 200);

  return () => clearTimeout(debounceRef.current);
}, [query, loadPagefind]);
```

It's placed on every page as `<CommandPalette client:load />` in `BaseLayout.astro`.

Here's what the command palette looks like.

![The ⌘K command palette](/images/posts/astro-pagefind-search/search-command-palette.png)
*The command palette opened with ⌘K. You can go straight to a post from the results*

## Summary

All it takes to set up astro-pagefind is installing the package and adding the integration to `astro.config.mjs`. For me, its biggest appeal is how easy it makes full-text search on a static site.

If you want to craft the design yourself, you also have the option of **building a custom UI directly on the Pagefind API**. Its interface is simple, so implementing it as a React component felt natural.

| Approach | Pros | Cons |
|--------------|-----------------------|-----------------------|
| Pagefind UI | You get a search UI with zero configuration | Design customization is limited |
| Pagefind API | You have full control over the design | You have to build the UI yourself |

[^1]: From the official documentation: "Pagefind can run a full-text search on a 10,000 page site with a total network payload under 300kB, including the Pagefind library itself." [Pagefind](https://pagefind.app/)
[^2]: The source code of Pagefind UI is implemented as Svelte components (such as `ui.svelte` and `result.svelte`) under `pagefind_ui/default/svelte/`. [pagefind_ui/default/svelte - GitHub](https://github.com/CloudCannon/pagefind/tree/main/pagefind_ui/default/svelte)
[^3]: From the Pagefind API documentation: "Calling `pagefind.init()` when your search interface gains focus will help the core dependencies load by the time a user types in their search query." [Pagefind API](https://pagefind.app/docs/api/)
[^4]: `@vite-ignore` isn't formally described in Vite's official documentation, but it's widely used as a way to skip the analysis of dynamic imports. [Related issue: vitejs/vite#14850](https://github.com/vitejs/vite/issues/14850)
[^5]: "Algolia is a hosted search engine," and to use it you have to send it your data: "The first step is to send your data to Algolia." It has features such as typo tolerance, facets, synonyms, and geographical search. [How Algolia Works](https://www.algolia.com/doc/guides/getting-started/how-algolia-works/) / [Features](https://www.algolia.com/doc/guides/getting-started/how-algolia-works/in-depth/features/)
[^6]: The official site describes it as being for "client-side fuzzy searching of small to moderately large data sets," and you use it by passing the whole data array to the constructor, as in `new Fuse(list, options)`. [Fuse.js](https://www.fusejs.io/)
[^7]: The official guide describes building the index in advance: "A better way is to pre-build the index, and serve a serialised index that Lunr can load on the client side much quicker." However, `lunr.Index.load(JSON.parse(data))` parses the whole index at once, and there's no API for loading part of it. [Pre-building Indexes](https://lunrjs.com/guides/index_prebuilding.html)
[^8]: The documentation says "Pagefind needs to index the _output_ of your build." It generates the index by scanning the static HTML files after the build. [Pagefind Docs](https://pagefind.app/docs/)

## References

<https://pagefind.app/>

<https://github.com/shishkin/astro-pagefind>
