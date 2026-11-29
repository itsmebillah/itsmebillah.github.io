        // Start the portfolio data request as soon as this script evaluates,
        // in parallel with the HTML component loading, instead of waiting
        // for every component partial to arrive first. loadDataPipelineStream()
        // awaits this promise; if the early start fails it falls back to a
        // normal fetch inside that function.
        const portfolioDataRequest = (() => {
            try {
                const requestParams = new URLSearchParams({
                    action: 'getAllData',
                    clientId: typeof getPortfolioClientId === 'function' ? getPortfolioClientId() : 'anonymous'
                });
                const p = fetch(`${GAS_API_URL}?${requestParams.toString()}`);
                // Prevent an unhandled-rejection warning if this promise is
                // never awaited; awaiting it later still observes rejections.
                p.catch(() => {});
                return p;
            } catch (error) {
                return null;
            }
        })();

        // Start the loader waiting-progress clock immediately, so the
        // percentage visibly advances while the first data fetch is in flight.
        if (typeof updatePortfolioLoader === 'function') updatePortfolioLoader();

        async function loadDataPipelineStream() {
            const cacheKey = 'portfolio_public_dto_v1';
            const applyPayload = payload => {
                if (!payload || (!payload.profile && !payload.skills && !payload.projects)) {
                    throw new Error('Portfolio API returned an incompatible payload.');
                }
                window.portfolioData = payload;
                const siteFeatures = payload.siteFeatures || {};
                renderProfile(payload.profile);
                applyPortfolioContent(payload);
                applySiteFeatures(siteFeatures);
                updatePortfolioLoader('profile');
                renderSkills(payload.skills);
                updatePortfolioLoader('skills');
                renderProjects(payload.projects);
                updatePortfolioLoader('projects');
                renderCertificates(payload.certificates);
                updatePortfolioLoader('certificates');
                renderBlogs(payload.blogs);
                updatePortfolioLoader('blogs');
                renderTimeline(
                    isSiteFeatureActive(siteFeatures, 'experience') ? payload.experience : [],
                    isSiteFeatureActive(siteFeatures, 'education') ? payload.education : []
                );
                updatePortfolioLoader('timeline');
                renderFAQ(isSiteFeatureActive(siteFeatures, 'faq') ? payload.faq : []);
            };
            const readLastKnownGood = () => {
                try {
                    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
                    return cached && cached.schemaVersion === 1 && cached.data ? cached : null;
                } catch (error) {
                    return null;
                }
            };
            const showUnavailableState = () => {
                const projects = document.getElementById('otherProjectsContainer') || document.getElementById('featuredProjectsContainer');
                if (projects && !projects.children.length) {
                    projects.innerHTML = '<p class="text-sm text-gray-400">Project data is temporarily unavailable. Please try again later.</p>';
                }
            };

            // If a previous visit cached the payload, render it immediately so
            // the page is usable while the fresh fetch is still in flight.
            // The fresh response re-renders afterwards. This is what makes
            // repeat visits fast even when the Apps Script backend is cold.
            const cachedFirst = readLastKnownGood();
            let cachedRendered = false;
            if (cachedFirst) {
                try {
                    applyPayload(cachedFirst.data);
                    updatePortfolioLoader('apps');
                    updatePortfolioLoader('sheets');
                    cachedRendered = true;
                } catch (error) { /* fall through to the network fetch */ }
            }

            // Refresh the portfolio data from the network. When cached content
            // is already on screen this runs in the background: the loader
            // must not stay open for a slow round trip while the page is
            // already usable, so the caller decides whether to await it.
            const refreshPortfolioData = async () => {
                try {
                    const response = portfolioDataRequest
                        ? await portfolioDataRequest
                        : await fetch(`${GAS_API_URL}?${new URLSearchParams({ action: 'getAllData', clientId: getPortfolioClientId() }).toString()}`);
                    if (!response.ok) throw new Error(`Portfolio API request failed with status ${response.status}`);
                    updatePortfolioLoader('apps');
                    let result = await response.json();
                    if (typeof result === 'string') result = JSON.parse(result);
                    if (!result || result.success !== true || !result.data ||
                        (result.schemaVersion !== undefined && result.schemaVersion !== 1)) {
                        throw new Error('Portfolio API returned an invalid response.');
                    }
                    updatePortfolioLoader('sheets');
                    applyPayload(result.data);
                    if (result.schemaVersion === 1) {
                        try { localStorage.setItem(cacheKey, JSON.stringify(result)); } catch (error) {}
                    }
                } catch (error) {
                    console.error('Data pipeline stream sync failure:', error);
                    const cached = cachedFirst || readLastKnownGood();
                    if (cached) {
                        applyPayload(cached.data);
                        updatePortfolioLoader('apps');
                        updatePortfolioLoader('sheets');
                    } else {
                        showUnavailableState();
                    }
                }
            };

            if (cachedRendered) {
                // Cached content is already rendered: refresh in the
                // background and return now so the loader can dismiss
                // promptly instead of waiting on the network round trip.
                refreshPortfolioData();
                return;
            }
            await refreshPortfolioData();
        }
