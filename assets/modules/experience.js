        function renderTimeline(exp, edu) {
            const container = document.getElementById('timelineContainer');
            if(!container) return;

            // Current-role descriptions are written in the past tense in the
            // source data ("Prepared...", "analyzed..."), but a role that is
            // still held should read in the present tense. Normalize the
            // leading verbs of each clause for roles whose period includes
            // "Present". Past roles are left untouched.
            const presentTenseVerbs = {
                prepared: 'prepare', analyzed: 'analyze', built: 'build', managed: 'manage',
                automated: 'automate', created: 'create', developed: 'develop', designed: 'design',
                led: 'lead', delivered: 'deliver', improved: 'improve', handled: 'handle',
                maintained: 'maintain', coordinated: 'coordinate', generated: 'generate',
                implemented: 'implement', optimized: 'optimize', monitored: 'monitor',
                supported: 'support', processed: 'process', reviewed: 'review', tracked: 'track',
                validated: 'validate', owned: 'own', drove: 'drive', ran: 'run'
            };
            // Match the leading verb of each clause, including after ", and "
            // (the old pattern captured "and" and skipped the verb after it).
            // Verbs stay lowercase; only the first letter of the whole
            // description is capitalized, so mid-sentence verbs read naturally.
            const toPresentTense = desc => {
                const converted = String(desc || '').replace(/(^|,\s*(?:and\s+)?|\band\s+)([A-Za-z]+)/g, (match, sep, word) => {
                    const lower = word.toLowerCase();
                    return presentTenseVerbs[lower] ? sep + presentTenseVerbs[lower] : match;
                });
                return converted ? converted.charAt(0).toUpperCase() + converted.slice(1) : converted;
            };

            const unifiedList = [];
            if(exp) exp.forEach(i => unifiedList.push({...i, blockType: 'exp'}));
            if(edu) edu.forEach(i => unifiedList.push({...i, blockType: 'edu'}));
            if(unifiedList.length === 0) return;

            // Parse a start/end year from a Period like "June 2026 – Present" or "2018 – 2022".
            const parseYears = (period) => {
                const years = String(period || '').match(/\d{4}/g) || [];
                const start = years.length ? parseInt(years[0], 10) : 0;
                let end = 9999;
                if (years.length > 1) end = parseInt(years[1], 10);
                else if (!/present/i.test(String(period || ''))) end = start;
                return { start, end };
            };
            unifiedList.forEach(item => { item._years = parseYears(readObjProp(item, 'Period')); });
            // Oldest first (bottom of the tree), then reverse so the newest is at the top.
            unifiedList.sort((a, b) => (a._years.start - b._years.start) || (a._years.end - b._years.end));
            const ordered = unifiedList.slice().reverse();
            const total = ordered.length;

            // Real tree trunk (from the approved demo v3): thick, tapered, bark gradient,
            // vertical bark streaks, a knot, roots at the base, ground line, and a bare
            // young green shoot at the very top curving up-left. Branches are drawn by
            // CSS (.timeline-item::before) so they always line up with their leaf.
            const treeArt = '<svg class="career-tree-art" viewBox="170 0 220 1180" preserveAspectRatio="none" aria-hidden="true">'
                + '<defs><linearGradient id="careerBark" x1="0" y1="0" x2="1" y2="0">'
                + '<stop offset="0" stop-color="#5d3a1a"/><stop offset=".35" stop-color="#8b5a2b"/>'
                + '<stop offset=".6" stop-color="#a06a35"/><stop offset="1" stop-color="#4e2f14"/>'
                + '</linearGradient></defs>'
                + '<path d="M252 1170 C 230 1160, 205 1162, 185 1172 L 200 1178 C 225 1172, 245 1174, 258 1178 Z" fill="#5d3a1a"/>'
                + '<path d="M308 1170 C 330 1160, 355 1162, 375 1172 L 360 1178 C 335 1172, 315 1174, 302 1178 Z" fill="#5d3a1a"/>'
                + '<line x1="180" y1="1174" x2="380" y2="1174" stroke="#7c4a12" stroke-width="4" stroke-linecap="round"/>'
                + '<path fill="url(#careerBark)" d="M252 1170 C 258 1060, 250 980, 262 900 C 270 830, 258 760, 268 680 C 276 610, 264 540, 272 460 C 278 390, 268 320, 274 250 C 278 190, 272 130, 276 82 L 288 82 C 286 130, 292 190, 288 250 C 284 320, 294 390, 288 460 C 282 540, 294 610, 286 680 C 278 760, 290 830, 282 900 C 274 980, 284 1060, 308 1170 Z"/>'
                + '<path d="M272 1150 C 268 1000, 276 850, 270 700 C 266 560, 274 420, 270 280" fill="none" stroke="#4e2f14" stroke-width="2.5" opacity=".55"/>'
                + '<path d="M290 1150 C 292 1010, 284 860, 290 720 C 294 580, 286 430, 290 300" fill="none" stroke="#6b4423" stroke-width="2" opacity=".5"/>'
                + '<path d="M280 900 C 278 820, 282 740, 280 660" fill="none" stroke="#3d2410" stroke-width="2" opacity=".45"/>'
                + '<ellipse cx="281" cy="600" rx="5" ry="8" fill="#4e2f14" opacity=".6"/>'
                + '<path d="M282 82 C 272 52, 252 32, 226 14" fill="none" stroke="#7ba23f" stroke-width="4" stroke-linecap="round"/>'
                + '<circle cx="226" cy="14" r="5" fill="#7ba23f"/>'
                + '</svg>';

            container.innerHTML = treeArt + ordered.map((item, index) => {
                const num = total - index; // 1 = oldest (bottom leaf), total = newest (top leaf)
                const period = escapeHtml(readObjProp(item, 'Period'));
                const title = escapeHtml(readObjProp(item, 'Title') || readObjProp(item, 'Degree'));
                const center = escapeHtml(readObjProp(item, 'Company') || readObjProp(item, 'Institution'));
                const rawDesc = String(readObjProp(item, 'Description') || '');
                const isCurrent = /present/i.test(String(readObjProp(item, 'Period') || ''));
                const desc = escapeHtml(isCurrent ? toPresentTense(rawDesc) : rawDesc);
                const tag = item.blockType === 'edu' ? 'Education' : 'Experience';

                return `
                    <div class="timeline-item timeline-${item.blockType}" data-timeline-type="${item.blockType}">
                        <div class="timeline-content">
                            <span class="leaf-num" aria-hidden="true">${num}</span>
                            <span class="timeline-period">${period}</span>
                            <h3 class="text-base font-bold">${title}</h3>
                            <span class="timeline-company text-xs">${center}</span>
                            <p class="timeline-description text-xs mt-2 leading-relaxed">${desc}</p>
                            <span class="leaf-tag">${tag}</span>
                        </div>
                    </div>`;
            }).join('');
        }


