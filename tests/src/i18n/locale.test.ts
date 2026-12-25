import { afterEach, describe, expect, it } from "vitest";
import {
  counterpartLocaleOf,
  counterpartPathOf,
  documentLocale,
  localeOf,
  localizePath,
  manuscriptLocaleOf,
} from "@/i18n/locale";

describe(localeOf, () => {
  it.each([
    { pathname: "/", expected: "ja" },
    { pathname: "/posts/llm/harness-engineering/", expected: "ja" },
    { pathname: "/en/", expected: "en" },
    { pathname: "/en", expected: "en" },
    { pathname: "/en/posts/llm/harness-engineering/", expected: "en" },
    { pathname: "/en/tags/ja/", expected: "en" },
    { pathname: "/tags/en/", expected: "ja" },
    { pathname: "/english/", expected: "ja" },
  ])("$pathname の言語は、最初の階層から$expectedになる", ({ pathname, expected }) => {
    expect(localeOf(pathname)).toBe(expected);
  });
});

describe(localizePath, () => {
  it.each([
    { path: "/", locale: "ja", expected: "/" },
    { path: "/posts/", locale: "ja", expected: "/posts/" },
    { path: "/", locale: "en", expected: "/en/" },
    { path: "/posts/", locale: "en", expected: "/en/posts/" },
    { path: "/rss.xml", locale: "en", expected: "/en/rss.xml" },
  ] as const)("$path を$localeのパスにすると、$expected になる", ({ path, locale, expected }) => {
    expect(localizePath(path, locale)).toBe(expected);
  });
});

describe(counterpartLocaleOf, () => {
  it.each([
    { locale: "ja", expected: "en" },
    { locale: "en", expected: "ja" },
  ] as const)("$localeの場合、もう一方の$expectedになる", ({ locale, expected }) => {
    expect(counterpartLocaleOf(locale)).toBe(expected);
  });
});

describe(counterpartPathOf, () => {
  it.each([
    { pathname: "/", expected: "/en/" },
    { pathname: "/posts/", expected: "/en/posts/" },
    { pathname: "/en/", expected: "/" },
    { pathname: "/en", expected: "/" },
    { pathname: "/en/posts/", expected: "/posts/" },
  ])("$pathname と同じページは、もう一方の言語では $expected になる", ({ pathname, expected }) => {
    expect(counterpartPathOf(pathname)).toBe(expected);
  });
});

describe(manuscriptLocaleOf, () => {
  it.each([
    { path: "content/posts/aws/iam.md", expected: "ja" },
    { path: "content/posts/aws/iam.en.md", expected: "en" },
    { path: "content/posts/aws/when.md", expected: "ja" },
    { path: undefined, expected: "ja" },
  ])("$path の原稿は、$expectedになる", ({ path, expected }) => {
    expect(manuscriptLocaleOf(path)).toBe(expected);
  });
});

describe(documentLocale, () => {
  afterEach(() => {
    document.documentElement.removeAttribute("lang");
  });

  it.each([
    { lang: "ja", expected: "ja" },
    { lang: "en", expected: "en" },
    { lang: "fr", expected: "ja" },
  ])("html要素のlang属性が$langの場合、$expectedになる", ({ lang, expected }) => {
    document.documentElement.lang = lang;

    expect(documentLocale()).toBe(expected);
  });
});
