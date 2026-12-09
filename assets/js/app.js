        async function initializePortfolioApp() {
            initializePublicTheme();
            // Repeat visits in the same tab session skip the preloader: the
            // loader is shown once per session (first visit), then dismissed
            // immediately on later loads, including navigating back Home from
            // a blog post. Data still refreshes in the background.
            if (typeof dismissPortfolioLoaderIfShownBefore === 'function') dismissPortfolioLoaderIfShownBefore();
            if (typeof initializeDataIntelligenceBackground === 'function') initializeDataIntelligenceBackground();
            if (typeof applySEOConfig === 'function') applySEOConfig();
            
            if(typeof particlesJS !== 'undefined' && document.getElementById('particles-js')) {
                particlesJS('particles-js', {
                    particles: {
                        number: { value: 45, density: { enable: true, value_area: 800 } },
                        color: { value: "#FF6B35" },
                        shape: { type: "circle" },
                        opacity: { value: 0.35, random: true },
                        size: { value: 2.5, random: true },
                        line_linked: { enable: true, distance: 140, color: "#FF6B35", opacity: 0.2, width: 1 },
                        move: { enable: true, speed: 1.2, direction: "none", random: true, out_mode: "out" }
                    }
                });
            }

            // The chatbot needs no portfolio data, so start it before the
            // (potentially slow) data fetch; visitors can open the chat
            // while the sections are still loading.
            initializeChatbotEngine();
            updatePortfolioLoader('ai');

            // The loader must always be dismissed, even if the data pipeline
            // throws: without this, a failed fetch left the loader stuck at
            // 70% forever for first-time visitors.
            try {
                await loadDataPipelineStream();
            } finally {
                completePortfolioLoader();
            }
            replaceFontAwesomeIcons();
            initializeMobileNavigation();
            initializeFormSubmission();
        }

        function bootstrapPortfolioApp() {
            if (window.__portfolioComponentsLoaded) {
                initializePortfolioApp();
                return;
            }
            document.addEventListener('portfolio:components-loaded', initializePortfolioApp, { once: true });
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', bootstrapPortfolioApp);
        } else {
            bootstrapPortfolioApp();
        }
