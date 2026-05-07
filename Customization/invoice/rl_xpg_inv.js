/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/file', 'N/log', 'N/runtime', 'N/search', 'N/task', 'N/record'],
    (file, log, runtime, search, task, record) => {

        const LOGICAL_NAME = 'invoices.json';
        const MR_SCRIPT_ID = 'customscript_rm_xpg_inv';
        const MR_PARAM_ID = 'custscript_payload_file_id';
        const PARAM_FOLDER_ID = 'custscript_inv_folder_id';
        const PARAM_TARGET_NAME = 'custscript_inv_fixed_name';

        // NEW: custom records + fields
        const JOB = 'customrecord_xpg_job';
        const LINE = 'customrecord_xpg_job_line';
        const MR_PARAM_JOB_ID = 'custscript_xpg_job_id'; // MR param to accept

        const F = {
            job: {
                status: 'custrecord_xpg_job_status',
                started: 'custrecord_xpg_job_started',
                taskId: 'custrecord_xpg_job_taskid'
            },
            line: {
                parent: 'custrecord_xpg_job_parent',
                extref: 'custrecord_xpg_line_extref',
                payload: 'custrecord_xpg_line_payload',
                status: 'custrecord_xpg_line_status',
                resultId: 'custrecord_xpg_line_result_id',
                error: 'custrecord_xpg_line_error'
            }
        };

        function coerceInt(v, dflt) { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : dflt; }

        // --- FIXED: use N/record to create folders ---
        const getOrCreateFolderByPath = (pathStr) => {
            const parts = (pathStr || '').split('/').filter(Boolean);
            if (!parts.length) return null;

            let parentId = null; // null/undefined means root of File Cabinet

            parts.forEach((name) => {
                // Build filters depending on whether we’re at root or nested
                const filters = parentId
                    ? [['name', 'is', name], 'AND', ['parent', 'anyof', parentId]]
                    : [['name', 'is', name], 'AND', ['parent', 'isempty', '']];

                const existing = search.create({
                    type: 'folder',
                    filters,
                    columns: ['internalid']
                }).run().getRange({ start: 0, end: 1 });

                if (existing && existing.length) {
                    parentId = existing[0].getValue('internalid');
                } else {
                    const f = record.create({ type: record.Type.FOLDER });
                    f.setValue({ fieldId: 'name', value: name });
                    if (parentId) f.setValue({ fieldId: 'parent', value: parentId });
                    parentId = f.save();
                }
            });

            return parentId;
        };

        const findFolderId = () => {
            const s = runtime.getCurrentScript();
            const paramFolderId = s.getParameter({ name: PARAM_FOLDER_ID });
            if (paramFolderId) return +paramFolderId;

            // Fallback path you can customize per bundle
            return getOrCreateFolderByPath('SuiteScripts/Integration/Invoices');
        };

        const resolveTargetName = () =>
            runtime.getCurrentScript().getParameter({ name: PARAM_TARGET_NAME }) || LOGICAL_NAME;

        const deleteAllWithNameInFolder = (name, folderId) => {
            const rows = search.create({
                type: 'file',
                filters: [['name', 'is', name], 'AND', ['folder', 'anyof', folderId]],
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 400 });

            (rows || []).forEach(r => { try { file.delete({ id: r.getValue('internalid') }); } catch (e) { } });
        };

        function normalizeJobId(input) {
            if (!input || typeof input !== 'object') return '';
            const j = input.jobId ?? input.jobid ?? input.JobId ?? input.JobID;
            return (j == null) ? '' : String(j).trim();
        }

        // const post = (requestBody) => {
        //     try {
        //         const bodyStr = (typeof requestBody === 'string') ? requestBody : JSON.stringify(requestBody);
        //         let data; try { data = JSON.parse(bodyStr); } catch (e) { throw new Error('Body is not valid JSON'); }
        //         if (!Array.isArray(data) || data.length === 0) throw new Error('Expected a non-empty JSON array of invoices');

        //         const folderId = findFolderId();
        //         if (!folderId) throw new Error('Target folder could not be resolved/created');

        //         const targetName = resolveTargetName();

        //         deleteAllWithNameInFolder(targetName, folderId);

        //         const f = file.create({
        //             name: targetName,
        //             fileType: file.Type.PLAINTEXT, // .json extension OK
        //             folder: folderId,
        //             contents: bodyStr,
        //             isOnline: false
        //         });
        //         const newFileId = f.save();

        //         const mr = task.create({
        //             taskType: task.TaskType.MAP_REDUCE,
        //             scriptId: MR_SCRIPT_ID,
        //             params: { [MR_PARAM_ID]: newFileId }
        //             // no deploymentId => portable
        //         });
        //         const taskId = mr.submit();

        //         return { status: 'queued', taskId, fileId: newFileId, fileName: targetName, count: data.length };
        //     } catch (e) {
        //         log.error('RESTlet error', e);
        //         return { status: 'error', message: e.message || String(e) };
        //     }
        // };

        // REPLACE your current `post()` body from “find folder / create file / mr.submit()” with:
        const post = (requestBody) => {
            try {
                // If body is an object with jobId/jobid => route to status lookup
                if (requestBody && !Array.isArray(requestBody)) {
                    const jobIdFromBody = normalizeJobId(requestBody);
                    if (jobIdFromBody) {
                        // you already have get(params). Reuse it:
                        return get({ jobId: jobIdFromBody, status: requestBody.status, include: requestBody.include, page: requestBody.page, limit: requestBody.limit });
                    }
                }
                
                const bodyStr = (typeof requestBody === 'string') ? requestBody : JSON.stringify(requestBody);
                const rows = JSON.parse(bodyStr);
                if (!Array.isArray(rows) || rows.length === 0) {
                    throw new Error('Expected a non-empty JSON array');
                }

                // 1) Create job header
                const jobRec = record.create({ type: JOB });
                jobRec.setValue({ fieldId: 'name', value: `Invoice Job - ${new Date().toISOString()}` }); // <-- ADD
                jobRec.setValue({ fieldId: F.job.status, value: 'PENDING' });
                jobRec.setValue({ fieldId: F.job.started, value: new Date() });
                const jobId = jobRec.save();

                // 2) Create job lines (one per row)
                for (const r of rows) {
                    const lineRec = record.create({ type: LINE });
                    lineRec.setValue({ fieldId: 'name', value: (r.extRef || r.externalid || r.tranid || 'Row') }); // <-- ADD
                    lineRec.setValue({ fieldId: F.line.parent, value: jobId });
                    lineRec.setValue({ fieldId: F.line.extref, value: r.extRef || r.externalid || r.tranid || '' });
                    lineRec.setValue({ fieldId: F.line.payload, value: JSON.stringify(r) });
                    lineRec.setValue({ fieldId: F.line.status, value: 'PENDING' });
                    lineRec.save();
                }


                // 3) Start MR with jobId param
                const mr = task.create({
                    taskType: task.TaskType.MAP_REDUCE,
                    scriptId: MR_SCRIPT_ID,
                    params: { [MR_PARAM_JOB_ID]: jobId }
                });
                const taskId = mr.submit();

                // 4) Mark job RUNNING + store taskId
                record.submitFields({
                    type: JOB,
                    id: jobId,
                    values: { [F.job.status]: 'RUNNING', [F.job.taskId]: taskId }
                });

                return { success: true, mode: 'async', jobId, taskId, accepted: rows.length };
            } catch (e) {
                log.error('RESTlet error', e);
                return { success: false, message: e.message || String(e) };
            }
        };

        const get = (params) => {
            try {
                const jobId = params && params.jobId ? String(params.jobId) : '';
                const lineId = params && params.lineId ? String(params.lineId) : '';
                const extRef = params && params.extRef ? String(params.extRef) : '';
                const status = params && params.status ? String(params.status).toUpperCase() : ''; // 'PENDING'|'SUCCESS'|'FAILED'
                const includePayload = String(params && params.include || '').toLowerCase() === 'payload';
                const page = coerceInt(params && params.page, 1);
                const limit = Math.min(coerceInt(params && params.limit, 200), 1000); // hard cap

                // --- Build filters ---
                const filters = [];
                if (jobId) filters.push([F.line.parent, 'is', jobId]);
                if (lineId) filters.push(['internalid', 'anyof', lineId]);
                if (extRef) filters.push([F.line.extref, 'is', extRef]);

                // NOTE: if your status field is a free-text field, use 'is'.
                // If it's a List/Record, replace 'is' with 'anyof' + resolve internal id of the option.
                if (status) filters.push([F.line.status, 'is', status]);

                if (filters.length === 0) {
                    return { success: false, message: 'Provide at least one of jobId, lineId, or extRef' };
                }

                // --- Columns (always include status/resultId/error/extRef; payload optional) ---
                const columns = [
                    'internalid',
                    F.line.extref,
                    F.line.status,
                    F.line.resultId,
                    F.line.error
                ];
                if (includePayload) columns.push(F.line.payload);

                // --- Run paged search ---
                const s = search.create({ type: LINE, filters, columns });
                const paged = s.runPaged({ pageSize: limit });
                const pageIndex = Math.max(0, page - 1);
                const pageObj = paged.fetch({ index: Math.min(pageIndex, Math.max(0, paged.pageRanges.length - 1)) });

                // --- Map results ---
                const results = pageObj.data.map(r => {
                    const row = {
                        lineId: r.getValue({ name: 'internalid' }),
                        extRef: r.getValue({ name: F.line.extref }),
                        status: r.getValue({ name: F.line.status }),
                        recordId: r.getValue({ name: F.line.resultId }) || null,
                        message: r.getValue({ name: F.line.error }) || null
                    };

                    if (includePayload) {
                        let payloadStr = r.getValue({ name: F.line.payload }) || '';
                        // If you used FILE:<id> spillover, resolve it here:
                        if (payloadStr.indexOf('FILE:') === 0) {
                            const fid = String(payloadStr).split(':')[1];
                            if (fid) {
                                try { payloadStr = file.load({ id: fid }).getContents(); }
                                catch (e) { payloadStr = ''; }
                            }
                        }
                        row.payload = payloadStr; // raw JSON string (client can parse)
                    }
                    return row;
                });

                // optional: return job header when querying by jobId
                let jobHeader = null;
                if (jobId) {
                    try {
                        const j = record.load({ type: JOB, id: jobId });
                        jobHeader = {
                            jobId,
                            status: j.getValue({ fieldId: F.job.status }),
                            started: j.getValue({ fieldId: F.job.started }),
                            taskId: j.getValue({ fieldId: F.job.taskId })
                        };
                    } catch (_) { }
                }

                return {
                    success: true,
                    query: { jobId, lineId, extRef, status, page, limit, includePayload },
                    page: {
                        index: page,
                        size: limit,
                        totalPages: paged.pageRanges.length,
                        totalResults: paged.count
                    },
                    job: jobHeader,
                    results
                };
            } catch (e) {
                log.error('GET lines failed', e);
                return { success: false, message: e.message || String(e) };
            }

            // return { success: true, jobId, jobStatus, taskId, results };
        };

        // and export it:
        return { post, get };

        // return { post };
    });
