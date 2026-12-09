        // Start the portfolio data request as soon as this script evaluates,
        // in parallel with the HTML component loading, instead of waiting
        // for every component partial to arrive first. loadDataPipelineStream()
        // awaits this promise; if the early start fails it falls back to a
        // normal fetch inside that function.
        // Visit context for the backend visitor log: which page, where the
        // visitor came from, any UTM tags on the link they followed, and
        // whether this browser is visiting for the first time.
        const portfolioVisitParams = () => {
            const params = { action: 'getAllData' };
            try {
                params.clientId = typeof getPortfolioClientId === 'function' ? getPortfolioClientId() : 'anonymous';
                params.view = window.location.pathname || '/';
                params.referrer = document.referrer || '';
                const search = new URLSearchParams(window.location.search || '');
                params.utm_source = search.get('utm_source') || '';
                params.utm_medium = search.get('utm_medium') || '';
                params.utm_campaign = search.get('utm_campaign') || '';
                params.isNew = typeof isNewPortfolioVisitor === 'function' && isNewPortfolioVisitor() ? '1' : '0';
            } catch (error) { /* fall through with action only */ }
            return params;
        };

        // Fetch with a hard timeout so a hung Apps Script request cannot
        // leave the loader stuck forever (the old code used a bare fetch;
        // the loader's progress floor caps at 70%, so a hang looked like a
        // frozen 70% loader). 25s covers Apps Script cold starts (10-25s).
        const PORTFOLIO_FETCH_TIMEOUT_MS = 25000;
        function fetchWithTimeout(url) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), PORTFOLIO_FETCH_TIMEOUT_MS);
            return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
        }

        const portfolioDataRequest = (() => {
            try {
                const requestParams = new URLSearchParams(portfolioVisitParams());
                const p = fetchWithTimeout(`${GAS_API_URL}?${requestParams.toString()}`);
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
                        : await fetchWithTimeout(`${GAS_API_URL}?${new URLSearchParams(portfolioVisitParams()).toString()}`);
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
                        // Guard the fallback render too: a cached payload
                        // that is present but incompatible must not throw
                        // out of here and leave the loader stuck.
                        try {
                            applyPayload(cached.data);
                        } catch (applyError) {
                            console.error('Cached payload render failure:', applyError);
                            showUnavailableState();
                            return;
                        }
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
