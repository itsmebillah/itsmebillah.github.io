        function renderCertificates(certs) {
            const container = document.getElementById('certificatesContainer');
            if(!container || !certs || certs.length === 0) return;

            container.innerHTML = certs.map(c => {
                const name = escapeHtml(readObjProp(c, 'Name'));
                const org = escapeHtml(readObjProp(c, 'Organization'));
                const date = escapeHtml(readObjProp(c, 'Date'));
                const img = sanitizeUrl(readObjProp(c, 'ImageURL'), { image: true, allowImageData: true });
                const verify = sanitizeUrl(readObjProp(c, 'VerifyURL'));
                return `
                    <div class="glass rounded-3xl overflow-hidden group border border-white/5 hover:border-orange-500/40 transition duration-300">
                        <div class="relative h-48 overflow-hidden">
                            ${img ? `<img src="${escapeHtml(img)}" loading="lazy" decoding="async" width="400" height="192" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt="${name} certificate from ${org}">` : '<div class="w-full h-full bg-white/5 flex items-center justify-center text-gray-500 text-xs">Certificate image unavailable</div>'}
                            <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent flex flex-col justify-end p-4">
                                <div class="cert-overlay bg-black/65 rounded-xl px-3 py-2 backdrop-blur-[2px]">
                                    <h3 class="text-white font-bold text-sm leading-snug [text-shadow:0_1px_4px_rgba(0,0,0,0.95)]">${name}</h3>
                                    <p class="text-gray-300 text-[11px] mt-0.5 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">${org}</p>
                                </div>
                            </div>
                        </div>
                        <div class="p-4 flex justify-between items-center bg-black/10 text-[11px]">
                            <span class="text-orange-400 font-medium">${date}</span>
                            ${verify ? `<a href="${escapeHtml(verify)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-full transition"><i class="fas fa-external-link-alt mr-1"></i>Verify</a>`:''}
                        </div>
                    </div>`;
            }).join('');
        }
