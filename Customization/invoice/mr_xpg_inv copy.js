/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define([
  "N/record",
  "N/https",
  "N/log",
  "N/runtime",
  "N/file",
  "N/search",
], function (record, https, log, runtime, file, search) {
  // --------------------------
  // Shared cache
  // --------------------------
  const _cache = Object.create(null);

  // --------------------------
  // Type map & core lookups (SINGLE source of truth)
  // --------------------------

  function getInternal({ type, filters }) {
    const TYPE_MAP = {
      item: search.Type.ITEM,
      location: search.Type.LOCATION,
      department: search.Type.DEPARTMENT,
      subsidiary: search.Type.SUBSIDIARY,
      term: search.Type.TERM,
      currency: search.Type.CURRENCY,
      // customrecord_* : pass through
    };

    const searchType = TYPE_MAP[type] || type;
    const key = `int:${searchType}:${JSON.stringify(filters || [])}`;
    if (_cache[key]) return _cache[key];
    const res =
      search
        .create({
          type: searchType,
          filters: filters || [],
          columns: ["internalid", "name"],
        })
        .run()
        .getRange({ start: 0, end: 10 }) || [];
    const mapped = res.map((r) => ({
      internalid: r.getValue({ name: "internalid" }),
      name: r.getValue({ name: "name" }),
    }));
    _cache[key] = mapped;
    return mapped;
  }

  function isIdLike(v) {
    return v != null && String(v).trim() !== "" && /^[0-9]+$/.test(String(v));
  }

  function idOrLookup(type, val) {
    if (val == null || String(val).trim() === "") return "";
    if (isIdLike(val)) return String(val);
    const res = getInternal({ type, filters: [["name", "is", val]] });
    return res[0]?.internalid || "";
  }

  function itemIdOrLookup(val) {
    return idOrLookup("item", val);
  }

  function getCustomerIdByName(name) {
    const key = `cust:${name}`;
    if (_cache[key]) return _cache[key];
    const res =
      search
        .create({
          type: search.Type.CUSTOMER,
          filters: [["entityid", "is", name]],
          columns: ["internalid"],
        })
        .run()
        .getRange({ start: 0, end: 1 }) || [];
    if (res.length) {
      const id = res[0].getValue({ name: "internalid" });
      _cache[key] = id;
      return id;
    }
    throw new Error(`Customer not found for "${name}"`);
  }

  function setHeaderFieldSmart(rec, fieldId, textOrValue) {
    try {
      rec.setText({ fieldId, text: textOrValue });
    } catch (_) {
      rec.setValue({ fieldId, value: textOrValue });
    }
  }

  // --------------------------
  // Segment-safe setters
  // --------------------------
  function setSegmentSmart(rec, fieldId, segmentRecordType, rawValue) {
    if (rawValue == null || String(rawValue).trim() === "") return;
    // try ID
    if (isIdLike(rawValue)) {
      try {
        rec.setValue({ fieldId, value: String(rawValue) });
        return;
      } catch (e) {
        log.debug(`setValue ${fieldId}=${rawValue} failed`, e.message || e);
      }
    }
    // lookup by name
    try {
      const found = getInternal({
        type: segmentRecordType,
        filters: [["name", "is", String(rawValue)]],
      });
      const id = found[0]?.internalid;
      if (id) {
        rec.setValue({ fieldId, value: id });
        return;
      }
    } catch (e) {
      log.debug(`segment lookup failed ${fieldId}=${rawValue}`, e.message || e);
    }
    // last resort: text
    rec.setText({ fieldId, text: String(rawValue) });
  }

  function setLineSegmentSmart(rec, fieldId, segmentRecordType, rawValue) {
    if (rawValue == null || String(rawValue).trim() === "") return;
    if (isIdLike(rawValue)) {
      try {
        rec.setCurrentSublistValue({
          sublistId: "item",
          fieldId,
          value: String(rawValue),
        });
        return;
      } catch (e) {
        log.debug(
          `setCurrentSublistValue ${fieldId}=${rawValue} failed`,
          e.message || e
        );
      }
    }
    try {
      const found = getInternal({
        type: segmentRecordType,
        filters: [["name", "is", String(rawValue)]],
      });
      const id = found[0]?.internalid;
      if (id) {
        rec.setCurrentSublistValue({ sublistId: "item", fieldId, value: id });
        return;
      }
    } catch (e) {
      log.debug(
        `line segment lookup failed ${fieldId}=${rawValue}`,
        e.message || e
      );
    }
    rec.setCurrentSublistText({
      sublistId: "item",
      fieldId,
      text: String(rawValue),
    });
  }

  // --------------------------
  // Tax helpers
  // --------------------------
  function findTaxCodeId(taxTextOrId) {
    if (!taxTextOrId) return "";
    if (isIdLike(taxTextOrId)) return String(taxTextOrId);
    const key = `tax:${taxTextOrId}`;
    if (_cache[key]) return _cache[key];

    let r =
      search
        .create({
          type: "taxcode",
          filters: [["name", "is", taxTextOrId]],
          columns: ["internalid"],
        })
        .run()
        .getRange({ start: 0, end: 1 }) || [];
    if (r.length) {
      const id = r[0].getValue({ name: "internalid" });
      _cache[key] = id;
      return id;
    }

    r =
      search
        .create({
          type: "salestaxitem",
          filters: [["name", "is", taxTextOrId]],
          columns: ["internalid"],
        })
        .run()
        .getRange({ start: 0, end: 1 }) || [];
    const id = r.length ? r[0].getValue({ name: "internalid" }) : "";
    _cache[key] = id;
    return id;
  }
  function resolveTaxCodeId(pref) {
    return findTaxCodeId(pref) || "";
  }

  // --------------------------
  // Inventory helpers
  // --------------------------
  function findInventoryNumberId(itemInternalId, numberText) {
    if (!numberText) return "";
    const key = `invnum:${itemInternalId}:${numberText}`;
    if (_cache[key]) return _cache[key];
    const r =
      search
        .create({
          type: "inventorynumber",
          filters: [
            ["inventorynumber", "is", numberText],
            "AND",
            ["item", "anyof", itemInternalId],
          ],
          columns: ["internalid"],
        })
        .run()
        .getRange({ start: 0, end: 1 }) || [];
    const id = r.length ? r[0].getValue({ name: "internalid" }) : "";
    _cache[key] = id;
    return id;
  }
  function findInventoryStatusId(statusName) {
    if (!statusName) return "";
    const key = `invstatus:${statusName}`;
    if (_cache[key]) return _cache[key];
    const r =
      search
        .create({
          type: "inventorystatus",
          filters: [["name", "is", statusName]],
          columns: ["internalid"],
        })
        .run()
        .getRange({ start: 0, end: 1 }) || [];
    const id = r.length ? r[0].getValue({ name: "internalid" }) : "";
    _cache[key] = id;
    return id;
  }

  // --------------------------
  // Utility
  // --------------------------
  function clearAllItemLines(invRec) {
    const count = invRec.getLineCount({ sublistId: "item" });
    for (let i = count - 1; i >= 0; i--)
      invRec.removeLine({ sublistId: "item", line: i });
  }
  function getInputData() {
    try {
      const fileId = runtime
        .getCurrentScript()
        .getParameter({ name: "custscript_payload_file_id" });
      if (!fileId)
        throw new Error("Missing file parameter custscript_payload_file_id");
      const data = JSON.parse(file.load({ id: fileId }).getContents());
      if (!Array.isArray(data) || !data.length) {
        log.error("Input JSON invalid", "Expected non-empty array");
        return [];
      }
      return data;
    } catch (err) {
      log.error("getInputData failed", err);
      return [];
    }
  }

  function map(ctx) {
    let invoiceId;
    try {
      const obj = JSON.parse(ctx.value);
      log.debug("obj", obj);
      const hasItems = Array.isArray(obj.items) && obj.items.length > 0;
      const lineMode =
        obj.line_mode || obj.lineMode || (hasItems ? "replace" : "skip");
      const internalId = obj.internalid;

      // Header-only path
      if (internalId && (lineMode === "skip" || !hasItems)) {
        const values = {};
        for (const k of Object.keys(obj || {})) {
          if (
            ["internalid", "id", "items", "line_mode", "lineMode"].includes(k)
          )
            continue;
          if (k === "cseg_xpm_product_bn")
            values[k] = idOrLookup("customrecord_cseg_xpm_product_bn", obj[k]);
          else if (k === "csegtaxbranch")
            values[k] = idOrLookup("customrecord_csegtaxbranch", obj[k]);
          else if (k === "department")
            values[k] = idOrLookup("department", obj[k]);
          else if (k === "location") values[k] = idOrLookup("location", obj[k]);
          else if (k === "cseg_pm_channel")
            values[k] = idOrLookup("customrecord_cseg_pm_channel", obj[k]);
          else values[k] = obj[k];
        }
        values.custbody_pm_create_from_api = true;
        record.submitFields({
          type: record.Type.INVOICE,
          id: internalId,
          values,
          options: { enableSourcing: true, ignoreMandatoryFields: true },
        });
        log.audit("Invoice Updated (header-only)", `ID: ${internalId}`);
        return;
      }

      // Full upsert
      let invoice,
        isUpdate = false;
      if (internalId) {
        invoice = record.load({
          type: record.Type.INVOICE,
          id: internalId,
          isDynamic: true,
        });
        isUpdate = true;
        if (lineMode === "replace" && hasItems) clearAllItemLines(invoice);
      } else {
        if (!hasItems)
          throw new Error("Cannot create invoice without item lines.");
        invoice = record.create({ type: record.Type.INVOICE, isDynamic: true });
      }

      // HEADER FIRST
      const H = obj;
      if (H.entity)
        invoice.setValue({
          fieldId: "entity",
          value: getCustomerIdByName(H.entity),
        });
      if (H.subsidiary)
        invoice.setValue({
          fieldId: "subsidiary",
          value: idOrLookup("subsidiary", H.subsidiary),
        });
      if (H.location)
        invoice.setValue({
          fieldId: "location",
          value: idOrLookup("location", H.location),
        });
      if (H.terms)
        invoice.setValue({
          fieldId: "terms",
          value: idOrLookup("term", H.terms),
        });
      if (H.currency)
        invoice.setValue({
          fieldId: "currency",
          value: idOrLookup("currency", H.currency),
        });
      if (H.csegtaxbranch)
        invoice.setValue({
          fieldId: "csegtaxbranch",
          value: idOrLookup("customrecord_csegtaxbranch", H.csegtaxbranch),
        });
      if (H.cseg_xpm_product_bn) {
        log.debug("Header cseg_xpm_product_bn (raw)", H.cseg_xpm_product_bn);
        setSegmentSmart(
          invoice,
          "cseg_xpm_product_bn",
          "customrecord_cseg_xpm_product_bn",
          H.cseg_xpm_product_bn
        );
      }
      if (H.cseg_pm_channel)
        setSegmentSmart(
          invoice,
          "cseg_pm_channel",
          "customrecord_cseg_pm_channel",
          H.cseg_pm_channel
        );

      for (const k of Object.keys(H)) {
        if (
          [
            "internalid",
            "id",
            "items",
            "line_mode",
            "lineMode",
            "entity",
            "subsidiary",
            "location",
            "terms",
            "currency",
            "csegtaxbranch",
            "cseg_xpm_product_bn",
            "cseg_pm_channel",
          ].includes(k)
        )
          continue;
        try {
          setHeaderFieldSmart(invoice, k, H[k]);
        } catch (_) {}
      }
      invoice.setValue({ fieldId: "custbody_pm_create_from_api", value: true });

      // LINES
      if (hasItems) {
        const defaultTaxText =
          runtime
            .getCurrentScript()
            .getParameter({ name: "custscript_default_taxcode_text" }) || "";
        for (let i = 0; i < obj.items.length; i++) {
          const L = obj.items[i];
          const itemName = L.item;

          invoice.selectNewLine({ sublistId: "item" });

          if (itemName === "Subtotal" || String(itemName) === "-2") {
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "item",
              value: -2,
            });
            invoice.commitLine({ sublistId: "item" });
            continue;
          }

          // 1) Item
          const itemId = itemIdOrLookup(itemName);
          if (!itemId)
            throw new Error(`Line ${i}: item not found: ${itemName}`);
          invoice.setCurrentSublistValue({
            sublistId: "item",
            fieldId: "item",
            value: itemId,
          });

          // 2) Basics
          if (L.quantity != null)
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "quantity",
              value: Number(L.quantity) || 1,
            });
          if (L.location)
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "location",
              value: idOrLookup("location", L.location),
            });
          if (L.department)
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "department",
              value: idOrLookup("department", L.department),
            });
          if (L.cseg_xpm_product_bn)
            setLineSegmentSmart(
              invoice,
              "cseg_xpm_product_bn",
              "customrecord_cseg_xpm_product_bn",
              L.cseg_xpm_product_bn
            );
          if (L.cseg_pm_channel)
            setLineSegmentSmart(
              invoice,
              "cseg_pm_channel",
              "customrecord_cseg_pm_channel",
              L.cseg_pm_channel
            );

          // 3) Tax
          let taxPref = L.taxcode;
          if (!taxPref && itemName === "Discount") taxPref = "NONVAT:NON VAT";
          if (!taxPref && defaultTaxText) taxPref = defaultTaxText;
          const taxId = taxPref ? resolveTaxCodeId(taxPref) : "";
          if (taxId)
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "taxcode",
              value: taxId,
            });

          // 4) Price/Rate
          if (L.price === "Custom")
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "price",
              value: -1,
            });
          if (L.amount != null) {
            const qty = Number(L.quantity) || 1;
            invoice.setCurrentSublistValue({
              sublistId: "item",
              fieldId: "rate",
              value: Number(L.amount) / qty,
            });
          }

          // 5) Inventory detail (sales side)
          const invDetail =
            L.inventorydetail &&
            Array.isArray(L.inventorydetail) &&
            L.inventorydetail[0]?.inventoryassignment
              ? L.inventorydetail[0].inventoryassignment
              : [];
          log.debug("invDetail", invDetail);
          if (Array.isArray(invDetail) && invDetail.length > 0) {
            const subrec = invoice.getCurrentSublistSubrecord({
              sublistId: "item",
              fieldId: "inventorydetail",
            });
            const lineItemId = invoice.getCurrentSublistValue({
              sublistId: "item",
              fieldId: "item",
            });
            if (!lineItemId)
              throw new Error("Item not set before inventory detail");
            invDetail.forEach((a, idx) => {
              subrec.selectNewLine({ sublistId: "inventoryassignment" });
              const q = a.quantity != null ? Number(a.quantity) : 1;
              subrec.setCurrentSublistValue({
                sublistId: "inventoryassignment",
                fieldId: "quantity",
                value: q,
              });
              const invText =
                a.issueinventorynumber ||
                a.inventorynumber ||
                a.serial ||
                a.lot ||
                a.receiptinventorynumber;
              if (!invText)
                throw new Error(
                  `Line ${i} assign ${idx}: missing inventory number`
                );
              const invId = isIdLike(invText)
                ? String(invText)
                : findInventoryNumberId(lineItemId, String(invText));
              if (!invId)
                throw new Error(
                  `Line ${i} assign ${idx}: inv number not found: ${invText}`
                );
                log.debug("issueinventorynumber", invId);
              subrec.setCurrentSublistValue({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                value: invId,
              });
              if (a.inventorystatus) {
                const st = isIdLike(a.inventorystatus)
                  ? String(a.inventorystatus)
                  : findInventoryStatusId(String(a.inventorystatus));
                if (st)
                  subrec.setCurrentSublistValue({
                    sublistId: "inventoryassignment",
                    fieldId: "inventorystatus",
                    value: st,
                  });
              }
              subrec.commitLine({ sublistId: "inventoryassignment" });
            });
          }

          // 6) Final tax safety
          let lineTaxId = invoice.getCurrentSublistValue({
            sublistId: "item",
            fieldId: "taxcode",
          });
          if (!lineTaxId && taxPref) {
            const again = resolveTaxCodeId(taxPref);
            if (again) {
              invoice.setCurrentSublistValue({
                sublistId: "item",
                fieldId: "taxcode",
                value: again,
              });
              lineTaxId = again;
            }
          }
          if (!lineTaxId) {
            log.error("Missing taxcode", {
              line: i + 1,
              item: itemName,
              taxPref: taxPref || "(none)",
            });
            throw new Error(
              `Please enter value(s) for: Tax Code (line ${i + 1})`
            );
          }

          invoice.commitLine({ sublistId: "item" });
        }
      }

      // Save
      if (!isUpdate && !invoice.getLineCount({ sublistId: "item" })) {
        throw new Error("Cannot save a new invoice without at least one line.");
      }
      invoiceId = invoice.save({
        enableSourcing: true,
        ignoreMandatoryFields: true,
      });
      log.audit(
        isUpdate ? "Invoice Updated" : "Invoice Created",
        `ID: ${invoiceId}`
      );

      // Post-save: tax1amt override if provided
      if (hasItems) {
        try {
          const r = record.load({
            type: record.Type.INVOICE,
            id: invoiceId,
            isDynamic: true,
          });
          const items = obj.items || [];
          for (let i = 0; i < items.length; i++) {
            if (Object.prototype.hasOwnProperty.call(items[i], "tax1amt")) {
              r.selectLine({ sublistId: "item", line: i });
              r.setCurrentSublistValue({
                sublistId: "item",
                fieldId: "tax1amt",
                value: items[i].tax1amt,
              });
              r.commitLine({ sublistId: "item" });
            }
          }
          r.save({ enableSourcing: true, ignoreMandatoryFields: true });
        } catch (e) {
          log.error("Post-save tax1amt update failed", e.message || e);
        }
      }
    } catch (err) {
      log.error("Error in map()", err);
    }
  }

  function reduce(context) {}

  function summarize(s) {
    try {
      s.mapSummary.errors.iterator().each((k, e) => {
        log.error(`Map error key ${k}`, e);
        return true;
      });
      s.reduceSummary.errors.iterator().each((k, e) => {
        log.error(`Reduce error key ${k}`, e);
        return true;
      });
      log.audit("Summary", {
        seconds: s.seconds,
        usage: s.usage,
        yields: s.yields,
      });
    } catch (e) {
      log.error("summarize failed", e.message || e);
    }
  }

  return {
    getInputData: getInputData,
    map: map,
    reduce: reduce,
    summarize: summarize,
  };
});
