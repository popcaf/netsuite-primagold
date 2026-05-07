/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(["N/record", "N/file", "N/runtime", "N/search", "N/https"], function (
  record,
  file,
  runtime,
  search,
  https
) {
  function getInputData() {
    try {
      let params = runtime
        .getCurrentScript()
        .getParameter({ name: "custscript_mr_pm_inv_det_params" });

      params = JSON.parse(params);
      log.debug("params", params);

      let currec = record.load({
        type: params.type,
        id: params.id,
        isDynamic: true,
      });

      let allSerial = getAllItemAndSerialCur(currec, lineType(currec));
      log.debug("allSerial", allSerial);
      return allSerial;
    } catch (error) {
      log.error("error", error);
      return [];
    }
  }

  function map(context) {
    try {
      let allSerial = [JSON.parse(context.value)];
      log.debug("allSerial", allSerial);
      let searchInventorySerialResult = searchInventorySerial(
        allSerial.map((serial) => serial.item),
        allSerial.map((serial) => serial.serial)
      );
      allSerial.forEach((serial) => {
        try {
          let findSerial = searchInventorySerialResult.find(
            (ser) =>
              ser.item == serial.item && ser.inventorynumber == serial.serial
          );
          let serialrec = record.load({
            type: "inventorynumber",
            id: findSerial.internalId,
            // isDynamic: true
          });

          if (serial.weight)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_weight",
              serial.weight
            );
          if (serial.size)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_size",
              serial.size
            );
          if (serial.sizect)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_ct",
              serial.sizect
            );
          if (serial.shape)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_shape",
              serial.shape
            );
          if (serial.color)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_color",
              serial.color
            );
          if (serial.cogs)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_cogs",
              serial.cogs
            );
          if (serial.clarity)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_clarity",
              serial.clarity
            );
          if (serial.vendorcode)
            serialrec.setValue(
              "custitemnumber_pm_item_number_vendor_code",
              serial.vendorcode
            );

          if (serial.cps)
            serialrec.setValue("custitemnumber_pm_inv_number_cps", serial.cps);

          if (serial.rapdis)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_rap",
              serial.rapdis
            );

          if (serial.amount)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_price",
              serial.amount
            );

          if (serial.kpi)
            serialrec.setValue("custitemnumber_pm_inv_number_price_kpi", serial.kpi);


          let id = serialrec.save({
            ignoreMandatoryFields: true,
            enableSourcing: true,
          });

          log.debug("serial id", id);
        } catch (error) {
          log.error("Set Detail error", error);
        }
      });

      let searchCertificateResult = searchCertificate(
        allSerial.map((serial) => serial.item),
        allSerial.map((serial) => serial.serial)
      );

      if (serial.recordtype !== 'itemreceipt') {
        if (searchCertificateResult.length) {
          searchCertificateResult.forEach((cer) => {
            try {
              let inventoryFilter = searchInventorySerialResult.find(
                (ser) =>
                  ser.item == cer.item &&
                  ser.inventorynumber == cer.defferedserial
              );
              if (inventoryFilter) {
                record.submitFields({
                  type: "customrecord_pm_item_cer",
                  id: cer.internalId,
                  values: {
                    custrecord_pm_cer_serial: inventoryFilter.internalId,
                  },
                });
              }
            } catch (error) {
              log.error("setCer error", error);
            }
          });
        }
      }

      let searchMountingResult = searchMounting(
        allSerial.map((serial) => serial.item),
        allSerial.map((serial) => serial.serial)
      );

      log.debug("searchMountingResult", searchMountingResult);

      if (searchMountingResult.length) {
        searchMountingResult.forEach((mount) => {
          try {
            let inventoryFilter = searchInventorySerialResult.find(
              (ser) =>
                ser.item == mount.item &&
                ser.inventorynumber == mount.defferedserial
            );
            let certificateFilter = searchCertificateResult.filter(
              (ser) =>
                ser.item == mount.item &&
                ser.defferedserial == mount.defferedserial
            );

            if (inventoryFilter) {
              if (certificateFilter.length) {
                record.submitFields({
                  type: "customrecord_pm_mounting_info",
                  id: mount.internalId,
                  values: {
                    custrecord_pm_mounting_info_serial:
                      inventoryFilter.internalId,
                    custrecord_pm_mounting_info_cer:
                      certificateFilter[0]?.cerno,
                  },
                });
              } else {
                record.submitFields({
                  type: "customrecord_pm_mounting_info",
                  id: mount.internalId,
                  values: {
                    custrecord_pm_mounting_info_serial:
                      inventoryFilter.internalId,
                  },
                });
              }
            }
          } catch (error) {
            log.error("setMounting error", error);
          }
        });
      }

      return

      let child_product = [
        ...new Set(
          allSerial.map((serial) => {
            return JSON.stringify({
              item: serial.item,
              size: serial.size,
              color: serial.color,
            });
          })
        ),
      ].map((serial) => JSON.parse(serial));

      //set amount in child product
      child_product = child_product.map((serial) => {
        let allItemFilter = allSerial.filter((ser) => {
          return (
            serial.item == ser.item &&
            serial.size == ser.size &&
            serial.color == ser.color
          );
        });
        let amount = 0;
        if (allItemFilter.length) {
          amount = allItemFilter[0].amount;
        }
        return {
          ...serial,
          amount: amount,
        };
      });

      let searchChildProductResult = searchChildProduct(
        child_product.map((serial) => serial.item),
        child_product.map((serial) => serial.color),
        child_product.map((serial) => serial.size)
      );
      log.debug("searchChildProductResult", searchChildProductResult);
      child_product.forEach((child) => {
        try {
          let childFilter = searchChildProductResult.find(
            (ser) =>
              ser.item == child.item &&
              ser.color == child.color &&
              ser.size == child.size
          );
          log.debug("childFilter", childFilter);
          if (childFilter) {
            record.submitFields({
              type: "customrecord_pm_child_product",
              id: childFilter.internalId,
              values: {
                custrecord_pm_child_product_price: child.amount,
              },
            });
          } else {
            let childrec = record.create({
              type: "customrecord_pm_child_product",
              isDynamic: true,
            });

            childrec.setValue("custrecord_pm_child_product_item", child.item);
            childrec.setValue("custrecord_pm_child_product_color", child.color);
            childrec.setValue("custrecord_pm_child_product_size", child.size);
            childrec.setValue(
              "custrecord_pm_child_product_price",
              child.amount
            );
            childrec.setValue(
              "custrecord_pm_child_product_barcode",
              child.item + child.size + child.color
            );
            childrec.save();
          }
        } catch (error) {
          log.error("setChildProduct error", error);
        }
      });
    } catch (error) {
      log.error("map error", error);
    }
  }

  function reduce(context) { }

  function summarize(summary) {
    let params = runtime
      .getCurrentScript()
      .getParameter({ name: "custscript_mr_pm_inv_det_params" });
    params = JSON.parse(params);

    let currec = record.load({
      type: params.type,
      id: params.id,
      isDynamic: true,
    });

    let allSerial = getAllItemAndSerialCur(currec, lineType(currec));
    log.debug("allSerial", allSerial);
    let searchInventorySerialResult = searchInventorySerial(
      allSerial.map((serial) => serial.item),
      allSerial.map((serial) => serial.serial)
    );
    log.debug("searchInventorySerialResult", searchInventorySerialResult);

    currec.save({
      ignoreMandatoryFields: true,
      enableSourcing: true,
    });

    let uniqueItem = [...new Set(allSerial.map((serial) => serial.item))];

    uniqueItem.forEach((item) => {
      let iterec = record.load({
        type: "inventoryitem",
        id: item,
        isDynamic: true,
      });
      iterec.save();
    });

    log.debug("success", "success");
  }

  function getAllItemAndSerial(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType });

      let allItem = [];
      for (let i = 0; i < line; i++) {
        // rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getSublistValue({
          sublistId: lineType,
          fieldId: "item",
          line: i,
        });
        let amount = rec.getSublistValue({
          sublistId: lineType,
          fieldId: "unitcost",
          line: i,
        });
        if (rec.type == "itemreceipt") {
          amount = rec.getSublistValue({
            sublistId: lineType,
            fieldId: "rate",
            line: i,
          });

          let exchangeRate = rec.getValue({
            fieldId: "exchangerate",
          })

          amount = amount * exchangeRate;
        }

        let subrec = rec.getSublistSubrecord({
          sublistId: lineType,
          fieldId: "inventorydetail",
          line: i,
        });
        let sublineCount = subrec.getLineCount({
          sublistId: "inventoryassignment",
        });

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            // subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let id = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "internalid",
              line: sline,
            });
            // let serial = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = "";
            if (
              rec.type == "inventoryadjustment" ||
              rec.type == "itemreceipt"
            ) {
              serial_text = subrec.getSublistText({
                sublistId: "inventoryassignment",
                fieldId: "receiptinventorynumber",
                line: sline,
              });
            } else {
              serial_text = subrec.getSublistText({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                line: sline,
              });
            }
            let location = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "location",
              line: sline,
            });
            let line_id = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "lineid",
              line: sline,
            });
            let quantity = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "quantity",
              line: sline,
            });
            let status = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "status",
              line: sline,
            });

            allItem.push({
              item: item,
              id: id,
              product_code: item,
              serial: serial_text,
              location: location,
              line_id: line_id,
              quantity: quantity,
              status: status,
              amount: amount,
              line: i,
            });
          }
        }
      }

      return allItem;
    } catch (error) {
      log.error("getAllItemAndSerial error", error);
      return [];
    }
  }

  function getAllItemAndSerialCur(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType });

      let itemArr = [];
      for (let i = 0; i < line; i++) {
        let item = rec.getSublistValue({
          sublistId: lineType,
          fieldId: "item",
          line: i,
        });
        itemArr.push(item);
      }

      let searchItemResult = searchItem(itemArr);
      log.debug("searchItemResult", searchItemResult);

      let allItem = [];
      for (let i = 0; i < line; i++) {
        rec.selectLine({ sublistId: lineType, line: i });

        let item = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "item",
          line: i,
        });
        let subrec = rec.getCurrentSublistSubrecord({
          sublistId: lineType,
          fieldId: "inventorydetail",
          line: i,
        });
        let sublineCount = subrec.getLineCount({
          sublistId: "inventoryassignment",
        });
        let weight = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_weight",
          line: i,
        });

        // cal inventory detail price
        // pergram = (avaragecost / itemweight) * weight
        // perunit = avaragecost

        let exchangeRate = rec.getValue({
          fieldId: "exchangerate",
        })

        let amount = "";
        let kpi = ''

        // if (rec.type == 'itemreceipt') {
        //   amount = rec.getSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_po_item_rate', line: i })
        // }

        let itemFilter = searchItemResult.find(
          (itemf) => itemf.internalId == item
        );
        if (itemFilter) {
          if (itemFilter.pricetype == "1") {
            if (itemFilter.sell_price_avg) {
              amount = itemFilter.sell_price_avg;
              kpi = itemFilter.kpi
            }
          } else if (itemFilter.pricetype == "2") {
            if (itemFilter.sell_price_avg && itemFilter.weight && weight) {
              amount = (itemFilter.sell_price_avg / itemFilter.weight) * weight;
            }

            if (itemFilter.kpi && itemFilter.weight && weight) {
              kpi = (itemFilter.kpi / itemFilter.weight) * weight
              // kpi = itemFilter.kpi * weight
            }
          }
        }

        let size = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_size",
          line: i,
        });
        let sizect = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_size_ct",
          line: i,
        });
        let shape = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_gems_shape",
          line: i,
        });
        let color = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_color",
          line: i,
        });
        let cogs =
          rec.getSublistValue({
            sublistId: lineType,
            fieldId: "unitcost",
            line: i,
          }) ||
          rec.getCurrentSublistValue({
            sublistId: lineType,
            fieldId: "custcol_xpm_po_item_rate",
            line: i,
          });

        if (rec.type == "itemreceipt") {
          cogs = rec.getCurrentSublistValue({
            sublistId: lineType,
            fieldId: "rate",
            line: i,
          })

          cogs = parseFloat(cogs) * parseFloat((exchangeRate || 1));
        }

        let clarity = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_clarity",
          line: i,
        });
        let vendorcode = rec.getCurrentSublistText({
          sublistId: lineType,
          fieldId: "custcol_xpm_po_item_vendor_code",
          line: i,
        });
        let cps = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_c_p_s",
          line: i,
        });
        let rapdis = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_rap_dis",
          line: i,
        });

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            subrec.selectLine({
              sublistId: "inventoryassignment",
              line: sline,
            });
            let id = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "internalid",
              line: sline,
            });
            // let serial = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = "";
            let serialid = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "receiptinventorynumber",
              line: sline,
            });
            if (
              rec.type == "inventoryadjustment" ||
              rec.type == "itemreceipt"
            ) {
              serial_text = subrec.getCurrentSublistText({
                sublistId: "inventoryassignment",
                fieldId: "receiptinventorynumber",
                line: sline,
              });
              // serialid = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
            } else {
              serial_text = subrec.getCurrentSublistText({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                line: sline,
              });
            }
            let location = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "location",
              line: sline,
            });
            let line_id = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "lineid",
              line: sline,
            });
            let quantity = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "quantity",
              line: sline,
            });
            let status = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "status",
              line: sline,
            });
            allItem.push({
              item: item,
              id: id,
              product_code: item,
              serialid: serialid,
              serial: serial_text,
              location: location,
              line_id: line_id,
              quantity: quantity,
              status: status,
              weight: weight,
              size: size,
              sizect: sizect,
              shape: shape,
              color: color,
              cogs: cogs,
              clarity: clarity,
              vendorcode: vendorcode,
              cps: cps,
              rapdis: rapdis,
              amount: amount,
              kpi: kpi,
              line: i,
              recordtype: rec.type,
            });
          }
        }
      }

      return allItem;
    } catch (error) {
      log.error("getAllItemAndSerial error", error);
      return [];
    }
  }

  function lineType(rec) {
    if (rec.type == "inventorytransfer" || rec.type == "inventoryadjustment") {
      return "inventory";
    } else {
      return "item";
    }
  }

  function searchInventorySerial(item, serial) {
    try {
      let filters = [["item", "anyof", item]];

      log.debug("serial", serial);

      let serialArr = [];
      if (serial.length) {
        serial.forEach((ser) => {
          if (serialArr.length)
            serialArr.push("OR", ["inventorynumber", "is", ser]);
          else serialArr.push(["inventorynumber", "is", ser]);
        });
        filters.push("AND", serialArr);
      }

      log.debug("filters", filters);

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns: [
          "internalid",
          "item",
          "inventorynumber",
          "custitemnumber_pm_inv_number_weight",
          "custitemnumber_pm_inv_number_size",
          "custitemnumber_pm_inv_number_ct",
          "custitemnumber_pm_inv_number_shape",
          "custitemnumber_pm_inv_number_color",
          "custitemnumber_pm_inv_number_cogs",
          "custitemnumber_pm_inv_number_clarity",
          "custitemnumber_pm_item_number_vendor_code",
          "custitemnumber_pm_inv_number_cps",
          "custitemnumber_pm_inv_number_rap",
        ],
      });

      var results = [];
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("item"),
            inventorynumber: result.getValue("inventorynumber"),
            weight: result.getValue("custitemnumber_pm_inv_number_weight"),
            size: result.getValue("custitemnumber_pm_inv_number_size"),
            sizect: result.getValue("custitemnumber_pm_inv_number_ct"),
            shape: result.getValue("custitemnumber_pm_inv_number_shape"),
            color: result.getValue("custitemnumber_pm_inv_number_color"),
            cogs: result.getValue("custitemnumber_pm_inv_number_cogs"),
            clarity: result.getValue("custitemnumber_pm_inv_number_clarity"),
            vendorcode: result.getValue(
              "custitemnumber_pm_item_number_vendor_code"
            ),
            cps: result.getValue("custitemnumber_pm_inv_number_cps"),
            rap: result.getValue("custitemnumber_pm_inv_number_rap"),
          });
        });
      });

      return results;
    } catch (error) {
      log.error("searchInventorySerial error", error);
      return [];
    }
  }

  function searchItem(id) {
    try {
      var itemSearchObj = search.create({
        type: "item",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "custitem_pm_pricetype",
            "weight",
            "custitem_pm_sell_price_avg",
            "otherprices",

          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = itemSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            pricetype: result.getValue('custitem_pm_pricetype'),
            weight: result.getValue('weight'),
            sell_price_avg: result.getValue('custitem_pm_sell_price_avg'),
            kpi: result.getValue('price7')
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchItem error', error)
      return []
    }
  }

  function searchCertificate(item, serial) {
    try {
      let filters = [["custrecord_pm_item_cer_parent", "anyof", item]];

      if (serial.length) {
        let serialFilter = [];
        serial.forEach((ser) => {
          if (serialFilter.length)
            serialFilter.push("OR", [
              "custrecord_pm_cer_def_serial",
              "is",
              ser,
            ]);
          else serialFilter.push(["custrecord_pm_cer_def_serial", "is", ser]);
        });

        if (serialFilter.length) {
          filters.push("AND", serialFilter);
        }
      }

      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_item_cer",
        filters: filters,
        columns: [
          "internalid",
          "custrecord_pm_item_cer_parent",
          "custrecord_pm_cer_def_serial",
          "custrecord_pm_cer_cernumber",
        ],
      });

      var results = [];
      var val = [];
      var i = 0;
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_cerSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("custrecord_pm_item_cer_parent"),
            defferedserial: result.getValue("custrecord_pm_cer_def_serial"),
            cerno: result.getValue("custrecord_pm_cer_cernumber"),
          });
        });
      });

      return results;
    } catch (error) {
      log.debug("searchCertificate error", error);
      return [];
    }
  }

  function searchMounting(item, serial) {
    try {
      let filters = [["custrecord_pm_mounting_info_item", "anyof", item]];

      if (serial.length) {
        let serialFilter = [];
        serial.forEach((ser) => {
          if (serialFilter.length)
            serialFilter.push("OR", [
              "custrecord_pm_mounting_info_def_serial",
              "is",
              ser,
            ]);
          else
            serialFilter.push([
              "custrecord_pm_mounting_info_def_serial",
              "is",
              ser,
            ]);
        });

        if (serialFilter.length) {
          filters.push("AND", serialFilter);
        }
      }

      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_mounting_info",
        filters: filters,
        columns: [
          "internalid",
          "custrecord_pm_mounting_info_item",
          "custrecord_pm_mounting_info_def_serial",
        ],
      });

      var results = [];
      var val = [];
      var i = 0;
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_cerSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("custrecord_pm_mounting_info_item"),
            defferedserial: result.getValue(
              "custrecord_pm_mounting_info_def_serial"
            ),
          });
        });
      });

      return results;
    } catch (error) {
      log.debug("searchMounting error", error);
      return [];
    }
  }

  function searchChildProduct(item, color, size) {
    try {
      let filter = [["custrecord_pm_child_product_item", "anyof", item]];

      if (color.length) {
        let colorFilter = [];
        color.forEach((ser) => {
          if (colorFilter.length)
            colorFilter.push("OR", [
              "custrecord_pm_child_product_color",
              "is",
              ser,
            ]);
          else
            colorFilter.push(["custrecord_pm_child_product_color", "is", ser]);
        });

        if (colorFilter.length) {
          filter.push("AND", colorFilter);
        }
      }

      if (size.length) {
        let sizeFilter = [];
        size.forEach((ser) => {
          if (sizeFilter.length)
            sizeFilter.push("OR", [
              "custrecord_pm_child_product_size",
              "is",
              ser,
            ]);
          else sizeFilter.push(["custrecord_pm_child_product_size", "is", ser]);
        });

        if (sizeFilter.length) {
          filter.push("AND", sizeFilter);
        }
      }

      var customrecord_pm_child_productSearchObj = search.create({
        type: "customrecord_pm_child_product",
        filters: filter,
        columns: [
          "internalid",
          "custrecord_pm_child_product_eid",
          "custrecord_pm_child_product_item",
          "custrecord_pm_child_product_barcode",
          "custrecord_pm_child_product_price",
          "custrecord_pm_child_product_size",
          "custrecord_pm_child_product_color",
        ],
      });

      var results = [];
      var val = [];
      var i = 0;
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_child_productSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            eid: result.getValue("custrecord_pm_child_product_eid"),
            item: result.getValue("custrecord_pm_child_product_item"),
            barcode: result.getValue("custrecord_pm_child_product_barcode"),
            price: result.getValue("custrecord_pm_child_product_price"),
            size: result.getValue("custrecord_pm_child_product_size"),
            color: result.getValue("custrecord_pm_child_product_color"),
          });
        });
      });

      return results;
    } catch (error) {
      log.debug("searchMounting error", error);
      return [];
    }
  }

  return {
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    summarize: summarize,
  };
});
