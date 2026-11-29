<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { BLOG_THEME_KEY, PORTFOLIO_URL } from "$lib/site";
  import "$lib/public.css";
  let theme: "dark" | "light" = "dark";
  onMount(() => {
    theme =
      document.documentElement.dataset.blogTheme === "light" ? "light" : "dark";
  });
  function toggleTheme() {
    theme =
      document.documentElement.dataset.blogTheme === "light" ? "dark" : "light";
    document.documentElement.dataset.blogTheme = theme;
    try {
      localStorage.setItem(BLOG_THEME_KEY, theme);
    } catch {
      /* Private browsing: keep the current session theme. */
    }
  }
</script>

<svelte:head>
  <link rel="icon" type="image/png" href="/assets/logo-profile.png" />
</svelte:head>
<div class="public-blog">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header class="blog-header">
    <nav class="blog-container blog-nav" aria-label="Main navigation">
      <a class="blog-brand" href="/" aria-label="Developer field notes home">
        <span class="brand-mark" aria-hidden="true"
          >ir<span class="brand-slash">/</span></span
        >
        <span class="brand-text">developer<br />field notes</span>
      </a>
      <div class="blog-links">
        <a
          href="/"
          aria-current={$page.url.pathname === "/" ? "page" : undefined}
          >Journal</a
        >
        <a
          href="/about"
          aria-current={$page.url.pathname === "/about" ? "page" : undefined}
          >About</a
        >
        <a href={PORTFOLIO_URL}>Portfolio ↗</a>
        <button
          class="theme-toggle"
          type="button"
          on:click={toggleTheme}
          aria-label={theme === "dark"
            ? "Switch to light theme"
            : "Switch to dark theme"}
        >
          <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
        </button>
      </div>
    </nav>
  </header>
  <main id="main-content" class="blog-container blog-main" tabindex="-1">
    <slot />
  </main>
  <footer class="blog-container blog-footer">
    <p>
      <span class="footer-mark">ir/</span> Notes on software, systems &amp; learning.
    </p>
    <a href="/login">Log in</a>
    <a href={PORTFOLIO_URL}>Back to portfolio ↗</a>
  </footer>
</div>
