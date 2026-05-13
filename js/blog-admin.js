/* =====================================================
  FORGE BLOG ADMIN MOCK CMS
  Prototype only — edits are local/browser only
===================================================== */

window.ForgeBlogAdmin = {
  posts: [],
  selectedPostId: null,
  searchTerm: "",

  categories: {
    "trade-tips": "Trade Tips",
    "product-guides": "Product Guides",
    "forge-news": "Forge News",
    "business-tips": "Business Tips",
  },

  async init() {
    const page = document.querySelector(".fp-blog-admin-page");
    if (!page || page.dataset.adminBound === "true") return;

    page.dataset.adminBound = "true";

    try {
      await this.loadPosts();
      this.bindEvents();

      if (this.posts.length) {
        this.selectedPostId = this.posts[0].id;
      }

      this.renderPostList();
      this.renderEditor();
    } catch (error) {
      console.error("ForgeBlogAdmin failed:", error);
      this.renderAdminError();
    }
  },

  async loadPosts() {
    const response = await fetch("/data/blog-posts.json");

    if (!response.ok) {
      throw new Error(`Could not load blog posts: ${response.status}`);
    }

    const data = await response.json();

    this.posts = Array.isArray(data)
      ? data.map((post) => ({
          status: "published",
          ...post,
        }))
      : [];
  },

  bindEvents() {
    const searchInput = document.querySelector("#fpAdminPostSearch");
    const reloadBtn = document.querySelector("#fpAdminReloadBtn");
    const newPostBtn = document.querySelector("#fpAdminNewPostBtn");
    const copyJsonBtn = document.querySelector("#fpAdminCopyJsonBtn");

    searchInput?.addEventListener("input", () => {
      this.searchTerm = searchInput.value.trim().toLowerCase();
      this.renderPostList();
    });

    reloadBtn?.addEventListener("click", async () => {
      await this.loadPosts();
      this.selectedPostId = this.posts[0]?.id || null;
      this.renderPostList();
      this.renderEditor();
    });

    newPostBtn?.addEventListener("click", () => {
      const newPost = this.createBlankPost();
      this.posts.unshift(newPost);
      this.selectedPostId = newPost.id;
      this.renderPostList();
      this.renderEditor();
    });

    copyJsonBtn?.addEventListener("click", async () => {
      const output = document.querySelector("#fpAdminJsonOutput");
      if (!output) return;

      try {
        await navigator.clipboard.writeText(output.textContent);
        copyJsonBtn.textContent = "Copied";
        setTimeout(() => {
          copyJsonBtn.textContent = "Copy";
        }, 1200);
      } catch (error) {
        console.error(error);
        copyJsonBtn.textContent = "Copy failed";
        setTimeout(() => {
          copyJsonBtn.textContent = "Copy";
        }, 1200);
      }
    });

    document.body.addEventListener("click", (event) => {
      const postButton = event.target.closest("[data-admin-post-id]");
      const addBlockButton = event.target.closest("[data-add-block]");
      const removeBlockButton = event.target.closest("[data-remove-block]");

      if (postButton) {
        this.selectedPostId = postButton.dataset.adminPostId;
        this.renderPostList();
        this.renderEditor();
        return;
      }

      if (addBlockButton) {
        this.addContentBlock(addBlockButton.dataset.addBlock);
        return;
      }

      if (removeBlockButton) {
        this.removeContentBlock(Number(removeBlockButton.dataset.removeBlock));
      }
    });

    document.body.addEventListener("input", (event) => {
      if (
        event.target.closest("#fpAdminForm") ||
        event.target.closest("#fpAdminBlockList")
      ) {
        this.updateCurrentPostFromForm();
      }
    });

    document.body.addEventListener("change", (event) => {
      if (
        event.target.closest("#fpAdminForm") ||
        event.target.closest("#fpAdminBlockList")
      ) {
        this.updateCurrentPostFromForm();
      }
    });
  },

  createBlankPost() {
    const today = new Date();
    const isoDate = today.toISOString().slice(0, 10);
    const id = `new-post-${Date.now()}`;

    return {
      id,
      slug: "new-blog-post",
      title: "New Blog Post",
      excerpt: "Write a short excerpt for this Forge blog article.",
      category: "Trade Tips",
      categoryId: "trade-tips",
      author: "Forge Team",
      date: isoDate,
      displayDate: this.formatDisplayDate(isoDate),
      readTime: "4 min read",
      featured: false,
      status: "draft",
      image:
        "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Plumber working on site",
      tags: ["Trade Tips"],
      seoTitle: "New Blog Post | Forge Plumbing",
      metaDescription: "Write a short SEO meta description for this article.",
      content: [
        {
          type: "paragraph",
          text: "Start writing the article here.",
        },
      ],
    };
  },

  getCurrentPost() {
    return this.posts.find((post) => post.id === this.selectedPostId) || null;
  },

  getFilteredPosts() {
    if (!this.searchTerm) return this.posts;

    return this.posts.filter((post) => {
      const text = [
        post.title,
        post.slug,
        post.category,
        post.author,
        post.status,
        ...(post.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      return text.includes(this.searchTerm);
    });
  },

  renderPostList() {
    const list = document.querySelector("#fpAdminPostList");
    if (!list) return;

    const posts = this.getFilteredPosts();

    if (!posts.length) {
      list.innerHTML = `
          <div class="fp-blog-admin-empty">
            No posts found.
          </div>
        `;
      return;
    }

    list.innerHTML = posts
      .map((post) => {
        const activeClass = post.id === this.selectedPostId ? " is-active" : "";

        return `
            <button
              type="button"
              class="fp-blog-admin-post-item${activeClass}"
              data-admin-post-id="${this.escape(post.id)}"
            >
              <strong>${this.escape(post.title)}</strong>
              <span>${this.escape(post.category)} · ${this.escape(
          post.status || "draft"
        )}</span>
              <span>/${this.escape(post.slug)}</span>
            </button>
          `;
      })
      .join("");
  },

  renderEditor() {
    const post = this.getCurrentPost();

    if (!post) {
      this.setPreviewEmpty();
      this.setJsonOutput({});
      return;
    }

    this.setValue("#fpAdminTitle", post.title);
    this.setValue("#fpAdminSlug", post.slug);
    this.setValue("#fpAdminCategory", post.categoryId);
    this.setValue("#fpAdminAuthor", post.author);
    this.setValue("#fpAdminDate", post.date);
    this.setValue("#fpAdminReadTime", post.readTime);
    this.setValue("#fpAdminStatus", post.status || "draft");
    this.setValue("#fpAdminExcerpt", post.excerpt);
    this.setValue("#fpAdminImage", post.image);
    this.setValue("#fpAdminImageAlt", post.imageAlt);
    this.setValue("#fpAdminFeatured", String(Boolean(post.featured)));
    this.setValue("#fpAdminTags", (post.tags || []).join(", "));
    this.setValue("#fpAdminSeoTitle", post.seoTitle);
    this.setValue("#fpAdminMetaDescription", post.metaDescription);

    this.renderBlocks(post);
    this.renderPreview(post);
    this.renderStatus(post);
    this.setJsonOutput(post);
  },

  renderBlocks(post) {
    const list = document.querySelector("#fpAdminBlockList");
    if (!list) return;

    const blocks = post.content || [];

    if (!blocks.length) {
      list.innerHTML = `
          <div class="fp-blog-admin-empty">
            No content blocks yet. Add a heading, paragraph, list or quote.
          </div>
        `;
      return;
    }

    list.innerHTML = blocks
      .map((block, index) => {
        const label = this.getBlockLabel(block.type);

        return `
            <div class="fp-blog-admin-block" data-block-index="${index}">
              <div class="fp-blog-admin-block-head">
                <strong>${label}</strong>
                <button type="button" data-remove-block="${index}">Remove</button>
              </div>
  
              ${this.getBlockInputHTML(block, index)}
            </div>
          `;
      })
      .join("");
  },

  getBlockInputHTML(block, index) {
    if (block.type === "list") {
      return `
          <label>
            <span>List items — one per line</span>
            <textarea data-block-field="items" data-block-index="${index}">${this.escape(
        (block.items || []).join("\n")
      )}</textarea>
          </label>
        `;
    }

    return `
        <label>
          <span>${this.getBlockLabel(block.type)} text</span>
          <textarea data-block-field="text" data-block-index="${index}">${this.escape(
      block.text || ""
    )}</textarea>
        </label>
      `;
  },

  getBlockLabel(type) {
    const labels = {
      heading: "Heading",
      paragraph: "Paragraph",
      list: "List",
      quote: "Quote",
    };

    return labels[type] || "Block";
  },

  updateCurrentPostFromForm() {
    const post = this.getCurrentPost();
    if (!post) return;

    const categoryId = this.getValue("#fpAdminCategory") || "trade-tips";
    const date = this.getValue("#fpAdminDate");

    post.title = this.getValue("#fpAdminTitle");
    post.slug = this.slugify(this.getValue("#fpAdminSlug") || post.title);
    post.categoryId = categoryId;
    post.category = this.categories[categoryId] || "Trade Tips";
    post.author = this.getValue("#fpAdminAuthor") || "Forge Team";
    post.date = date;
    post.displayDate = this.formatDisplayDate(date);
    post.readTime = this.getValue("#fpAdminReadTime") || "4 min read";
    post.status = this.getValue("#fpAdminStatus") || "draft";
    post.excerpt = this.getValue("#fpAdminExcerpt");
    post.image = this.getValue("#fpAdminImage");
    post.imageAlt = this.getValue("#fpAdminImageAlt");
    post.featured = this.getValue("#fpAdminFeatured") === "true";
    post.tags = this.getValue("#fpAdminTags")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    post.seoTitle = this.getValue("#fpAdminSeoTitle");
    post.metaDescription = this.getValue("#fpAdminMetaDescription");

    document.querySelectorAll("[data-block-index]").forEach((blockElement) => {
      const index = Number(blockElement.dataset.blockIndex);
      const block = post.content[index];
      if (!block) return;

      const field = blockElement.querySelector("[data-block-field]");
      if (!field) return;

      if (field.dataset.blockField === "items") {
        block.items = field.value
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean);
      } else {
        block.text = field.value;
      }
    });

    this.renderPostList();
    this.renderPreview(post);
    this.renderStatus(post);
    this.setJsonOutput(post);
  },

  addContentBlock(type) {
    const post = this.getCurrentPost();
    if (!post) return;

    if (!Array.isArray(post.content)) post.content = [];

    if (type === "heading") {
      post.content.push({ type: "heading", text: "New section heading" });
    }

    if (type === "paragraph") {
      post.content.push({
        type: "paragraph",
        text: "Write a paragraph for this section.",
      });
    }

    if (type === "list") {
      post.content.push({
        type: "list",
        items: ["First point", "Second point", "Third point"],
      });
    }

    if (type === "quote") {
      post.content.push({
        type: "quote",
        text: "Add a strong quote or key takeaway here.",
      });
    }

    this.renderBlocks(post);
    this.renderPreview(post);
    this.setJsonOutput(post);
  },

  removeContentBlock(index) {
    const post = this.getCurrentPost();
    if (!post || !Array.isArray(post.content)) return;

    post.content.splice(index, 1);
    this.renderBlocks(post);
    this.renderPreview(post);
    this.setJsonOutput(post);
  },

  renderPreview(post) {
    const preview = document.querySelector("#fpAdminPreviewCard");
    if (!preview) return;

    preview.innerHTML = `
        <article class="fp-blog-admin-preview-card">
          <div class="fp-blog-admin-preview-image">
            <img
              src="${this.escape(post.image)}"
              alt="${this.escape(post.imageAlt || post.title)}"
            />
          </div>
  
          <div class="fp-blog-admin-preview-body">
            <div class="fp-blog-admin-preview-meta">
              <span>${this.escape(post.category)}</span>
              <span>${this.escape(post.readTime)}</span>
            </div>
  
            <h3>${this.escape(post.title)}</h3>
            <p>${this.escape(post.excerpt)}</p>
          </div>
        </article>
      `;
  },

  setPreviewEmpty() {
    const preview = document.querySelector("#fpAdminPreviewCard");
    if (!preview) return;

    preview.innerHTML = `
        <div class="fp-blog-admin-empty">
          No post selected.
        </div>
      `;
  },

  renderStatus(post) {
    const pill = document.querySelector("#fpAdminStatusPill");
    if (!pill) return;

    const status = post.status || "draft";

    pill.textContent = status;
    pill.classList.toggle("published", status === "published");
  },

  setJsonOutput(post) {
    const output = document.querySelector("#fpAdminJsonOutput");
    if (!output) return;

    output.textContent = JSON.stringify(post, null, 2);
  },

  renderAdminError() {
    const list = document.querySelector("#fpAdminPostList");
    const preview = document.querySelector("#fpAdminPreviewCard");
    const output = document.querySelector("#fpAdminJsonOutput");

    const message = `
        <div class="fp-blog-admin-empty">
          Could not load blog posts. Check <code>/data/blog-posts.json</code>.
        </div>
      `;

    if (list) list.innerHTML = message;
    if (preview) preview.innerHTML = message;
    if (output) output.textContent = "{}";
  },

  setValue(selector, value) {
    const field = document.querySelector(selector);
    if (field) field.value = value ?? "";
  },

  getValue(selector) {
    const field = document.querySelector(selector);
    return field ? field.value.trim() : "";
  },

  slugify(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  },

  formatDisplayDate(dateString) {
    if (!dateString) return "";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) return dateString;

    return date.toLocaleDateString("en-AU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  },

  escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  },
};

/* Initialise when loaded normally */
document.addEventListener("DOMContentLoaded", () => {
  window.ForgeBlogAdmin.init();
});

/* Initialise when SPA page content is injected */
const forgeBlogAdminObserver = new MutationObserver(() => {
  if (document.querySelector(".fp-blog-admin-page")) {
    window.ForgeBlogAdmin.init();
  }
});

forgeBlogAdminObserver.observe(document.documentElement, {
  childList: true,
  subtree: true,
});
