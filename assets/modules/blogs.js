        function getBlogSlug(blog) {
            return String(readObjProp(blog, 'Slug') || readObjProp(blog, 'Title') || "")
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9-]/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, '');
        }

        function getBlogUrl(blog) {
            const slug = getBlogSlug(blog);
            return slug ? `/blog/${slug}/` : '';
        }

        // Local thumbnails for posts whose source data still points at
        // third-party hosts (postimg / iStock). The Wealth OS screenshot and
        // the Data Visualization hero image are now hosted in the repo.
        const LOCAL_THUMBNAILS = {
            'wealth-os-personal-wealth-intelligence-platform': '/assets/images/wealth-os.png',
            'data-visualization-best-practices': '/assets/images/data-visualization.jpg'
        };

        function resolveBlogThumbnail(value, slug) {
            if (slug && LOCAL_THUMBNAILS[slug]) {
                return LOCAL_THUMBNAILS[slug];
            }
            const fallbackImage = sanitizeUrl(
                typeof SEO_CONFIG !== 'undefined' ? SEO_CONFIG.image : '',
                { image: true }
            );
            const thumbnail = sanitizeUrl(value == null ? '' : String(value).trim(), { image: true });
            return thumbnail || fallbackImage;
        }

        function renderBlogs(blogsData) {
            const container = document.getElementById('blogsContainer');
            if(!container || !blogsData || blogsData.length === 0) return;
            allBlogs = blogsData;

            // The published article is the source of truth for date and
            // read time. The source data is missing a date for Wealth OS and
            // carries a 25-minute read time that does not match the article
            // (11 minutes), so correct it here until the source data is
            // fixed. Add entries here only for verified mismatches.
            const blogOverrides = {
                'wealth-os-personal-wealth-intelligence-platform': { date: '17 Nov 2026', readTime: 11 }
            };

            container.innerHTML = blogsData.map((b, idx) => {
                const title = escapeHtml(readObjProp(b, 'Title'));
                const thumb = resolveBlogThumbnail(readObjProp(b, 'Thumbnail'), getBlogSlug(b));
                const cat = escapeHtml(readObjProp(b, 'Category'));
                const desc = escapeHtml(readObjProp(b, 'Description'));
                const slug = escapeHtml(getBlogSlug(b));
                const override = blogOverrides[slug] || {};
                const date = escapeHtml(override.date || readObjProp(b, 'Date'));
                const rTime = escapeHtml(override.readTime || readObjProp(b, 'ReadTime') || 5);
                const blogUrl = escapeHtml(getBlogUrl(b));

                return `
                    <div class="glass rounded-3xl overflow-hidden flex flex-col md:flex-row border border-white/5 hover:border-orange-500/30 transition" data-blog-slug="${slug}" data-blog-url="${blogUrl}">
                        <div class="md:w-1/3 h-40 md:h-auto img-loading-bg"><img src="${escapeHtml(thumb)}" loading="lazy" decoding="async" width="400" height="160" class="w-full h-full object-cover" alt="${title} case study thumbnail"></div>
                        <div class="p-5 md:w-2/3 flex flex-col justify-between">
                            <div>
                                <div class="flex justify-between items-center mb-1.5 text-[10px]">
                                    <span class="font-bold text-orange-500 uppercase tracking-wider">${cat || 'Case Study'}</span>
                                    <span class="text-gray-500"><i class="far fa-clock mr-1"></i>${rTime} min read</span>
                                </div>
                                <h3 class="text-base font-bold text-white mb-1.5 line-clamp-2 leading-tight">${title}</h3>
                                <p class="text-gray-400 text-[11px] mb-4 line-clamp-3 leading-relaxed">${desc}</p>
                            </div>
                            <div class="flex justify-between items-center text-[11px]">
                                <span class="text-gray-500">${date}</span>
                                <button onclick="openBlogArticle(${idx})" type="button" class="text-white font-semibold hover:text-orange-500 flex items-center" data-blog-slug="${slug}" data-blog-url="${blogUrl}">Read Article <i class="fas fa-arrow-right ml-1.5 text-[9px]"></i></button>
                            </div>
                        </div>
                    </div>`;
            }).join('');
        }

        async function openBlogModal(index) {
            if (!allBlogs[index]) return;
            const blog = allBlogs[index];
            const modal = document.getElementById('blogModal');
            const modalBody = document.getElementById('modalBody');
            
            const cat = escapeHtml(readObjProp(blog, 'Category'));
            const title = escapeHtml(readObjProp(blog, 'Title'));
            const desc = escapeHtml(readObjProp(blog, 'Description'));
            const thumb = resolveBlogThumbnail(readObjProp(blog, 'Thumbnail'), getBlogSlug(blog));
            const docId = readObjProp(blog, 'DocID') || readObjProp(blog, 'GoogleDocID');
            const slug = readObjProp(blog, 'Slug');

            modalBody.innerHTML = `
                <div class="mb-2"><span class="text-orange-500 font-bold uppercase text-[11px] tracking-widest">${cat}</span></div>
                <h1 id="blogModalTitle" class="text-xl md:text-2xl font-bold text-white mb-3 leading-tight">${title}</h1>
                ${desc ? `<p class="text-gray-400 text-xs leading-relaxed mb-4">${desc}</p>` : ''}
                <img src="${escapeHtml(thumb)}" loading="lazy" decoding="async" width="800" height="224" class="w-full h-32 sm:h-36 md:h-40 object-cover bg-white/5 rounded-xl mb-4 border border-white/10" alt="${title} case study image">
                <div class="blog-article-content text-gray-300 text-xs bg-white/5 p-5 rounded-xl max-h-[420px] md:max-h-[460px] overflow-y-auto font-normal">
                    <div class="animate-pulse text-gray-500">Loading full case study...</div>
                </div>`;
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
            
            try {
                let contentSource = readObjProp(blog, 'Content');
                const hasArticleContent = String(contentSource || "").trim();
                const descriptionLead = hasArticleContent && desc ? `<p class="text-gray-400 text-xs leading-relaxed mb-4">${desc}</p>` : '';
                const content = renderMixedBlogContent(contentSource || readObjProp(blog, 'Description') || 'No content available.');
                
                modalBody.innerHTML = `
                    <div class="mb-2"><span class="text-orange-500 font-bold uppercase text-[11px] tracking-widest">${cat}</span></div>
                    <h1 id="blogModalTitle" class="text-xl md:text-2xl font-bold text-white mb-3 leading-tight">${title}</h1>
                    ${descriptionLead}
                    <img src="${escapeHtml(thumb)}" loading="lazy" decoding="async" width="800" height="224" class="w-full h-32 sm:h-36 md:h-40 object-cover bg-white/5 rounded-xl mb-4 border border-white/10" alt="${title} case study image">
                    <div class="blog-article-content text-gray-300 text-xs bg-white/5 p-5 rounded-xl max-h-[420px] md:max-h-[460px] overflow-y-auto font-normal">
                        ${content}
                    </div>`;
            } catch (error) {
                console.error('Blog content fetch failure:', error);
                const hasFallbackContent = String(readObjProp(blog, 'Content') || "").trim();
                const fallbackDescriptionLead = hasFallbackContent && desc ? `<p class="text-gray-400 text-xs leading-relaxed mb-4">${desc}</p>` : '';
                modalBody.innerHTML = `
                    <div class="mb-2"><span class="text-orange-500 font-bold uppercase text-[11px] tracking-widest">${cat}</span></div>
                    <h1 id="blogModalTitle" class="text-xl md:text-2xl font-bold text-white mb-3 leading-tight">${title}</h1>
                    ${fallbackDescriptionLead}
                    <img src="${escapeHtml(thumb)}" loading="lazy" decoding="async" width="800" height="224" class="w-full h-32 sm:h-36 md:h-40 object-cover bg-white/5 rounded-xl mb-4 border border-white/10" alt="${title} case study image">
                    <div class="blog-article-content text-gray-300 text-xs bg-white/5 p-5 rounded-xl max-h-[420px] md:max-h-[460px] overflow-y-auto font-normal">
                        ${renderMixedBlogContent(readObjProp(blog, 'Content') || readObjProp(blog, 'Description') || 'No content available.')}
                    </div>`;
            }
        }

        function closeBlogModal() {
            document.getElementById('blogModal').style.display = 'none';
            document.body.style.overflow = 'auto';
        }

        function openBlogArticle(index) {
            if (!allBlogs[index]) return;
            const blogUrl = getBlogUrl(allBlogs[index]);
            if (blogUrl) {
                window.location.href = blogUrl;
                return;
            }
            openBlogModal(index);
        }

        window.getBlogUrl = getBlogUrl;
        window.openBlogArticle = openBlogArticle;
