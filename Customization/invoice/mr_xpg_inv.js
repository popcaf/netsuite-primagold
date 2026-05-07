/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/record', 'N/https', 'N/log', 'N/runtime', 'N/file', 'N/search'],
    (record, https, log, runtime, file, search) => {
        // --------------------------
        // Shared cache
        // --------------------------
        const _cache = Object.create(null);

        // --------------------------
        // Type map & core lookups (SINGLE source of truth)
        // --------------------------
        // CHANGED: use plain string types so we don't touch N/search at define-time
        const TYPE_MAP = {
            item: 'item',
            location: 'location',
            department: 'department',
            subsidiary: 'subsidiary',
            term: 'term',
            currency: 'currency'
            // customrecord_* : pass through unchanged
        };
        // ==== CHANGED: summary config ====
        const SUMMARY = {
            MIN_ROWS: 1,                          // create summary if total rows >= 1
            FOLDER_PARAM: 'custscript_inv_sum_folder',
            MAKE_JSON_TOO: true
        };

        // NEW at top:
        const P = { JOB_ID: 'custscript_xpg_job_id' };
        const JOB = 'customrecord_xpg_job';
        const LINE = 'customrecord_xpg_job_line';
        const F = {
            job: { status: 'custrecord_xpg_job_status' },
            line: {
                parent: 'custrecord_xpg_job_parent',
                payload: 'custrecord_xpg_line_payload',
                status: 'custrecord_xpg_line_status',
                resultId: 'custrecord_xpg_line_result_id',
                error: 'custrecord_xpg_line_error'
            }
        };

        // Add once near the top (after SUMMARY)
        function getSummaryFolderIdOrThrow() {
            const raw = runtime.getCurrentScript().getParameter({ name: SUMMARY.FOLDER_PARAM });

            // numeric param (best)
            if (raw && /^\d+$/.test(String(raw))) return Number(raw);

            // try lookup by folder NAME (optional convenience)
            const name = (raw || '').toString().trim();
            if (name) {
                const r = search.create({
                    type: 'folder',
                    filters: [['name', 'is', name], 'AND', ['isinactive', 'is', 'F']],
                    columns: ['internalid']
                }).run().getRange({ start: 0, end: 1 }) || [];
                if (r.length) return Number(r[0].getValue({ name: 'internalid' }));
            }

            // no valid folder -> fail with guidance
            throw new Error(
                `Summary folder parameter "${SUMMARY.FOLDER_PARAM}" is missing or invalid. ` +
                `Set it on the deployment to a folder INTERNAL ID (Documents → Files → File Cabinet; enable "Show Internal IDs").`
            );
        }

        function getInternal({ type, filters }) {
            const searchType = TYPE_MAP[type] || type;
            const key = `int:${searchType}:${JSON.stringify(filters || [])}`;
            if (_cache[key]) return _cache[key];
            const res = search.create({
                type: searchType,
                filters: filters || [],
                columns: ['internalid', 'name']
            }).run().getRange({ start: 0, end: 10 }) || [];
            const mapped = res.map(r => ({
                internalid: r.getValue({ name: 'internalid' }),
                name: r.getValue({ name: 'name' })
            }));
            _cache[key] = mapped;
            return mapped;
        }

        function isIdLike(v) { return v != null && String(v).trim() !== '' && /^[0-9]+$/.test(String(v)); }

        function idOrLookup(type, val) {
            if (val == null || String(val).trim() === '') return '';
            if (isIdLike(val)) return String(val);
            const res = getInternal({ type, filters: [['name', 'is', val]] });
            return res[0]?.internalid || '';
        }

        function itemIdOrLookup(val) { return idOrLookup('item', val); }

        // CHANGED: avoid search.Type.CUSTOMER at top-level time
        function getCustomerIdByName(name) {
            const key = `cust:${name}`;
            if (_cache[key]) return _cache[key];
            const res = search.create({
                type: 'customer', // CHANGED
                filters: [['entityid', 'is', name]],
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 }) || [];
            if (res.length) {
                const id = res[0].getValue({ name: 'internalid' });
                _cache[key] = id;
                return id;
            }
            throw new Error(`Customer not found for "${name}"`);
        }


        function setHeaderFieldSmart(rec, fieldId, textOrValue) {
            try { rec.setText({ fieldId, text: textOrValue }); }
            catch (_) { rec.setValue({ fieldId, value: textOrValue }); }
        }

        // --------------------------
        // Segment-safe setters
        // --------------------------
        function setSegmentSmart(rec, fieldId, segmentRecordType, rawValue) {
            if (rawValue == null || String(rawValue).trim() === '') return;
            // try ID
            if (isIdLike(rawValue)) {
                try { rec.setValue({ fieldId, value: String(rawValue) }); return; }
                catch (e) { log.debug(`setValue ${fieldId}=${rawValue} failed`, e.message || e); }
            }
            // lookup by name
            try {
                const found = getInternal({ type: segmentRecordType, filters: [['name', 'is', String(rawValue)]] });
                const id = found[0]?.internalid;
                if (id) { rec.setValue({ fieldId, value: id }); return; }
            } catch (e) { log.debug(`segment lookup failed ${fieldId}=${rawValue}`, e.message || e); }
            // last resort: text
            rec.setText({ fieldId, text: String(rawValue) });
        }

        function setLineSegmentSmart(rec, fieldId, segmentRecordType, rawValue) {
            if (rawValue == null || String(rawValue).trim() === '') return;
            if (isIdLike(rawValue)) {
                try { rec.setCurrentSublistValue({ sublistId: 'item', fieldId, value: String(rawValue) }); return; }
                catch (e) { log.debug(`setCurrentSublistValue ${fieldId}=${rawValue} failed`, e.message || e); }
            }
            try {
                const found = getInternal({ type: segmentRecordType, filters: [['name', 'is', String(rawValue)]] });
                const id = found[0]?.internalid;
                if (id) { rec.setCurrentSublistValue({ sublistId: 'item', fieldId, value: id }); return; }
            } catch (e) { log.debug(`line segment lookup failed ${fieldId}=${rawValue}`, e.message || e); }
            rec.setCurrentSublistText({ sublistId: 'item', fieldId, text: String(rawValue) });
        }

        // --------------------------
        // Tax helpers
        // --------------------------
        function findTaxCodeId(taxTextOrId) {
            if (!taxTextOrId) return '';
            if (isIdLike(taxTextOrId)) return String(taxTextOrId);
            const key = `tax:${taxTextOrId}`;
            if (_cache[key]) return _cache[key];

            let r = search.create({
                type: 'taxcode', filters: [['name', 'is', taxTextOrId]], columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 }) || [];
            if (r.length) { const id = r[0].getValue({ name: 'internalid' }); _cache[key] = id; return id; }

            r = search.create({
                type: 'salestaxitem', filters: [['name', 'is', taxTextOrId]], columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 }) || [];
            const id = r.length ? r[0].getValue({ name: 'internalid' }) : '';
            _cache[key] = id;
            return id;
        }
        function resolveTaxCodeId(pref) { return findTaxCodeId(pref) || ''; }

        // --------------------------
        // Inventory helpers
        // --------------------------
        function findInventoryNumberId(itemInternalId, numberText) {
            if (!numberText) return '';
            const key = `invnum:${itemInternalId}:${numberText}`;
            if (_cache[key]) return _cache[key];
            const r = search.create({
                type: 'inventorynumber',
                filters: [['inventorynumber', 'is', numberText], 'AND', ['item', 'anyof', itemInternalId]],
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 }) || [];
            const id = r.length ? r[0].getValue({ name: 'internalid' }) : '';
            _cache[key] = id;
            return id;
        }
        // ==== CHANGED: NEW helper to safely resolve Inventory Number ID ====
        function resolveInventoryNumberId(itemInternalId, candidate) {
            if (!candidate) return '';

            const key = `invnum2:${itemInternalId}:${candidate}`;
            if (_cache[key]) return _cache[key];

            // Always try by TEXT first (most common case)
            let id = findInventoryNumberId(itemInternalId, String(candidate));
            if (id) {
                _cache[key] = id;
                return id;
            }

            // If not found and it looks like a number, verify it's a real internal ID for this item
            if (isIdLike(candidate)) {
                const r = search.create({
                    type: 'inventorynumber',
                    filters: [
                        ['internalid', 'anyof', String(candidate)],
                        'AND',
                        ['item', 'anyof', itemInternalId]
                    ],
                    columns: ['internalid']
                }).run().getRange({ start: 0, end: 1 }) || [];

                id = r.length ? r[0].getValue({ name: 'internalid' }) : '';
                if (id) {
                    _cache[key] = id;
                    return id;
                }
            }

            // Not found
            _cache[key] = '';
            return '';
        }

        function findInventoryStatusId(statusName) {
            if (!statusName) return '';
            const key = `invstatus:${statusName}`;
            if (_cache[key]) return _cache[key];
            const r = search.create({
                type: 'inventorystatus', filters: [['name', 'is', statusName]], columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 }) || [];
            const id = r.length ? r[0].getValue({ name: 'internalid' }) : '';
            _cache[key] = id;
            return id;
        }

        // --------------------------
        // Utility
        // --------------------------
        function clearAllItemLines(invRec) {
            const count = invRec.getLineCount({ sublistId: 'item' });
            for (let i = count - 1; i >= 0; i--) invRec.removeLine({ sublistId: 'item', line: i });
        }

        // ===========================
        // HELPERS
        // ===========================
        // ---- Summary folder helpers ----
        const PARAM_FOLDER_ID = 'custscript_inv_sum_folder';

        function findFolderId() {
            // 1) Deployment param (prefer internal ID)
            const raw = runtime.getCurrentScript().getParameter({ name: PARAM_FOLDER_ID });
            if (raw && /^\d+$/.test(String(raw))) return Number(raw);

            // 2) If param is a *name*, try to resolve once
            const name = (raw || '').toString().trim();
            if (name) {
                const idFromName = lookupFolderByName(name, null); // top-level name
                if (idFromName) return idFromName;
            }

            // 3) Fallback: ensure a folder path exists and return its id
            //    Customize this path for your bundle/environment
            return getOrCreateFolderByPath('SuiteScripts/Integration/Invoices');
        }

        function lookupFolderByName(name, parentId /* number | null */) {
            const filters = parentId
                ? [['name', 'is', name], 'AND', ['parent', 'anyof', String(parentId)], 'AND', ['isinactive', 'is', 'F']]
                : [['name', 'is', name], 'AND', ['parent', 'anyof', '@NONE@'], 'AND', ['isinactive', 'is', 'F']];

            const r = search.create({
                type: 'folder',
                filters,
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 }) || [];

            return r.length ? Number(r[0].getValue({ name: 'internalid' })) : 0;
        }

        function getOrCreateFolderByPath(pathStr) {
            const parts = String(pathStr || '').split('/').filter(Boolean);
            if (!parts.length) throw new Error('getOrCreateFolderByPath: empty path');

            let parentId = null; // null == top level
            for (const name of parts) {
                // find child folder with this name under parentId
                let id = lookupFolderByName(name, parentId);
                if (!id) {
                    // create it
                    const rec = record.create({ type: record.Type.FOLDER });
                    rec.setValue({ fieldId: 'name', value: name });
                    if (parentId) rec.setValue({ fieldId: 'parent', value: parentId });
                    id = Number(rec.save());
                }
                parentId = id;
            }
            return parentId; // id of the deepest folder
        }

        let jobId;

        // --------------------------
        // getInputData
        // --------------------------
        const getInputData = () => {
            // try {
            //     const fileId = runtime.getCurrentScript().getParameter({ name: 'custscript_payload_file_id' });
            //     if (!fileId) throw new Error('Missing file parameter custscript_payload_file_id');
            //     const data = JSON.parse(file.load({ id: fileId }).getContents());
            //     if (!Array.isArray(data) || !data.length) { log.error('Input JSON invalid', 'Expected non-empty array'); return []; }
            //     return data;
            // } catch (err) { log.error('getInputData failed', err); return []; }

            jobId = runtime.getCurrentScript().getParameter(P.JOB_ID);
            if (!jobId) throw new Error('Missing jobId param');
            return search.create({
                type: LINE,
                filters: [[F.line.parent, 'is', jobId]],
                columns: ['internalid', F.line.payload, F.line.status]
            });
        };

        // --------------------------
        // map
        // --------------------------
        const map = (ctx) => {
            const row = JSON.parse(ctx.value);
            const lineId = row.id;
            const statusVal = row.values[F.line.status]; // text or id string depending on field type
            if (statusVal && String(statusVal).toUpperCase() !== 'PENDING') {
                // already processed; skip
                return;
            }
            const payloadStr = row.values[F.line.payload];

            let obj = {};
            try { obj = JSON.parse(payloadStr || '{}'); } catch (_) { }

            // derive common flags from payload
            const hasItems = Array.isArray(obj.items) && obj.items.length > 0;
            const lineMode = (obj.line_mode || obj.lineMode || (hasItems ? 'replace' : 'skip'));
            const internalId = obj.internalid;

            let invoiceId;          // will be set on success
            let isUpdate = false;

            try {
                // ---------- HEADER-ONLY UPDATE ----------
                if (internalId && (lineMode === 'skip' || !hasItems)) {
                    const values = {};
                    for (const k of Object.keys(obj || {})) {
                        if (['internalid', 'id', 'items', 'line_mode', 'lineMode'].includes(k)) continue;
                        if (k === 'cseg_xpm_product_bn') values[k] = idOrLookup('customrecord_cseg_xpm_product_bn', obj[k]);
                        else if (k === 'csegtaxbranch') values[k] = idOrLookup('customrecord_csegtaxbranch', obj[k]);
                        else if (k === 'department') values[k] = idOrLookup('department', obj[k]);
                        else if (k === 'location') values[k] = idOrLookup('location', obj[k]);
                        else if (k === 'cseg_pm_channel') values[k] = idOrLookup('customrecord_cseg_pm_channel', obj[k]);
                        else values[k] = obj[k];
                    }
                    values.custbody_pm_create_from_api = true;

                    record.submitFields({
                        type: 'invoice',
                        id: internalId,
                        values,
                        options: { enableSourcing: true, ignoreMandatoryFields: true }
                    });

                    invoiceId = String(internalId);  // <-- IMPORTANT
                    log.audit('Invoice Updated (header-only)', `ID: ${invoiceId}`);

                    // Mark SUCCESS on job line
                    record.submitFields({
                        type: LINE,
                        id: lineId,
                        values: { [F.line.status]: 'SUCCESS', [F.line.resultId]: invoiceId, [F.line.error]: '' }
                    });

                    // If you still want reduce() CSV/JSON totals, emit an ALL row:
                    ctx.write({
                        key: 'ALL',
                        value: JSON.stringify({
                            action: 'updated',
                            id: invoiceId,
                            entity: obj.entity || '',
                            memo: obj.memo || '',
                            externalref: obj.tranid || obj.externalid || ''
                        })
                    });
                    // Also handy for summarize() counters:
                    ctx.write({ key: 'success', value: 1 });
                    return;
                }

                // ---------- FULL CREATE / UPDATE ----------
                let invoice;
                if (internalId) {
                    invoice = record.load({ type: 'invoice', id: internalId, isDynamic: true });
                    isUpdate = true;
                    if (lineMode === 'replace' && hasItems) clearAllItemLines(invoice);
                } else {
                    if (!hasItems) throw new Error('Cannot create invoice without item lines.');
                    invoice = record.create({ type: 'invoice', isDynamic: true });
                }

                // HEADER
                const H = obj;
                if (H.entity) invoice.setValue({ fieldId: 'entity', value: getCustomerIdByName(H.entity) });
                if (H.subsidiary) invoice.setValue({ fieldId: 'subsidiary', value: idOrLookup('subsidiary', H.subsidiary) });
                if (H.location) invoice.setValue({ fieldId: 'location', value: idOrLookup('location', H.location) });
                if (H.terms) invoice.setValue({ fieldId: 'terms', value: idOrLookup('term', H.terms) });
                if (H.currency) invoice.setValue({ fieldId: 'currency', value: idOrLookup('currency', H.currency) });
                if (H.csegtaxbranch) invoice.setValue({ fieldId: 'csegtaxbranch', value: idOrLookup('customrecord_csegtaxbranch', H.csegtaxbranch) });
                if (H.cseg_xpm_product_bn) setSegmentSmart(invoice, 'cseg_xpm_product_bn', 'customrecord_cseg_xpm_product_bn', H.cseg_xpm_product_bn);
                if (H.cseg_pm_channel) setSegmentSmart(invoice, 'cseg_pm_channel', 'customrecord_cseg_pm_channel', H.cseg_pm_channel);

                for (const k of Object.keys(H)) {
                    if (['internalid', 'id', 'items', 'line_mode', 'lineMode', 'entity', 'subsidiary', 'location', 'terms', 'currency', 'csegtaxbranch', 'cseg_xpm_product_bn', 'cseg_pm_channel'].includes(k)) continue;
                    try { setHeaderFieldSmart(invoice, k, H[k]); } catch (_) { }
                }
                invoice.setValue({ fieldId: 'custbody_pm_create_from_api', value: true });

                // LINES
                if (hasItems) {
                    const defaultTaxText = runtime.getCurrentScript().getParameter({ name: 'custscript_default_taxcode_text' }) || '';
                    for (let i = 0; i < obj.items.length; i++) {
                        const L = obj.items[i];
                        const itemName = L.item;

                        invoice.selectNewLine({ sublistId: 'item' });

                        if (itemName === 'Subtotal' || String(itemName) === '-2') {
                            invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'item', value: -2 });
                            invoice.commitLine({ sublistId: 'item' });
                            continue;
                        }

                        // 1) Item
                        const itemId = itemIdOrLookup(itemName);
                        if (!itemId) throw new Error(`Line ${i}: item not found: ${itemName}`);
                        invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'item', value: itemId });

                        // 2) Basics
                        if (L.quantity != null) invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'quantity', value: Number(L.quantity) || 1 });
                        if (L.location) invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'location', value: idOrLookup('location', L.location) });
                        if (L.department) invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'department', value: idOrLookup('department', L.department) });
                        if (L.cseg_xpm_product_bn) setLineSegmentSmart(invoice, 'cseg_xpm_product_bn', 'customrecord_cseg_xpm_product_bn', L.cseg_xpm_product_bn);
                        if (L.cseg_pm_channel) setLineSegmentSmart(invoice, 'cseg_pm_channel', 'customrecord_cseg_pm_channel', L.cseg_pm_channel);

                        // ✅ set your custom column (free-form text → use value, not text)
                        if (L.custcol_pm_invoice_sal_number != null) {
                            invoice.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_pm_invoice_sal_number',
                                value: String(L.custcol_pm_invoice_sal_number)
                            });
                        }

                        // 3) Tax
                        let taxPref = L.taxcode;
                        if (!taxPref && itemName === 'Discount') taxPref = 'NONVAT:NON VAT';
                        if (!taxPref && defaultTaxText) taxPref = defaultTaxText;
                        const taxId = taxPref ? resolveTaxCodeId(taxPref) : '';
                        if (taxId) invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'taxcode', value: taxId });

                        // 4) Price/Rate
                        if (L.price === 'Custom') invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'price', value: -1 });
                        if (L.amount != null) {
                            const qty = Number(L.quantity) || 1;
                            invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'rate', value: Number(L.amount) / qty });
                        }

                        // 5) Inventory detail
                        const invDetail = (L.inventorydetail && Array.isArray(L.inventorydetail) && L.inventorydetail[0]?.inventoryassignment)
                            ? L.inventorydetail[0].inventoryassignment : [];
                        if (Array.isArray(invDetail) && invDetail.length > 0) {
                            const subrec = invoice.getCurrentSublistSubrecord({ sublistId: 'item', fieldId: 'inventorydetail' });
                            const lineItemId = invoice.getCurrentSublistValue({ sublistId: 'item', fieldId: 'item' });
                            if (!lineItemId) throw new Error('Item not set before inventory detail');

                            invDetail.forEach((a, idx) => {
                                subrec.selectNewLine({ sublistId: 'inventoryassignment' });
                                const q = (a.quantity != null) ? Number(a.quantity) : 1;
                                subrec.setCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'quantity', value: q });

                                const invText = a.issueinventorynumber || a.inventorynumber || a.serial || a.lot || a.receiptinventorynumber;
                                if (!invText) throw new Error(`Line ${i} assign ${idx}: missing inventory number`);

                                const invId = resolveInventoryNumberId(lineItemId, String(invText));
                                if (!invId) throw new Error(`Line ${i} assign ${idx}: inventory number not found for item ${lineItemId}: ${invText}`);

                                subrec.setCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', value: invId });

                                if (a.inventorystatus) {
                                    const st = isIdLike(a.inventorystatus) ? String(a.inventorystatus) : findInventoryStatusId(String(a.inventorystatus));
                                    if (st) subrec.setCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'inventorystatus', value: st });
                                }
                                subrec.commitLine({ sublistId: 'inventoryassignment' });
                            });
                        }

                        // 6) Final tax safety
                        let lineTaxId = invoice.getCurrentSublistValue({ sublistId: 'item', fieldId: 'taxcode' });
                        if (!lineTaxId && taxPref) {
                            const again = resolveTaxCodeId(taxPref);
                            if (again) {
                                invoice.setCurrentSublistValue({ sublistId: 'item', fieldId: 'taxcode', value: again });
                                lineTaxId = again;
                            }
                        }
                        if (!lineTaxId) throw new Error(`Please enter value(s) for: Tax Code (line ${i + 1})`);

                        invoice.commitLine({ sublistId: 'item' });
                    }
                }

                // Save
                if (!isUpdate && !invoice.getLineCount({ sublistId: 'item' })) {
                    throw new Error('Cannot save a new invoice without at least one line.');
                }
                invoiceId = String(invoice.save({ enableSourcing: true, ignoreMandatoryFields: true }));
                log.audit(isUpdate ? 'Invoice Updated' : 'Invoice Created', `ID: ${invoiceId}`);

                // Post-save: tax1amt
                if (hasItems) {
                    try {
                        const r = record.load({ type: 'invoice', id: invoiceId, isDynamic: true });
                        const items = obj.items || [];
                        for (let i = 0; i < items.length; i++) {
                            if (Object.prototype.hasOwnProperty.call(items[i], 'tax1amt')) {
                                r.selectLine({ sublistId: 'item', line: i });
                                r.setCurrentSublistValue({ sublistId: 'item', fieldId: 'tax1amt', value: items[i].tax1amt });
                                r.commitLine({ sublistId: 'item' });
                            }
                        }
                        r.save({ enableSourcing: true, ignoreMandatoryFields: true });
                    } catch (e) { log.error('Post-save tax1amt update failed', e.message || e); }
                }

                // Mark SUCCESS on job line
                record.submitFields({
                    type: LINE,
                    id: lineId,
                    values: { [F.line.status]: 'SUCCESS', [F.line.resultId]: invoiceId, [F.line.error]: '' }
                });

                // Optional: feed reduce() CSV/JSON
                ctx.write({
                    key: 'ALL',
                    value: JSON.stringify({
                        action: isUpdate ? 'updated' : 'created',
                        id: invoiceId || internalId || '',
                        entity: obj.entity || '',
                        memo: obj.memo || '',
                        externalref: obj.tranid || obj.externalid || ''
                    })
                });
                ctx.write({ key: 'success', value: 1 });

            } catch (err) {
                log.error('Error in map()', { lineId, err: err && (err.message || String(err)) });

                // Mark FAILED on job line
                try {
                    record.submitFields({
                        type: LINE,
                        id: lineId,
                        values: { [F.line.status]: 'FAILED', [F.line.error]: String(err && (err.message || err)) }
                    });
                } catch (e2) {
                    log.error('Failed to mark job line FAILED', { lineId, err: e2 && (e2.message || String(e2)) });
                }

                // Optional: feed reduce() CSV/JSON
                try {
                    ctx.write({
                        key: 'ALL',
                        value: JSON.stringify({
                            action: 'failed',
                            id: (obj && obj.internalid) || '',
                            entity: (obj && obj.entity) || '',
                            memo: (obj && obj.memo) || '',
                            externalref: (obj && (obj.tranid || obj.externalid)) || '',
                            message: (err && (err.message || String(err))) || 'Unknown error'
                        })
                    });
                } catch (_) { }

                ctx.write({ key: 'failed', value: 1 });
            }
        };


        const reduce = (context) => {
            // We expect a single key 'ALL' from map()
            const created = [];
            const updated = [];
            const failed = [];

            (context.values || []).forEach(v => {
                try {
                    const row = JSON.parse(v);
                    const base = {
                        id: row.id || '',
                        entity: row.entity || '',
                        memo: row.memo || '',
                        externalref: row.externalref || ''
                    };
                    if (row.action === 'created') created.push(base);
                    else if (row.action === 'updated') updated.push(base);
                    else failed.push({ ...base, message: row.message || '' });
                } catch (_) {
                    failed.push({ id: '', entity: '', memo: '', externalref: '', message: `Unparseable reduce row: ${String(v)}` });
                }
            });

            function toCsv(rows, headers) {
                const esc = s => {
                    const t = String(s == null ? '' : s);
                    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
                };
                const header = headers.join(',');
                const lines = rows.map(r => headers.map(h => esc(r[h])).join(','));
                return [header].concat(lines).join('\n');
            }

            let folderId;
            try {
                folderId = findFolderId();  // will use param if present; otherwise create/resolve the fallback path
            } catch (e) {
                log.error('Summary folder not set/created', e.message || e);
                context.write({
                    key: 'SUMMARY',
                    value: JSON.stringify({
                        created: created.length,
                        updated: updated.length,
                        failed: failed.length,
                        csvId: '',
                        jsonId: ''
                    })
                });
                return;
            }


            const nowIso = new Date().toISOString().replace(/[:.]/g, '').replace('T', '_').slice(0, 15);
            const baseName = `invoice_run_${nowIso}`;
            const totalRows = created.length + updated.length + failed.length;

            let csvId = '', jsonId = '';

            if (totalRows >= (SUMMARY.MIN_ROWS || 1)) {
                const csvParts = [];
                csvParts.push('=== CREATED ===', toCsv(created, ['id', 'entity', 'externalref', 'memo']), '');
                csvParts.push('=== UPDATED ===', toCsv(updated, ['id', 'entity', 'externalref', 'memo']), '');
                csvParts.push('=== FAILED ===', toCsv(failed, ['id', 'entity', 'externalref', 'memo', 'message']), '');

                const csvContent = csvParts.join('\n');

                try {
                    const f = file.create({
                        name: `${baseName}.csv`,
                        fileType: file.Type.CSV,
                        contents: csvContent,
                        folder: folderId
                    });
                    csvId = f.save();
                    log.audit('Summary CSV saved', { fileId: csvId, folderId });
                } catch (e) {
                    log.error('Failed to save summary CSV', e.message || e);
                }

                if (SUMMARY.MAKE_JSON_TOO) {
                    try {
                        const jf = file.create({
                            name: `${baseName}.json`,
                            fileType: file.Type.JSON,
                            contents: JSON.stringify({
                                created, updated, failed,
                                totals: { created: created.length, updated: updated.length, failed: failed.length, total: totalRows }
                            }, null, 2),
                            folder: folderId
                        });
                        jsonId = jf.save();
                        log.audit('Summary JSON saved', { fileId: jsonId, folderId });
                    } catch (e) {
                        log.error('Failed to save summary JSON', e.message || e);
                    }
                }
            }

            // Hand small totals to summarize()
            context.write({
                key: 'SUMMARY',
                value: JSON.stringify({
                    created: created.length,
                    updated: updated.length,
                    failed: failed.length,
                    csvId,
                    jsonId
                })
            });
        };


        const summarize = (summary) => {
            try {
                let ok = 0, ko = 0;
                if (summary.output && summary.output.iterator) {
                    summary.output.iterator().each((k, v) => {
                        if (k === 'success') ok += +v;
                        if (k === 'failed') ko += +v;
                        return true;
                    });
                }

                if (summary.inputSummary && summary.inputSummary.error) {
                    log.error('input error', summary.inputSummary.error);
                }
                if (summary.mapSummary && summary.mapSummary.errors) {
                    summary.mapSummary.errors.iterator().each((k, e) => { log.error('map error', { k, e }); return true; });
                }
                if (summary.reduceSummary && summary.reduceSummary.errors) {
                    summary.reduceSummary.errors.iterator().each((k, e) => { log.error('reduce error', { k, e }); return true; });
                }

                // mark job COMPLETE (or set ERROR if you want when ko > 0)
                if (jobId) {
                    record.submitFields({
                        type: JOB,
                        id: jobId,
                        values: { [F.job.status]: 'COMPLETE' }
                    });
                }

                log.audit('MR Totals', { success: ok, failed: ko, seconds: summary.seconds, usage: summary.usage, yields: summary.yields });
            } catch (e) {
                log.error('summarize failed', e.message || e);
            }
        };

        return { getInputData, map, reduce, summarize };
    });
