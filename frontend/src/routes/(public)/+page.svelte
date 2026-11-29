<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { formatPostDate } from "$lib/site";
  import type { PageData } from "./$types";
  export let data: PageData;
  $: posts = data.posts;
  $: error = data.message;
  $: page = data.page;
  $: totalPages = posts?.pagination.totalPages ?? 0;
</script>

<svelte:head>
  <title>Journal — Developer Field Notes</title>
  <meta
    name="description"
    content="Notes on building software, working with systems, and learning along the way."
  />
</svelte:head>
<section class="journal-intro" aria-labelledby="journal-title">
  <p class="blog-eyebrow">/ Journal</p>
  <h1 id="journal-title">Ideas worth<br />keeping<span>.</span></h1>
  <p class="intro-copy">
    Notes on building, learning, and making sense of the world.
  </p>
  <div class="intro-bottom">
    <span>Software / Systems / Experiments</span><span
      >Developer field notes</span
    >
  </div>
</section>
<section class="journal-section" aria-labelledby="notes-title">
  <div class="section-heading">
    <h2 id="notes-title">All notes</h2>
    <span class="blog-meta">Chronological journal</span>
  </div>
  {#if !posts && !error}
    <p class="blog-state" aria-live="polite">Loading posts…</p>
  {:else if error}
    <div class="blog-state blog-error" role="alert">
      {error}<button class="blog-text-button" on:click={() => invalidateAll()}
        >Retry</button
      >
    </div>
  {:else if posts?.items.length === 0}
    <p class="blog-state">No published posts yet.</p>
  {:else}
    <div class="notes-list">
      {#each posts?.items ?? [] as post (post.id)}
        <article class="note-card">
          <time class="blog-meta" datetime={post.publishedAt ?? post.createdAt}
            >{formatPostDate(post.publishedAt ?? post.createdAt)}</time
          >
          <div class="note-copy">
            <h3>
              <a href={"/" + post.slug}
                >{post.title}<span aria-hidden="true"> ↗</span></a
              >
            </h3>
            {#if post.excerpt}<p>{post.excerpt}</p>{/if}
            <a class="read-note" href={"/" + post.slug}
              >Read article <span aria-hidden="true">→</span><span
                class="blog-sr-only">: {post.title}</span
              ></a
            >
          </div>
        </article>
      {/each}
    </div>
    {#if totalPages > 1}
      <nav class="blog-pagination" aria-label="Journal pagination">
        {#if page > 1}<a href={`/?page=${page - 1}`}>← Newer</a>{:else}<span
            aria-disabled="true">← Newer</span
          >{/if}
        <span>Page {page} of {totalPages}</span>
        {#if page < totalPages}<a href={`/?page=${page + 1}`}>Older →</a
          >{:else}<span aria-disabled="true">Older →</span>{/if}
      </nav>
    {/if}
  {/if}
</section>
