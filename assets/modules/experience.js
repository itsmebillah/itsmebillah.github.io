        function renderTimeline(exp, edu) {
            const container = document.getElementById('timelineContainer');
            if(!container) return;

            // Current-role descriptions are written in the past tense in the
            // source data ("Prepared...", "analyzed..."), but a role that is
            // still held should read in the present tense. Normalize the
            // leading verbs of each clause for roles whose period includes
            // "Present". Past roles are left untouched.
            const presentTenseVerbs = {
                prepared: 'Prepare', analyzed: 'Analyze', built: 'Build', managed: 'Manage',
                automated: 'Automate', created: 'Create', developed: 'Develop', designed: 'Design',
                led: 'Lead', delivered: 'Deliver', improved: 'Improve', handled: 'Handle',
                maintained: 'Maintain', coordinated: 'Coordinate', generated: 'Generate',
                implemented: 'Implement', optimized: 'Optimize', monitored: 'Monitor',
                supported: 'Support', processed: 'Process', reviewed: 'Review', tracked: 'Track',
                validated: 'Validate', owned: 'Own', drove: 'Drive', ran: 'Run'
            };
            const toPresentTense = desc => String(desc || '').replace(/(^|,\s*|\band\s+)([A-Za-z]+)/g, (match, sep, word) => {
                const lower = word.toLowerCase();
                return presentTenseVerbs[lower] ? sep + presentTenseVerbs[lower] : match;
            });

            const unifiedList = [];
            if(exp) exp.forEach(i => unifiedList.push({...i, blockType: 'exp'}));
            if(edu) edu.forEach(i => unifiedList.push({...i, blockType: 'edu'}));
            if(unifiedList.length === 0) return;

            const treeArt = '<img class="career-tree-art" src="assets/images/career-tree-trunk.png" alt="" aria-hidden="true" loading="lazy" decoding="async">';
            container.innerHTML = treeArt + unifiedList.map(item => {
                const period = escapeHtml(readObjProp(item, 'Period'));
                const title = escapeHtml(readObjProp(item, 'Title') || readObjProp(item, 'Degree'));
                const center = escapeHtml(readObjProp(item, 'Company') || readObjProp(item, 'Institution'));
                const rawDesc = String(readObjProp(item, 'Description') || '');
                const isCurrent = /present/i.test(String(readObjProp(item, 'Period') || ''));
                const desc = escapeHtml(isCurrent ? toPresentTense(rawDesc) : rawDesc);
                const icon = sanitizeIconClass(readObjProp(item, 'Icon'));

                return `
                    <div class="timeline-item timeline-${item.blockType}" data-timeline-type="${item.blockType}">
                        <div class="timeline-content">
                            <span class="timeline-period">${period}</span>
                            <div class="timeline-icon"><i class="fas ${icon || (item.blockType === 'edu' ? 'fa-graduation-cap' : 'fa-briefcase')}"></i></div>
                            <h3 class="text-base font-bold text-white">${title}</h3>
                            <span class="timeline-company text-xs">${center}</span>
                            <p class="timeline-description text-xs mt-2 leading-relaxed text-gray-400">${desc}</p>
                        </div>
                    </div>`;
            }).join('');
        }

