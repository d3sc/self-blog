<script lang="ts">
  import { renderMarkdown } from "$lib/markdown";
  import { formatPostDate } from "$lib/site";
  import type { PageData } from "./$types";
  export let data: PageData;
  $: post = data.post;
</script>

<svelte:head>
  <title>{post?.title ?? "Article"} — Field Notes</title>
  <meta
    name="description"
    content={post?.excerpt ?? "Read an article on Field Notes."}
  />
</svelte:head>
{#if post}
  <article class="blog-article">
    <a class="back-notes" href="/">← All notes</a>
    <header class="article-heading">
      <p class="blog-meta">
        <time datetime={post.publishedAt ?? post.createdAt}
          >{formatPostDate(post.publishedAt ?? post.createdAt)}</time
        > / Field notes
      </p>
      <h1>{post.title}</h1>
      {#if post.excerpt}<p class="article-deck">{post.excerpt}</p>{/if}
    </header>
    <div class="blog-prose">{@html renderMarkdown(post.content)}</div>
    <footer class="article-footer"><a href="/">← Back to all notes</a></footer>
  </article>
{:else}
  <p class="blog-state" aria-live="polite">Loading article…</p>
{/if}
