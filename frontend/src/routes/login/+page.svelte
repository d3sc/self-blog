<script lang="ts">
  import { api } from "$lib/api";
  let username = "";
  let password = "";
  let error = "";
  let loading = false;
  async function submit() {
    if (loading) return;
    loading = true;
    error = "";
    try {
      await api.login(username, password);
      location.href = "/admin";
    } catch (e) {
      error = e instanceof Error ? e.message : "Login failed";
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head
  ><title>Log in — Field Notes</title><meta
    name="robots"
    content="noindex,nofollow"
  /></svelte:head
>
<section class="login-layout" aria-labelledby="login-title">
  <div class="login-intro">
    <p class="blog-eyebrow">/ Author workspace</p>
    <h1 id="login-title">
      Back to<br />your notes<span class="terminal-accent">.</span>
    </h1>
    <p class="intro-copy">
      A place to write, refine, and share what you learn.
    </p>
    <a class="back-notes" href="/">← Read the journal</a>
  </div>
  <form
    class="terminal-form login-form"
    on:submit|preventDefault={submit}
    aria-busy={loading}
  >
    <p class="blog-eyebrow">01 / Authentication</p>
    <h2>Admin login</h2>
    <p class="form-hint">Sign in to manage your writing.</p>
    {#if error}<p class="terminal-alert" role="alert" id="login-error">
        {error}
      </p>{/if}
    <label for="username">Username</label>
    <input
      id="username"
      name="username"
      bind:value={username}
      autocomplete="username"
      autocapitalize="none"
      spellcheck="false"
      required
      aria-describedby={error ? "login-error" : undefined}
    />
    <label for="password">Password</label>
    <input
      id="password"
      name="password"
      type="password"
      bind:value={password}
      autocomplete="current-password"
      required
    />
    <button class="terminal-button" type="submit" disabled={loading}
      >{loading ? "Signing in…" : "Sign in"}<span aria-hidden="true">↗</span
      ></button
    >
    <p class="form-hint" role="status">
      {loading ? "Checking your credentials…" : "Authorized authors only."}
    </p>
  </form>
</section>
