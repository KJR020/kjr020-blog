---
title: "Checking how an article page with identifier_longer_than_the_screen in its title renders and behaves"
date: "2026-01-15T00:00:00+09:00"
draft: true
tags: [Testing, Astro]
description: "A fixed fixture for checking how the English article page renders and behaves, independent of real posts"
---

This is fixed text for checking the typography and behavior of an English article page in browser tests. It stays the same regardless of content updates.

## Overview

This section checks the measure, the line spacing, and the placement of the table of contents.

Fixed paragraphs make the scroll position and the active heading reproducible, so the results don't depend on edits to real posts. The paragraph is long enough to wrap onto several lines, which makes it possible to measure how wide a line of English text becomes.

## Surface layer

A footnote can be previewed at the place where it's referenced[^fixture].

![Test image](/images/kuri_photo.png)
*The image can be enlarged*

```typescript
const stableFixture = true;
```

```mermaid
flowchart LR
    Source[Markdown file] --> Build[Astro build] --> Output[HTML page]
```

## Summary

Headings, images, code, and footnotes are collected in one fixed fixture.

[^fixture]: This is a footnote included in the fixed fixture.
