        function iconSvg(iconClass, className = '') {
            const icon = localIconPaths[iconClass] || localIconPaths['fa-briefcase'];
            return `<svg class="${className} fa-icon" viewBox="${icon.viewBox}" aria-hidden="true" focusable="false"><path d="${icon.path}"></path></svg>`;
        }

        function replaceFontAwesomeIcons(root = document) {
            root.querySelectorAll('i[class*="fa-"]').forEach(icon => {
                const iconClass = [...icon.classList].find(cls => localIconPaths[cls]);
                if (!iconClass) return;
                const wrapper = document.createElement('template');
                wrapper.innerHTML = iconSvg(iconClass, icon.className);
                icon.replaceWith(wrapper.content.firstElementChild);
            });
        }

        // The loader percentage used to sit at 0% until the whole portfolio
        // API response arrived, which can take 10-25s on a cold Apps Script
        // start. While real milestones are still pending, show an honest
        // time-based floor (capped at 70%) so the loader visibly advances
        // during the wait; real milestones always override it upwards.
        let portfolioLoaderStartedAt = 0;
        let portfolioLoaderFloorTimer = null;

        function portfolioLoaderTimeFloor() {
            if (!portfolioLoaderStartedAt) return 0;
            const elapsedSeconds = (Date.now() - portfolioLoaderStartedAt) / 1000;
            return Math.min(0.7, (elapsedSeconds / 14) * 0.7);
        }

        function updatePortfolioLoader(taskName) {
            // Start the waiting-progress clock on the very first call, even
            // before the loader element itself has been injected, so the
            // floor below is already running while the API fetch is in flight.
            if (!portfolioLoaderStartedAt) {
                portfolioLoaderStartedAt = Date.now();
                portfolioLoaderFloorTimer = setInterval(() => {
                    if (document.body.classList.contains('portfolio-loading') === false) {
                        clearInterval(portfolioLoaderFloorTimer);
                        portfolioLoaderFloorTimer = null;
                        return;
                    }
                    updatePortfolioLoader();
                }, 300);
            }
            if (taskName) portfolioLoaderTasks.add(taskName);
            const loader = document.getElementById('loader');
            if (!loader) return;

            const milestoneProgress = Math.min(portfolioLoaderTasks.size / portfolioLoaderTaskList.length, 1);
            const progress = Math.min(Math.max(milestoneProgress, portfolioLoaderTimeFloor()), 1);
            const plugTravel = Math.min(Math.max(window.innerWidth * 0.12, 48), 92);
            const plugShift = Math.round(progress * plugTravel);
            const cableShift = Math.round(plugShift * 0.42);
            loader.style.setProperty('--loader-progress', progress.toFixed(3));
            loader.style.setProperty('--loader-percent', `${Math.round(progress * 100)}%`);
            loader.style.setProperty('--plug-shift', `${plugShift}px`);
            loader.style.setProperty('--plug-shift-neg', `${plugShift * -1}px`);
            loader.style.setProperty('--cable-shift', `${cableShift}px`);
            loader.style.setProperty('--cable-shift-neg', `${cableShift * -1}px`);
            const percentText = document.getElementById('loaderPercent');
            if (percentText) percentText.textContent = `${Math.round(progress * 100)}%`;
            const corePercent = document.getElementById('loaderCorePercent');
            if (corePercent) corePercent.textContent = `${Math.round(progress * 100)}%`;

            const stepState = {
                sheets: portfolioLoaderTasks.has('sheets'),
                apps: portfolioLoaderTasks.has('apps'),
                ai: portfolioLoaderTasks.has('ai'),
                portfolio: ['profile', 'skills', 'projects', 'certificates', 'blogs', 'timeline'].every(task => portfolioLoaderTasks.has(task))
            };

            Object.keys(stepState).forEach(step => {
                const item = document.querySelector(`[data-loader-step="${step}"]`);
                if (item) item.classList.toggle('done', stepState[step]);
            });
        }

        function completePortfolioLoader() {
            const loader = document.getElementById('loader');
            if (!loader) return;

            if (portfolioLoaderFloorTimer) {
                clearInterval(portfolioLoaderFloorTimer);
                portfolioLoaderFloorTimer = null;
            }

            // Remember that the loader was shown, so later loads in this
            // tab session (including navigating back Home from a blog post)
            // can skip it instead of replaying the full preloader.
            try { sessionStorage.setItem('portfolioLoaderShown', '1'); } catch (_) {}

            portfolioLoaderTaskList.forEach(task => portfolioLoaderTasks.add(task));
            updatePortfolioLoader();
            loader.classList.add('loader-online');
            loader.setAttribute('aria-busy', 'false');
            const title = document.getElementById('loaderTitle');
            const subtitle = document.getElementById('loaderSubtitle');
            if (subtitle) subtitle.textContent = 'Systems connected. Launching portfolio.';
            if (title) title.textContent = '⚡ Portfolio Online';

            // Dismiss promptly once the page is ready: only a short pause so
            // the "Portfolio Online" state is visible, then fade out. The
            // old 700ms wait kept the overlay blocking the hero for no
            // reason once the data had already rendered.
            setTimeout(() => {
                loader.style.opacity = '0';
                document.body.classList.remove('portfolio-loading');
                setTimeout(() => loader.style.display = 'none', 500);
            }, 150);
        }


        // Dismiss the preloader immediately when it was already shown once
        // in this tab session. Called at app start, before the data fetch,
        // so repeat visitors never watch the loader again. The data pipeline
        // still runs and completePortfolioLoader() still executes at the end
        // (it is harmless on an already-hidden loader).
        function dismissPortfolioLoaderIfShownBefore() {
            let shownBefore = false;
            try { shownBefore = sessionStorage.getItem('portfolioLoaderShown') === '1'; } catch (_) {}
            if (!shownBefore) return;
            const loader = document.getElementById('loader');
            if (loader) {
                loader.style.display = 'none';
                loader.setAttribute('aria-busy', 'false');
            }
            document.body.classList.remove('portfolio-loading');
        }


        function initializeMobileNavigation() {
            const toggle = document.getElementById('mobileNavToggle');
            const panel = document.getElementById('mobileNavPanel');
            const links = document.querySelectorAll('.mobile-nav-link');
            if (!toggle || !panel) return;

            const closeMenu = () => {
                toggle.classList.remove('open');
                panel.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-label', 'Open navigation menu');
            };

            const openMenu = () => {
                toggle.classList.add('open');
                panel.classList.add('open');
                toggle.setAttribute('aria-expanded', 'true');
                toggle.setAttribute('aria-label', 'Close navigation menu');
            };

            toggle.addEventListener('click', (event) => {
                event.stopPropagation();
                panel.classList.contains('open') ? closeMenu() : openMenu();
            });

            links.forEach(link => link.addEventListener('click', closeMenu));
            document.addEventListener('click', (event) => {
                if (!panel.classList.contains('open')) return;
                if (panel.contains(event.target) || toggle.contains(event.target)) return;
                closeMenu();
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') closeMenu();
            });
        }

        function initializePublicTheme() {
            const storageKey = 'masumTheme';
            const root = document.documentElement;
            const controls = [...document.querySelectorAll('[data-public-theme-select]')];
            const media = window.matchMedia('(prefers-color-scheme: dark)');
            const allowed = new Set(['system', 'light', 'dark']);

            const getPreference = () => {
                const current = root.dataset.themePreference;
                return allowed.has(current) ? current : 'system';
            };

            const updateBrowserChrome = (preference) => {
                const resolved = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
                const meta = document.querySelector('meta[name="theme-color"]');
                if (meta) meta.content = resolved === 'dark' ? '#0B1120' : '#F6F8F7';
            };

            const applyPreference = (preference, persist = true) => {
                const next = allowed.has(preference) ? preference : 'system';
                const resolved = next === 'system' ? (media.matches ? 'dark' : 'light') : next;
                root.dataset.themePreference = next;
                root.dataset.theme = resolved;
                controls.forEach(control => { control.value = next; });
                updateBrowserChrome(next);
                if (persist) {
                    try { localStorage.setItem(storageKey, next); } catch (_) {}
                }
            };

            controls.forEach(control => {
                control.addEventListener('change', event => applyPreference(event.target.value));
            });
            const onSystemThemeChange = () => {
                if (getPreference() === 'system') applyPreference('system', false);
            };
            if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemThemeChange);
            else if (typeof media.addListener === 'function') media.addListener(onSystemThemeChange);
            applyPreference(getPreference(), false);
        }

