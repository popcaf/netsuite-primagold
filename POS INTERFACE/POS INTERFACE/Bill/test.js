/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define([
  "N/search",
  "N/runtime",
  "N/record",
  "N/task",
  "N/transaction",
], function (search, runtime, record, task, transaction) {
  function _get(context) {
    log.debug("_get");
    try {
      return "success";
    } catch (error) {
      // throw error.messege
      log.error("get error", error);
      return {
        status: "error",
        message: error.message,
      };
    }
  }
 
  function _post(context) {
    try {
      // log.debug("_post1");
 
      //   return "success"
      log.debug("context", context);
 
      let bill_line = [];
      let billRecord = null;
 
      if (context.internalid) {
        billRecord = record.load({
          type: "vendorbill",
          id: context.internalid,
          isDynamic: true,
        });
        if (context.custbody_xpm_void_po) {
          const bill_void = transaction.void({
            type: "vendorbill",
            id: context.internalid,
          });
          return {
            status: "Success",
            message: "Cheque voided",
            transactionid: bill_void,
          };
        }
      } else {
        billRecord = record.create({
          type: "vendorbill",
          isDynamic: true,
        });
      }
 
      const resultsCustomerButback = searchCustomerBuyBack();
 
      log.debug("resultsCustomerButback", resultsCustomerButback);
      if (resultsCustomerButback.length > 0) {
        const resultVendor = searchNameVendor({
          name: resultsCustomerButback[0].name,
        });
        log.debug("resultVendor", resultVendor);
        if (resultVendor.length > 0) {
          billRecord.setValue({
            fieldId: "entity",
            value: resultVendor[0].internalid,
          });
        } else {
          return {
            status: "Error",
            message: context[key] + " not found",
          };
        }
      }
      let id_item_accrued = null;
      const resultsAccruedBuyBack = searchAccruedBuyBack();
 
      log.debug("resultsAccruedBuyBack", resultsAccruedBuyBack);
      if (resultsAccruedBuyBack.length > 0) {
        id_item_accrued = getInternal({
          type: "account",
          filters: [["displayname", "is", resultsAccruedBuyBack[0].name]],
        });
      }
 
      const resultsTaxcode = searchTaxcode();
      const resultsPaymentMethod = searchPaymentMethod();
 
      // return resultsTaxcode.filter(tax => tax.name == "NON VAT");
      // return id_item_accrued;
      // return resultsPaymentMethod.filter(method => method.name == context.custbody_inpth_payment_method);
 
      if (context) {
        for (const key in context) {
          if (context[key]) {
            log.debug(key, key);
 
            // log.debug(key, billRecord.getValue(key));
 
            if (key == "items") {
              if (context.internalid) {
                const billCount = billRecord.getLineCount("item");
                log.debug("billCount", billCount);
 
                let bill_line = [];
                for (let index = 0; index < billCount; index++) {
                  const lineID = billRecord.getSublistValue({
                    sublistId: "item",
                    fieldId: "id",
                    line: index,
                  });
 
                  bill_line.push({ index, lineID });
                }
 
                log.debug("bill_line", bill_line);
 
                context.items.forEach((element_item) => {
                  const match = bill_line.find(
                    (bill) => bill.lineID === element_item.line_id
                  );
                  log.debug("match", match);
                  if (match) {
                    if (element_item.item) {
                      const id_item = getInternal({
                        type: "item",
                        filters: [["name", "is", element_item.item]],
                      });
                      log.debug("id_item", id_item);
 
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "item",
                        value: id_item[0].internalid,
                      });
                      // log.debug("element_item.item", element_item.item);
                    }
                    //
                    if (element_item.cseg_xpm_product_bn) {
                      const id_product_bn = getInternal({
                        type: "customrecord_cseg_xpm_product_bn",
                        filters: [
                          ["name", "is", element_item.cseg_xpm_product_bn],
                        ],
                      });
 
                      log.debug("id_product_bn", id_product_bn);
 
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "cseg_xpm_product_bn",
                        value: id_product_bn[0].internalid,
                      });
                    }
 
                    if (element_item.department) {
                      const id_department = getInternal({
                        type: "department",
                        filters: [["name", "is", element_item.department]],
                      });
 
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "department",
                        value: id_department[0].internalid,
                      });
                    }
                    //
                    if (element_item.location) {
                      // const id_location = getInternal({
                      //   type: "location",
                      //   filters: [["name", "is", element_item.location]],
                      // });
                      // billRecord.setCurrentSublistValue({
                      //   sublistId: "item",
                      //   fieldId: "location",
                      //   value: id_location[0].internalid,
                      // });
 
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "location",
                        value: element_item.location,
                      });
 
                      // const resultLocation = getInternalAndTaxBranch({
                      //   type: "location",
                      //   filters: [["internalid", "anyof", "756"]],
                      // });
 
                      // if (resultLocation.length > 0) {
                      //   billRecord.setCurrentSublistValue({
                      //     sublistId: "item",
                      //     fieldId: "customrecord_csegtaxbranch",
                      //     value: element_item.location,
                      //   });
                      // }
                    }
                    //
                    if (element_item.cseg_pm_channel) {
                      const id_channel = getInternal({
                        type: "customrecord_cseg_pm_channel",
                        filters: [["name", "is", element_item.cseg_pm_channel]],
                      });
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "cseg_pm_channel",
                        value: id_channel[0].internalid,
                      });
                    }
                    //
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "rate",
                      value: element_item.rate,
                    });
 
                    //
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "amount",
                      value: element_item.amount,
                    });
                    //
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "description",
                      value: element_item.description,
                    });
                    //
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "memo",
                      value: element_item.description,
                    });
                    //
                    if (element_item.units) {
                      const id_unit = getInternal({
                        type: "unitstype",
                        filters: [["name", "is", element_item.units]],
                      });
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "units",
                        value: id_unit[0].internalid,
                      });
                    }
                    //
                    var subrec = billRecord.getCurrentSublistSubrecord({
                      sublistId: "item",
                      fieldId: "inventorydetail",
                    });
 
                    subrec.selectNewLine({
                      sublistId: "inventoryassignment",
                    });
 
                    subrec.setCurrentSublistValue({
                      sublistId: "inventoryassignment",
                      fieldId: "quantity",
                      value: element_item.quantity,
                    });
 
                    subrec.setCurrentSublistValue({
                      sublistId: "inventoryassignment",
                      fieldId: "inventorystatus",
                      value: 1,
                    });
 
                    subrec.setCurrentSublistValue({
                      sublistId: "inventoryassignment",
                      fieldId: "receiptinventorynumber",
                      value: element_item.serial_number,
                    });
 
                    subrec.commitLine({
                      sublistId: "inventoryassignment",
                    });
                  }
                });
              } else {
                if (context.items.length > 0) {
                  let id_item = null;
                  context.items.forEach((element_item, index_item) => {
                    log.debug("element_item", element_item);
 
                    billRecord.selectLine({
                      sublistId: "item",
                      line: index_item,
                    });
 
                    billRecord.selectLine({
                      sublistId: "expense",
                      line: index_item,
                    });
 
                    if (element_item.quantity) {
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "quantity",
                        value: element_item.quantity,
                      });
                    }
 
                    if (element_item.item) {
                      id_item = getInternalAnaTaxcode({
                        type: "item",
                        filters: [["name", "is", element_item.item]],
                      });
                      log.debug("item id_item", id_item);
                      log.debug("id_item.length", id_item.length);
                      log.debug("id_item[0].internalid", id_item[0].internalid);
 
                      if (id_item.length > 0) {
                        log.debug("id_item[0]", id_item);
 
                        billRecord.setCurrentSublistValue({
                          sublistId: "item",
                          fieldId: "item",
                          value: id_item[0].internalid,
                        });
 
                        // billRecord.setCurrentSublistValue({
                        //   sublistId: "item",
                        //   fieldId: "taxcode",
                        //   // line: index_item,
                        //   // value: id_item[0].taxcode,
                        //   value: 6,
                        // });
 
                        billRecord.setCurrentSublistValue({
                          sublistId: "expense",
                          fieldId: "account",
                          value: id_item_accrued[0].internalid,
                        });
 
                        const taxcode_nonvat = resultsTaxcode.filter(
                          (tax) => tax.name == "NON VAT"
                        );
 
                        billRecord.setCurrentSublistValue({
                          sublistId: "expense",
                          fieldId: "taxcode",
                          // line: index_item,
                          // value: id_item[0].taxcode,
                          value: taxcode_nonvat[0].internalid,
                        });
                      }
                    }
 
                    //
                    if (element_item.department) {
                      log.debug("item department", element_item.department);
 
                      const id_department = getInternal({
                        type: "department",
                        filters: [["name", "is", element_item.department]],
                      });
                      log.debug("item department", id_department);
 
                      if (id_department.length > 0) {
                        billRecord.setCurrentSublistValue({
                          sublistId: "item",
                          fieldId: "department",
                          line: index_item,
                          value: id_department[0].internalid,
                        });
 
                        billRecord.setCurrentSublistValue({
                          sublistId: "expense",
                          fieldId: "department",
                          line: index_item,
                          value: id_department[0].internalid,
                        });
                      }
                    }
                    //
                    if (element_item.location) {
                      // const id_location = getInternal({
                      //   type: "location",
                      //   filters: [["name", "is", element_item.location]],
                      // });
                      // billRecord.setCurrentSublistValue({
                      //   sublistId: "item",
                      //   fieldId: "location",
                      //   line: index_item,
                      //   value: id_location[0].internalid,
                      // });
 
                      billRecord.setCurrentSublistValue({
                        sublistId: "item",
                        fieldId: "location",
                        value: element_item.location,
                      });
 
                      billRecord.setCurrentSublistValue({
                        sublistId: "expense",
                        fieldId: "location",
                        value: element_item.location,
                      });
                    }
                    //
                    if (element_item.cseg_pm_channel) {
                      const id_channel = getInternal({
                        type: "customrecord_cseg_pm_channel",
                        filters: [["name", "is", element_item.cseg_pm_channel]],
                      });
                      log.debug("item id_channel", id_channel);
 
                      if (id_channel.length > 0) {
                        billRecord.setCurrentSublistValue({
                          sublistId: "item",
                          fieldId: "cseg_pm_channel",
                          line: index_item,
                          value: id_channel[0].internalid,
                        });
 
                        billRecord.setCurrentSublistValue({
                          sublistId: "expense",
                          fieldId: "cseg_pm_channel",
                          line: index_item,
                          value: id_channel[0].internalid,
                        });
                      }
                    }
                    //
                    if (element_item.cseg_xpm_product_bn) {
                      const id_product_bn = getInternal({
                        type: "customrecord_cseg_xpm_product_bn",
                        filters: [
                          ["name", "is", element_item.cseg_xpm_product_bn],
                        ],
                      });
                      log.debug("element_item id_product_bn", id_product_bn);
 
                      if (id_product_bn.length > 0) {
                        billRecord.setCurrentSublistValue({
                          sublistId: "item",
                          fieldId: "cseg_xpm_product_bn",
                          line: index_item,
                          value: id_product_bn[0].internalid,
                        });
 
                        billRecord.setCurrentSublistValue({
                          sublistId: "expense",
                          fieldId: "cseg_xpm_product_bn",
                          line: index_item,
                          value: id_product_bn[0].internalid,
                        });
                      }
                    }
                    //
 
                    // billRecord.setCurrentSublistValue({
                    //   sublistId: "item",
                    //   fieldId: "taxcode",
                    //   line: index_item,
                    //   value: "6",
                    // });
 
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "rate",
                      line: index_item,
                      value: element_item.rate,
                    });
 
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "description",
                      value: element_item.description,
                    });
                    //
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "memo",
                      value: element_item.description,
                    });
                    //
                    billRecord.setCurrentSublistValue({
                      sublistId: "expense",
                      fieldId: "memo",
                      value: element_item.description,
                    });
 
                    billRecord.setCurrentSublistValue({
                      sublistId: "item",
                      fieldId: "amount",
                      line: index_item,
                      value: element_item.amount,
                    });
 
                    billRecord.setCurrentSublistValue({
                      sublistId: "expense",
                      fieldId: "amount",
                      line: index_item,
                      value: -element_item.amount,
                    });
 
                    var subrec = billRecord.getCurrentSublistSubrecord({
                      sublistId: "item",
                      fieldId: "inventorydetail",
                    });
 
                    subrec.selectNewLine({
                      sublistId: "inventoryassignment",
                    });
 
                    subrec.setCurrentSublistValue({
                      sublistId: "inventoryassignment",
                      fieldId: "quantity",
                      value: element_item.quantity,
                    });
 
                    subrec.setCurrentSublistValue({
                      sublistId: "inventoryassignment",
                      fieldId: "inventorystatus",
                      value: 1,
                    });
                    // serial: element_item.serial_number,
 
                    const resultInventory = getIdInventorydetail({
                      // serial: element_item.serial_number,
                      item: id_item[0].internalid,
                    });
                    log.debug("resultInventory", resultInventory);
                    if (resultInventory.length > 0) {
                      const inventoryfind = resultInventory.find(
                        (inf) =>
                          inf.inventorynumber == element_item.serial_number
                      );
                      if (inventoryfind) {
                        throw {
                          status: "Error",
                          message: "Serial number is duplicated.",
                        };
                      } else {
                        subrec.setCurrentSublistText({
                          sublistId: "inventoryassignment",
                          fieldId: "receiptinventorynumber",
                          // value: element_item.serial_number,
                          text: element_item.serial_number,
                        });
                      }
                    } else {
                      subrec.setCurrentSublistText({
                        sublistId: "inventoryassignment",
                        fieldId: "receiptinventorynumber",
                        // value: element_item.serial_number,
                        text: element_item.serial_number,
                      });
                    }
 
                    subrec.commitLine({
                      sublistId: "inventoryassignment",
                    });
 
                    billRecord.commitLine({
                      sublistId: "item",
                    });
                    billRecord.commitLine({
                      sublistId: "expense",
                    });
                  });
                }
              }
            } else if (key == "entity") {
            } else if (key == "entity") {
            } else if (key == "custbody_xpm_bill_use_for_type") {
              billRecord.setText({
                fieldId: "custbody_xpm_bill_use_for_type",
                text: "Buy Back",
              });
 
              log.debug(
                "custbody_xpm_bill_use_for_type",
                billRecord.getText({
                  fieldId: "custbody_xpm_bill_use_for_type",
                })
              );
            } else if (key == "location") {
              billRecord.setValue({
                fieldId: "location",
                value: context[key],
              });
              // const id_location = getInternalAndTaxBranch({
              //   type: "location",
              //   filters: [["name", "is", context[key]]],
              // });
              // log.debug("id_location", id_location);
              // if (id_location.length > 0) {
              //   // billRecord.setValue({
              //   //   fieldId: "location",
              //   //   value: id_location[0].internalid,
              //   // });
              //   billRecord.setValue({
              //     fieldId: "csegtaxbranch",
              //     value: id_location[0].taxbranch,
              //   });
              // }
            } else if (key == "csegtaxbranch") {
              const id_taxbranch = getInternal({
                type: "customrecord_csegtaxbranch",
                filters: [["name", "is", context[key]]],
              });
              log.debug("id_taxbranch", id_taxbranch);
 
              if (id_taxbranch.length > 0) {
                billRecord.setValue({
                  fieldId: "csegtaxbranch",
                  value: id_taxbranch[0].internalid,
                });
              }
            } else if (key == "custbody_xpm_last_interface_time") {
              billRecord.setText(
                "custbody_xpm_last_interface_time",
                new Date()
              );
            } else if (key == "custbody_inpth_payment_method") {
              const id_payment_method = resultsPaymentMethod.filter(
                (method) => method.name == context[key]
              );
              log.debug("id_payment_method", id_payment_method);
              if (id_payment_method.length > 0) {
                billRecord.setValue(
                  "custbody_inpth_payment_method",
                  id_payment_method[0].internalid
                );
              }
            } else {
              billRecord.setText(key, context[key]);
            }
          }
 
          if (key == "custbody_xpm_void_po") {
            // void
          }
        }
      }
 
      billRecord.setValue("custbody_pm_create_from_api", true);
 
      // return "test";
      const tranid = billRecord.save({
        enableSourcing: true,
        ignoreMandatoryFields: true,
      });
      log.debug("tranid", tranid);
 
      const bill_result = record.load({
        type: "vendorbill",
        id: tranid,
      });
 
      const line_item_bill = bill_result.getLineCount("item");
 
      for (let index_bill = 0; index_bill < line_item_bill; index_bill++) {
        const line_id = bill_result.getSublistValue({
          sublistId: "item",
          fieldId: "id",
          line: index_bill,
        });
        bill_line.push(line_id);
      }
 
      return {
        status: "Success",
        message: "Bill created",
        transactionid: tranid,
        line_id: bill_line,
      };
    } catch (error) {
      log.error("post error", error);
      return {
        status: "error",
        message: error.message,
      };
    }
  }
 
  function _put(context) {}
 
  function _delete(context) {}
 
  function getInternal(params) {
    try {
      // log.debug("params", params);
      let filter_search = {};
      filter_search.type = params.type;
      filter_search.filters = params.filters;
      var searchObj = search.create({
        ...filter_search,
        columns: ["internalid"],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = searchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ getInternal ~ error:", error);
    }
  }
 
  function getIdInventorydetail(params) {
    try {
      log.debug("params", params);
 
      var searchObj = search.create({
        type: "invtnumberitembalance",
        filters: [
          // ["inventorynumber", "startswith", params.serial],
          // "AND",
          // ["item.name", "haskeywords", params.item],
          ["item", "anyof", params.item],
        ],
        columns: [
          search.createColumn({
            name: "inventorynumber",
            label: "Inventory Number",
          }),
        ],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = searchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          inventorynumber: e.getText({
            name: "inventorynumber",
            label: "Inventory Number",
          }),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ getIdInventorydetail ~ error:", error);
      throw error;
    }
  }
 
  function searchNameVendor(params) {
    try {
      var poSearchObj = search.create({
        type: "vendor",
        filters: [
          // ["entityid", "haskeywords", params.name]
          ["entityid", "is", params.name],
        ],
        columns: [
          "internalid",
          search.createColumn({ name: "altname", label: "Name" }),
          search.createColumn({ name: "entityid", label: "ID" }),
        ],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = poSearchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          name: e.getValue({ name: "altname", label: "Name" }),
          id: e.getValue({ name: "entityid", label: "ID" }),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ searchGetAccount ~ error:", error);
      throw error.message;
    }
  }
 
  function searchCustomerBuyBack(params) {
    try {
      var poSearchObj = search.create({
        type: "customlist_xpm_customer_buy_back",
        filters: [],
        columns: ["internalid", "name"],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = poSearchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          name: e.getValue("name"),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ searchCustomerBuyBack ~ error:", error);
      throw error.message;
    }
  }
 
  function searchAccruedBuyBack(params) {
    try {
      var poSearchObj = search.create({
        type: "customlist_xpm_accrued_buy_back",
        filters: [],
        columns: ["internalid", "name"],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = poSearchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          name: e.getValue("name"),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ searchAccruedBuyBack ~ error:", error);
      throw error.message;
    }
  }
 
  function searchTaxcode(params) {
    try {
      var poSearchObj = search.create({
        type: "salestaxitem",
        filters: [],
        columns: ["internalid", "name"],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = poSearchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          name: e.getValue("name"),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ searchAccruedBuyBack ~ error:", error);
      throw error.message;
    }
  }
 
  function searchPaymentMethod(params) {
    try {
      var poSearchObj = search.create({
        type: "paymentmethod",
        filters: [],
        columns: ["internalid", "name"],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = poSearchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          name: e.getValue("name"),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ searchPaymentMethod ~ error:", error);
      throw error.message;
    }
  }
 
  function getInternalAndTaxBranch(params) {
    try {
      // log.debug("params", params);
      let filter_search = {};
      filter_search.type = params.type;
      filter_search.filters = params.filters;
      var searchObj = search.create({
        ...filter_search,
        columns: [
          "internalid",
          search.createColumn({
            name: "custrecord_pm_taxbranch_loc",
            label: "Tax Branch Number",
          }),
        ],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = searchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          taxbranch: e.getValue({
            name: "custrecord_pm_taxbranch_loc",
            label: "Tax Branch Number",
          }),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ getInternalAndTaxBranch ~ error:", error);
    }
  }
 
  function getInternalAnaTaxcode(params) {
    try {
      // log.debug("params", params);
      let filter_search = {};
      filter_search.type = params.type;
      filter_search.filters = params.filters;
      var searchObj = search.create({
        ...filter_search,
        columns: [
          "internalid",
          search.createColumn({ name: "taxschedule", label: "Tax Schedule" }),
        ],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = searchObj.run();
 
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);
 
      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
          taxcode: e.getValue({ name: "taxschedule", label: "Tax Schedule" }),
        };
      });
 
      return results;
    } catch (error) {
      log.debug("🚀 ~ getInternalAnaTaxcode ~ error:", error);
    }
  }
  return {
    get: _get,
    post: _post,
    put: _put,
    delete: _delete,
  };
});