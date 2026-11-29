<script lang="ts">
  import "../app.css";
  import { page } from "$app/stores";
  import LegacyShell from "$lib/LegacyShell.svelte";
  import PublicShell from "$lib/PublicShell.svelte";
  import { isPrivatePath } from "$lib/site";
  $: privateRoute = isPrivatePath($page.url.pathname);
</script>

{#if privateRoute}
  <LegacyShell><slot /></LegacyShell>
{:else}
  <PublicShell><slot /></PublicShell>
{/if}
