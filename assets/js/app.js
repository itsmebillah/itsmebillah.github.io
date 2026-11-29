        async function initializePortfolioApp() {
            initializePublicTheme();
            if (typeof initializeDataIntelligenceBackground === 'function') initializeDataIntelligenceBackground();
            if (typeof applySEOConfig === 'function') applySEOConfig();
            if(typeof AOS !== 'undefined') AOS.init({ duration: 1000, once: true });
            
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

            await loadDataPipelineStream();
            replaceFontAwesomeIcons();
            initializeMobileNavigation();
            initializeFormSubmission();
            completePortfolioLoader();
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
