/* =====================================================
  FORGE BLOG MODULE
  Renders Blog listing + Blog detail pages from /data/blog-posts.json
===================================================== */

window.ForgeBlog = {
  posts: [],
  activeCategory: "all",
  searchTerm: "",
  hasLoaded: false,

  async init() {
    const blogPage = document.querySelector(".fp-blog-page");
    const blogDetailPage = document.querySelector(".fp-blog-detail-page");

    if (!blogPage && !blogDetailPage) return;

    try {
      await this.loadPosts();

      if (blogPage && blogPage.dataset.blogBound !== "true") {
        blogPage.dataset.blogBound = "true";
        this.bindListingEvents();
        this.renderListing();
      }

      if (blogDetailPage && blogDetailPage.dataset.blogDetailBound !== "true") {
        blogDetailPage.dataset.blogDetailBound = "true";
        this.renderDetailPage();
      }
    } catch (error) {
      console.error("ForgeBlog failed to initialise:", error);
      this.renderError();
    }
  },

  async loadPosts() {
    if (this.hasLoaded && this.posts.length) return;

    const response = await fetch("/data/blog-posts.json");

    if (!response.ok) {
      throw new Error(`Could not load blog posts: ${response.status}`);
    }

    const data = await response.json();

    this.posts = Array.isArray(data)
      ? data.sort((a, b) => new Date(b.date) - new Date(a.date))
      : [];

    this.hasLoaded = true;
  },

  bindListingEvents() {
    const categoryButtons = document.querySelectorAll("[data-blog-category]");
    const searchInput = document.querySelector("#fpBlogSearch");

    categoryButtons.forEach((button) => {
      if (button.dataset.bound === "true") return;

      button.dataset.bound = "true";

      button.addEventListener("click", () => {
        this.activeCategory = button.dataset.blogCategory || "all";

        document
          .querySelectorAll("#fpBlogCategoryRow [data-blog-category]")
          .forEach((item) => {
            item.classList.toggle(
              "is-active",
              item.dataset.blogCategory === this.activeCategory
            );
          });

        const postsSection = document.querySelector("#latest-posts");

        if (postsSection) {
          const headerOffset =
            document.querySelector("#site-header")?.offsetHeight || 0;

          const targetTop =
            postsSection.getBoundingClientRect().top +
            window.scrollY -
            headerOffset -
            18;

          window.scrollTo({
            top: Math.max(targetTop, 0),
            behavior: "smooth",
          });
        }

        this.renderPostGrid();
      });
    });

    if (searchInput && searchInput.dataset.bound !== "true") {
      searchInput.dataset.bound = "true";

      searchInput.addEventListener("input", () => {
        this.searchTerm = searchInput.value.trim().toLowerCase();
        this.renderPostGrid();
      });
    }
  },

  renderListing() {
    this.renderFeaturedPost();
    this.renderPostGrid();
  },

  getFeaturedPost() {
    return this.posts.find((post) => post.featured) || this.posts[0] || null;
  },

  getFilteredPosts() {
    const featuredPost = this.getFeaturedPost();

    return this.posts.filter((post) => {
      const isFeatured = featuredPost && post.id === featuredPost.id;

      if (isFeatured) return false;

      const matchesCategory =
        this.activeCategory === "all" ||
        post.categoryId === this.activeCategory;

      const searchableText = [
        post.title,
        post.excerpt,
        post.category,
        post.author,
        ...(post.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !this.searchTerm || searchableText.includes(this.searchTerm);

      return matchesCategory && matchesSearch;
    });
  },

  renderFeaturedPost() {
    const container = document.querySelector("#fpBlogFeatured");
    if (!container) return;

    const post = this.getFeaturedPost();

    if (!post) {
      container.innerHTML = `
          <div class="fp-blog-empty-card">
            <strong>No featured article yet.</strong>
            <p>Add a post to <code>/data/blog-posts.json</code> and set <code>"featured": true</code>.</p>
          </div>
        `;
      return;
    }

    container.innerHTML = `
        <article class="fp-blog-featured-card">
          <a href="/blog-detail?slug=${this.escape(
            post.slug
          )}" data-link class="fp-blog-featured-image">
            <img
              src="${this.escape(post.image)}"
              alt="${this.escape(post.imageAlt || post.title)}"
              loading="lazy"
            />
  
            <div class="fp-blog-featured-badge">
              <span>Featured</span>
              <strong>${this.escape(post.readTime || "Read")}</strong>
            </div>
          </a>
  
          <div class="fp-blog-featured-copy">
            <div class="fp-blog-meta">
              <span>${this.escape(post.category)}</span>
              <span>${this.escape(post.displayDate || post.date)}</span>
            </div>
  
            <h3>${this.escape(post.title)}</h3>
  
            <p>${this.escape(post.excerpt)}</p>
  
            <div class="fp-blog-checks">
              ${(post.tags || [])
                .slice(0, 3)
                .map((tag) => `<span>${this.escape(tag)}</span>`)
                .join("")}
            </div>
  
            <a href="/blog-detail?slug=${this.escape(
              post.slug
            )}" class="fp-blog-btn primary" data-link>
              Read Article
            </a>
          </div>
        </article>
      `;
  },

  renderPostGrid() {
    const grid = document.querySelector("#fpBlogGrid");
    const count = document.querySelector("#fpBlogCount");

    if (!grid) return;

    const posts = this.getFilteredPosts();

    if (count) {
      count.textContent =
        posts.length === 1 ? "1 post found" : `${posts.length} posts found`;
    }

    if (!posts.length) {
      grid.innerHTML = `
          <div class="fp-blog-empty-card">
            <strong>No articles found.</strong>
            <p>Try another category or search term.</p>
          </div>
        `;
      return;
    }

    grid.innerHTML = posts.map((post) => this.getPostCardHTML(post)).join("");
  },

  getPostCardHTML(post) {
    return `
        <article class="fp-blog-card">
          <a href="/blog-detail?slug=${this.escape(post.slug)}" data-link>
            <div class="fp-blog-card-image">
              <img
                src="${this.escape(post.image)}"
                alt="${this.escape(post.imageAlt || post.title)}"
                loading="lazy"
              />
            </div>
  
            <div class="fp-blog-card-body">
              <div class="fp-blog-meta">
                <span>${this.escape(post.category)}</span>
                <span>${this.escape(post.readTime || "Read")}</span>
              </div>
  
              <h3>${this.escape(post.title)}</h3>
  
              <p>${this.escape(post.excerpt)}</p>
  
              <strong>Read more</strong>
            </div>
          </a>
        </article>
      `;
  },

  renderDetailPage() {
    const slug = this.getCurrentSlug();
    const post = this.posts.find((item) => item.slug === slug);

    const articleContainer = document.querySelector("#fpBlogDetailArticle");
    const relatedContainer = document.querySelector("#fpBlogRelatedGrid");

    if (!articleContainer) return;

    if (!post) {
      this.renderPostNotFound(articleContainer);
      return;
    }

    document.title = post.seoTitle || `${post.title} | Forge Plumbing`;

    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription && post.metaDescription) {
      metaDescription.setAttribute("content", post.metaDescription);
    }

    articleContainer.innerHTML = this.getDetailArticleHTML(post);

    if (relatedContainer) {
      const relatedPosts = this.getRelatedPosts(post);
      relatedContainer.innerHTML = relatedPosts.length
        ? relatedPosts.map((item) => this.getPostCardHTML(item)).join("")
        : `
            <div class="fp-blog-empty-card">
              <strong>No related articles yet.</strong>
              <p>Add more posts in this category to show related reads.</p>
            </div>
          `;
    }
  },

  getCurrentSlug() {
    const params = new URLSearchParams(window.location.search);
    return params.get("slug") || "";
  },

  getDetailArticleHTML(post) {
    return `
        <article class="fp-blog-detail-article">
          <div class="fp-blog-detail-hero">
            <div class="fp-blog-detail-hero-copy">
              <a href="/blog" class="fp-blog-back-link" data-link>
                ← Back to Blog
              </a>
  
              <div class="fp-blog-meta">
                <span>${this.escape(post.category)}</span>
                <span>${this.escape(post.displayDate || post.date)}</span>
                <span>${this.escape(post.readTime || "Read")}</span>
              </div>
  
              <h1>${this.escape(post.title)}</h1>
  
              <p>${this.escape(post.excerpt)}</p>
  
              <div class="fp-blog-author">
                <span>Written by</span>
                <strong>${this.escape(post.author || "Forge Team")}</strong>
              </div>
            </div>
  
            <div class="fp-blog-detail-hero-image">
              <img
                src="${this.escape(post.image)}"
                alt="${this.escape(post.imageAlt || post.title)}"
              />
            </div>
          </div>
  
          <div class="fp-blog-detail-body-wrap">
            <aside class="fp-blog-detail-sidebar">
              <div class="fp-blog-detail-side-card">
                <span>Article</span>
                <strong>${this.escape(post.readTime || "Quick read")}</strong>
                <p>${this.escape(post.category)}</p>
              </div>
  
              <div class="fp-blog-detail-side-card dark">
                <span>Trade account</span>
                <strong>Want trade pricing?</strong>
                <p>Create a Forge account and start ordering the better way.</p>
                <a href="/signup" data-link>Create Account</a>
              </div>
            </aside>
  
            <div class="fp-blog-detail-content">
              ${this.renderContentBlocks(post.content || [])}
  
              <div class="fp-blog-detail-tags">
                ${(post.tags || [])
                  .map((tag) => `<span>${this.escape(tag)}</span>`)
                  .join("")}
              </div>
            </div>
          </div>
        </article>
      `;
  },

  renderContentBlocks(blocks) {
    if (!blocks.length) {
      return `
          <p>
            This article content is coming soon. Add content blocks inside
            <code>/data/blog-posts.json</code> to complete this post.
          </p>
        `;
    }

    return blocks
      .map((block) => {
        if (block.type === "heading") {
          return `<h2>${this.escape(block.text)}</h2>`;
        }

        if (block.type === "paragraph") {
          return `<p>${this.escape(block.text)}</p>`;
        }

        if (block.type === "list") {
          return `
              <ul>
                ${(block.items || [])
                  .map((item) => `<li>${this.escape(item)}</li>`)
                  .join("")}
              </ul>
            `;
        }

        if (block.type === "quote") {
          return `<blockquote>${this.escape(block.text)}</blockquote>`;
        }

        if (block.type === "image") {
          return `
              <figure>
                <img
                  src="${this.escape(block.src)}"
                  alt="${this.escape(block.alt || "")}"
                  loading="lazy"
                />
                ${
                  block.caption
                    ? `<figcaption>${this.escape(block.caption)}</figcaption>`
                    : ""
                }
              </figure>
            `;
        }

        return "";
      })
      .join("");
  },

  getRelatedPosts(currentPost) {
    return this.posts
      .filter((post) => {
        return (
          post.id !== currentPost.id &&
          post.categoryId === currentPost.categoryId
        );
      })
      .slice(0, 3);
  },

  renderPostNotFound(container) {
    container.innerHTML = `
        <section class="fp-blog-detail-not-found">
          <div class="fp-blog-empty-card">
            <strong>Article not found.</strong>
            <p>The blog article you are looking for does not exist or the slug is missing.</p>
            <a href="/blog" class="fp-blog-btn primary" data-link>Back to Blog</a>
          </div>
        </section>
      `;
  },

  renderError() {
    const featured = document.querySelector("#fpBlogFeatured");
    const grid = document.querySelector("#fpBlogGrid");
    const count = document.querySelector("#fpBlogCount");
    const detail = document.querySelector("#fpBlogDetailArticle");

    const errorHTML = `
        <div class="fp-blog-empty-card">
          <strong>Blog posts could not be loaded.</strong>
          <p>Please check that <code>/data/blog-posts.json</code> exists and contains valid JSON.</p>
        </div>
      `;

    if (featured) featured.innerHTML = errorHTML;
    if (grid) grid.innerHTML = errorHTML;
    if (detail) detail.innerHTML = errorHTML;
    if (count) count.textContent = "Could not load posts";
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
  window.ForgeBlog.init();
});

/* Initialise when SPA page content is injected */
const forgeBlogObserver = new MutationObserver(() => {
  if (
    document.querySelector(".fp-blog-page") ||
    document.querySelector(".fp-blog-detail-page")
  ) {
    window.ForgeBlog.init();
  }
});

forgeBlogObserver.observe(document.documentElement, {
  childList: true,
  subtree: true,
});
