<script lang="ts">
  import { onMount } from "svelte";
  import { api } from "$lib/api";
  import { formatPostDate } from "$lib/site";
  import type { Post, Paginated } from "$lib/types";
  let data: Paginated<Post> | null = null;
  let status: "all" | "draft" | "published" = "all";
  let error = "";
  let page = 1;
  let success = "";
  async function load() {
    try {
      error = "";
      data = await api.adminPosts(page, 20, status);
    } catch (e) {
      error = e instanceof Error ? e.message : "Unable to load posts";
    }
  }
  onMount(load);
  async function remove(post: Post) {
    if (confirm(`Delete “${post.title}”? This cannot be undone.`)) {
      try {
        await api.remove(post.id);
        success = "Post deleted.";
        await load();
      } catch (e) {
        error = e instanceof Error ? e.message : "Delete failed";
      }
    }
  }
</script>

<svelte:head><title>Admin — Field Notes</title></svelte:head>
<header class="workspace-heading">
  <div>
    <p class="blog-eyebrow">/ Author workspace</p>
    <h1>Your posts<span class="terminal-accent">.</span></h1>
    <p class="form-hint">Draft, refine, publish. Your writing in one place.</p>
  </div>
  <a class="terminal-button" href="/admin/posts/new"
    >New post <span aria-hidden="true">↗</span></a
  >
</header>
<div class="post-filters" role="group" aria-label="Filter posts by status">
  {#each ["all", "draft", "published"] as option}
    <button
      class="filter-button"
      aria-pressed={status === option}
      on:click={() => {
        status = option as typeof status;
        page = 1;
        load();
      }}>{option}</button
    >
  {/each}
</div>
{#if error}<p class="terminal-alert" role="alert">{error}</p>{/if}
{#if !data && !error}<p class="blog-state" role="status">Loading posts…</p>
{:else if data?.items.length === 0}<p class="blog-state">No posts found.</p>
{:else}<div class="admin-posts">
    {#each data?.items ?? [] as post}
      <article class="admin-post-row">
        <div>
          <p class="blog-meta">
            <span class="post-status">{post.status}</span> / updated
            <time datetime={post.updatedAt}
              >{formatPostDate(post.updatedAt)}</time
            >
          </p>
          <h2><a href={"/admin/posts/" + post.id}>{post.title}</a></h2>
        </div>
        <div class="post-actions">
          <a href={"/admin/posts/" + post.id}
            >Edit ↗<span class="blog-sr-only"> {post.title}</span></a
          ><button class="delete-post" on:click={() => remove(post)}
            >Delete<span class="blog-sr-only"> {post.title}</span></button
          >
        </div>
      </article>
    {/each}
  </div>{/if}
{#if success}<p class="terminal-success" role="status">{success}</p>{/if}
{#if data && data.pagination.totalPages > 1}<nav
    aria-label="Post pages"
    class="blog-pagination"
  >
    <button
      disabled={page <= 1}
      on:click={() => {
        page--;
        load();
      }}>← Previous</button
    ><span>Page {page} of {data.pagination.totalPages}</span><button
      disabled={page >= data.pagination.totalPages}
      on:click={() => {
        page++;
        load();
      }}>Next →</button
    >
  </nav>{/if}
