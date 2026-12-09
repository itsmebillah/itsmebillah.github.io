        async function loadHtmlComponents() {
            const placeholders = Array.from(document.querySelectorAll('[data-component]'));
            // Load each component independently: one failed partial must not
            // blank the whole page (the old Promise.all rejected everything
            // if any single fetch failed). Failed components get a visible
            // fallback instead of silently leaving an empty page.
            const results = await Promise.allSettled(placeholders.map(async placeholder => {
                const componentPath = placeholder.getAttribute('data-component');
                const version = document.documentElement.dataset.build || '';
                const response = await fetch(version ? `${componentPath}?v=${encodeURIComponent(version)}` : componentPath);
                if (!response.ok) throw new Error(`Component load failed: ${componentPath}`);

                return {
                    placeholder,
                    html: await response.text()
                };
            }));

            results.forEach((result, index) => {
                if (result.status === 'fulfilled') {
                    const { placeholder, html } = result.value;
                    const template = document.createElement('template');
                    template.innerHTML = html;
                    placeholder.replaceWith(template.content);
                    return;
                }
                const failed = placeholders[index];
                const componentPath = failed ? failed.getAttribute('data-component') : 'unknown component';
                console.error('Portfolio component load failure:', componentPath, result.reason);
                if (failed) {
                    failed.innerHTML = '<p class="text-sm text-gray-400" style="padding:1rem;text-align:center">This section is temporarily unavailable. Please refresh the page.</p>';
                }
            });
            const failures = results.filter(result => result.status === 'rejected');
            if (failures.length) {
                document.dispatchEvent(new CustomEvent('portfolio:components-error', { detail: failures.map(f => f.reason) }));
            }
        }

        async function initializeHtmlComponents() {
            try {
                await loadHtmlComponents();
                window.__portfolioComponentsLoaded = true;
                document.dispatchEvent(new Event('portfolio:components-loaded'));
            } catch (error) {
                console.error('Portfolio component load failure:', error);
                document.dispatchEvent(new CustomEvent('portfolio:components-error', { detail: error }));
            }
        }

        initializeHtmlComponents();
