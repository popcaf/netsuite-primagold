/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/http', 'N/https', 'N/log', 'N/record', 'N/search', 'N/task'],
  /**
* @param{http} http
* @param{https} https
* @param{log} log
* @param{record} record
* @param{search} search
* @param{task} task
*/
  (http, https, log, record, search, task) => {
    /**
     * Defines the function that is executed when a GET request is sent to a RESTlet.
     * @param {Object} requestParams - Parameters from HTTP request URL; parameters passed as an Object (for all supported
     *     content types)
     * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
     *     Object when request Content-Type is 'application/json' or 'application/xml'
     * @since 2015.2
     */
    const get = (requestParams) => {

    }

    /**
     * Defines the function that is executed when a PUT request is sent to a RESTlet.
     * @param {string | Object} requestBody - The HTTP request body; request body are passed as a string when request
     *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
     *     the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
     *     Object when request Content-Type is 'application/json' or 'application/xml'
     * @since 2015.2
     */
    const put = (requestBody) => {
      try {
        let objectKeys = Object.keys(requestBody);
        log.debug('objectKeys length', objectKeys.length);

        let custId, cashSaleNum;

        for (let objKeys in objectKeys) {
          objectKeys = Object.keys(requestBody[objKeys]);
          // let objAddrKeys = Object.keys(requestBody.addressBook);
          // log.debug('objAddrKeys', objAddrKeys);
          // let objAddrItemsKeys = Object.keys(requestBody.addressBook.items);
          // log.debug('objAddrItemsKeys', objAddrItemsKeys);
          // log.debug('objectKeys Length', objectKeys.length);
          // log.debug('requestBody Length', requestBody.length);

          let objectValues = {};
          let cashSaleUpdate;
          for (let i in objectKeys) {

            objectValues[objectKeys[i]] = requestBody[objKeys][objectKeys[i]];

            cashSaleNum = cashSaleId(objectValues.internalid);

          }
          log.debug('objectValues', objectValues);
          log.debug('cashSaleNum', cashSaleNum);

          cashSaleUpdate = record.load({
            type: record.Type.CASH_SALE,
            id: cashSaleNum[0]?.internalid,
            // isDynamic: true,
          });

          let objectValuesKeys = Object.keys(objectValues);
          log.debug('objectValuesKeys', objectValuesKeys);

          let subrec;
          for (let obj in objectValuesKeys) {
            //     // log.debug('obj', obj);

            // log.debug('objectValues[obj]', objectValuesKeys[obj])
            if (objectValuesKeys[obj] == 'items') {
              let item = objectValues[objectValuesKeys[obj]];
              log.debug(`item = ${item.length}`, item);
              let items, inventorydetail, inventoryassignment;
              for (let quat in item) {
                items = Object.keys(item[quat]);
                // items = items.slice(0, items.length - 1);
              }
              log.debug('items', items);
              // let itemKeys;

              log.debug('inventorydetail', inventorydetail);
              log.debug('inventoryassignment', inventoryassignment);
              for (let keys in item) {
                inventorydetail = item[keys].inventorydetail;
                inventoryassignment = inventorydetail[0].inventoryassignment;

                // log.debug('keys', item[keys]);

                for (let i in items) {
                  log.debug('items', items[i]);
                  log.debug('item', item[keys][items[i]]);

                  //     itemKeys = Object.keys(item[i]);
                  // log.debug('keys', keys);
                  if (items[i] != "inventorydetail") {
                    if (items[i] === "item") {
                      const id_product = getInternal({
                        type: items[i],
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_product', id_product);
                      cashSaleUpdate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[0],
                        value: id_product[0].internalid,
                        line: keys
                      });
                    } else if (items[i] === "location") {
                      const id_locate = getInternal({
                        type: items[i],
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_locate', id_locate);
                      cashSaleUpdate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_locate[0].internalid,
                        line: keys
                      });
                    }
                    else if (items[i] === "department") {
                      const id_dept = getInternal({
                        type: items[i],
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_dept', id_dept);
                      cashSaleUpdate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_dept[0].internalid,
                        line: keys
                      });
                    } else if (items[i] === "cseg_xpm_product_bn") {
                      const id_prodct_brand = getInternal({
                        type: "customrecord_cseg_xpm_product_bn",
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_prodct_brand', id_prodct_brand);
                      cashSaleUpdate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_prodct_brand[0].internalid,
                        line: keys
                      });
                    } else if (items[i] === "cseg_pm_channel") {
                      const id_channel = getInternal({
                        type: "customrecord_cseg_pm_channel",
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_channel', id_channel);
                      cashSaleUpdate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_channel[0].internalid,
                        line: keys
                      });
                    }
                    else {
                      cashSaleUpdate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: item[keys][items[i]],
                        line: keys
                      });
                    }
                    // cashSaleUpdate.setSublistValue({
                    //     sublistId: 'item',
                    //     fieldId: items[i],
                    //     value: item[keys][items[i]],
                    //     line: keys
                    // });
                  }
                }
                subrec = cashSaleUpdate.getSublistSubrecord({
                  sublistId: 'item',
                  fieldId: 'inventorydetail',
                  line: keys
                });
                for (let invt in inventoryassignment) {


                  subrec.setSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'receiptinventorynumber',
                    value: inventoryassignment[invt].receiptinventorynumber,
                    line: invt
                  })

                  subrec.setSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'inventorystatus',
                    value: inventoryassignment[invt].inventorystatus,
                    line: invt
                  })
                }

                log.debug('subrec', subrec);
              }
              log.debug('subrec', subrec);
            }

            try {
              if (objectValuesKeys[obj] === "entity") {
                const id_entity = getInternal({
                  type: objectValuesKeys[obj],
                  filters: [
                    ["entityid", "is", objectValues[objectValuesKeys[obj]]]
                  ],
                });
                log.debug('id_entity', id_entity);
                cashSaleUpdate.setValue({
                  fieldId: objectValuesKeys[obj],
                  value: id_entity[0]?.internalid
                });
              } else if (objectValuesKeys[obj] === "cseg_xpm_product_bn") {
                const id_prodct_brand = getInternal({
                  type: "customrecord_cseg_xpm_product_bn",
                  filters: [
                    ["name", "is", objectValues[objectValuesKeys[obj]]]
                  ],
                });
                log.debug('id_prodct_brand Header', id_prodct_brand);
                cashSaleUpdate.setValue({
                  fieldId: objectValuesKeys[obj],
                  value: id_prodct_brand[0]?.internalid
                });
              } else if (objectValuesKeys[obj] === "csegtaxbranch") {
                const id_channel = getInternal({
                  type: "customrecord_csegtaxbranch",
                  filters: [
                    ["name", "is", objectValues[objectValuesKeys[obj]]]
                  ],
                });
                log.debug('id_channel', id_channel);
                cashSaleUpdate.setValue({
                  fieldId: objectValuesKeys[obj],
                  value: id_channel[0]?.internalid
                });
              } else {
                cashSaleUpdate.setText({
                  fieldId: objectValuesKeys[obj],
                  text: objectValues[objectValuesKeys[obj]]
                });
              }

            } catch (error) {
              cashSaleUpdate.setValue({
                fieldId: objectValuesKeys[obj],
                value: objectValues[objectValuesKeys[obj]]
              });
            }

            // cashSaleUpdate.setValue({
            //     fieldId: objectValuesKeys[obj],
            //     value: objectValues[objectValuesKeys[obj]]
            // });
          }

          custId = cashSaleUpdate.save();

        }

        return {
          status: 'success',
          message: 'CashSale Record Updated',
          custId: custId,
          // custMember: custMemTotal
        }
      } catch (error) {
        log.debug('Error', error);
        return {
          status: error
        }
      }
    }

    /**
     * Defines the function that is executed when a POST request is sent to a RESTlet.
     * @param {string | Object} requestBody - The HTTP request body; request body is passed as a string when request
     *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
     *     the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
     *     Object when request Content-Type is 'application/json' or 'application/xml'
     * @since 2015.2
     */
    const post = (requestBody) => {
      try {
        let objectKeys = Object.keys(requestBody);
        log.debug('objectKeys length', objectKeys.length);

        let custId;

        for (let objKeys in objectKeys) {
          objectKeys = Object.keys(requestBody[objKeys]);
          // let objAddrKeys = Object.keys(requestBody.addressBook);
          // log.debug('objAddrKeys', objAddrKeys);
          // let objAddrItemsKeys = Object.keys(requestBody.addressBook.items);
          // log.debug('objAddrItemsKeys', objAddrItemsKeys);
          // log.debug('objectKeys Length', objectKeys.length);
          // log.debug('requestBody Length', requestBody.length);

          let objectValues = {};
          for (let i in objectKeys) {

            objectValues[objectKeys[i]] = requestBody[objKeys][objectKeys[i]];

          }
          log.debug('objectValues', objectValues);

          const cashsaleCreate = record.create({
            type: record.Type.CASH_SALE,
            // isDynamic: true,
          });

          const logAPI = record.create({
            type: 'customrecord_pm_api_log'
          });

          let objectValuesKeys = Object.keys(objectValues);
          log.debug('objectValuesKeys', objectValuesKeys);

          let subrec;
          for (let obj in objectValuesKeys) {
            //     // log.debug('obj', obj);

            // log.debug('objectValues[obj]', objectValuesKeys[obj])
            if (objectValuesKeys[obj] == 'items') {
              let item = objectValues[objectValuesKeys[obj]];
              log.debug(`item = ${item.length}`, item);
              let items, inventorydetail, inventoryassignment;
              for (let quat in item) {
                items = Object.keys(item[quat]);
                // items = items.slice(0, items.length - 1);
              }
              log.debug('items', items);
              // let itemKeys;

              log.debug('inventorydetail', inventorydetail);
              log.debug('inventoryassignment', inventoryassignment);
              for (let keys in item) {
                inventorydetail = item[keys].inventorydetail;
                inventoryassignment = inventorydetail[0].inventoryassignment;

                // log.debug('keys', item[keys]);

                for (let i in items) {
                  log.debug('items', items[i]);
                  log.debug('item', item[keys][items[i]]);

                  //     itemKeys = Object.keys(item[i]);
                  // log.debug('keys', keys);
                  if (items[i] != "inventorydetail") {
                    if (items[i] === "item") {
                      const id_product = getInternal({
                        type: items[i],
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_product', id_product);
                      cashsaleCreate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[0],
                        value: id_product[0].internalid,
                        line: keys
                      });
                    } else if (items[i] === "location") {
                      const id_locate = getInternal({
                        type: items[i],
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_locate', id_locate);
                      cashsaleCreate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_locate[0].internalid,
                        line: keys
                      });
                    }
                    else if (items[i] === "department") {
                      const id_dept = getInternal({
                        type: items[i],
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_dept', id_dept);
                      cashsaleCreate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_dept[0].internalid,
                        line: keys
                      });
                    } else if (items[i] === "cseg_xpm_product_bn") {
                      const id_prodct_brand = getInternal({
                        type: "customrecord_cseg_xpm_product_bn",
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_prodct_brand', id_prodct_brand);
                      cashsaleCreate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_prodct_brand[0].internalid,
                        line: keys
                      });
                    } else if (items[i] === "cseg_pm_channel") {
                      const id_channel = getInternal({
                        type: "customrecord_cseg_pm_channel",
                        filters: [["name", "is", item[keys][items[i]]]],
                      });
                      log.debug('id_channel', id_channel);
                      cashsaleCreate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: id_channel[0].internalid,
                        line: keys
                      });
                    }
                    else {
                      cashsaleCreate.setSublistValue({
                        sublistId: 'item',
                        fieldId: items[i],
                        value: item[keys][items[i]],
                        line: keys
                      });
                    }

                  }

                  // cashsaleCreate.setSublistValue({
                  //     sublistId: 'item',
                  //     fieldId: items[i],
                  //     value: item[keys][items[i]],
                  //     line: keys
                  // });
                }
                subrec = cashsaleCreate.getSublistSubrecord({
                  sublistId: 'item',
                  fieldId: 'inventorydetail',
                  line: keys
                });
                for (let invt in inventoryassignment) {


                  subrec.setSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'receiptinventorynumber',
                    value: inventoryassignment[invt].receiptinventorynumber,
                    line: invt
                  })

                  subrec.setSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'inventorystatus',
                    value: inventoryassignment[invt].inventorystatus,
                    line: invt
                  })
                }

                log.debug('subrec', subrec);
              }
              log.debug('subrec', subrec);
            }

            try {
              if (objectValuesKeys[obj] === "entity") {
                const id_entity = getInternal({
                  type: objectValuesKeys[obj],
                  filters: [
                    ["entityid", "is", objectValues[objectValuesKeys[obj]]]
                  ],
                });
                log.debug('id_entity', id_entity);
                cashsaleCreate.setValue({
                  fieldId: objectValuesKeys[obj],
                  value: id_entity[0]?.internalid
                });
              } else if (objectValuesKeys[obj] === "cseg_xpm_product_bn") {
                const id_prodct_brand = getInternal({
                  type: "customrecord_cseg_xpm_product_bn",
                  filters: [
                    ["name", "is", objectValues[objectValuesKeys[obj]]]
                  ],
                });
                log.debug('id_prodct_brand Header', id_prodct_brand);
                cashsaleCreate.setValue({
                  fieldId: objectValuesKeys[obj],
                  value: id_prodct_brand[0]?.internalid
                });
              } else if (objectValuesKeys[obj] === "csegtaxbranch") {
                const id_channel = getInternal({
                  type: "customrecord_csegtaxbranch",
                  filters: [
                    ["name", "is", objectValues[objectValuesKeys[obj]]]
                  ],
                });
                log.debug('id_channel', id_channel);
                cashsaleCreate.setValue({
                  fieldId: objectValuesKeys[obj],
                  value: id_channel[0]?.internalid
                });
              } else {
                cashsaleCreate.setText({
                  fieldId: objectValuesKeys[obj],
                  text: objectValues[objectValuesKeys[obj]]
                });
              }

            } catch (error) {
              cashsaleCreate.setValue({
                fieldId: objectValuesKeys[obj],
                value: objectValues[objectValuesKeys[obj]]
              });
            }

          }

          custId = cashsaleCreate.save();

          logAPI.setValue('custrecord_pm_error_rec_type', record.Type.CASH_SALE);
          logAPI.setValue('custrecord_pm_api_log_method', 'POST');
          logAPI.setValue('custrecord_pm_api_transfer_type', 'OutBound');
          logAPI.setValue('custrecord_pm_api_log_body', objectValues);
          logAPI.setValue('custrecord_pm_api_log_body', {
            stutus: 'success',
            message: 'CashSale Record Created',
            custId: custId,
          });

          logAPI.save();

        }

        return {
          status: 'success',
          message: 'CashSale Record Created',
          custId: custId,
          // custMember: custMemTotal
        }
      } catch (error) {
        log.debug('Error', error);
        return {
          status: error
        }
      }

      try {
        var mapReduceTask = task.create({
          taskType: task.TaskType.MAP_REDUCE
        });

        mapReduceTask.scriptId = 'customscript_mr_xpg_cashsale';
        mapReduceTask.deploymentId = 'customdeploy_mr_xpg_cashsale';
        mapReduceTask.params = {
          'custscript_rm_xpg_cashsale_params': requestBody || 'default'
        }

        var taskId = mapReduceTask.submit();
        log.debug('MapReduce Job Triggered', `Task ID + ${taskId}`);

        return {
          status: 'success',
          message: 'MapReduce job tiggered successfully',
          taskId: taskId
        }
      } catch (error) {
        log.debug('Error', error);
        return {
          status: 'error',
          message: 'Failed to trigger MapReduce job: ' + error.message
        };
      }
    }

    /**
     * Defines the function that is executed when a DELETE request is sent to a RESTlet.
     * @param {Object} requestParams - Parameters from HTTP request URL; parameters are passed as an Object (for all supported
     *     content types)
     * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
     *     Object when request Content-Type is 'application/json' or 'application/xml'
     * @since 2015.2
     */
    const doDelete = (requestParams) => {

    }

    const cashSaleId = (id) => {
      try {
        var cashSaleSearchObj = search.create({
          type: record.Type.CASH_SALE,
          filters:
            [
              ["internalid", "anyof", id],
              "AND",
              ["mainline", "is", "T"],

            ],
          columns:
            [
              'internalid'
            ]
        });

        var results = [];

        const pagedData = cashSaleSearchObj.runPaged({
          pageSize: 1000
        });

        pagedData.pageRanges.forEach(function (pageRange) {
          const page = pagedData.fetch({ index: pageRange.index });
          page.data.forEach(function (result) {
            let slice = result;

            results.push({
              internalid: slice.getValue("internalid")
            });

          });
        });
        return results;

      } catch (error) {
        log.debug('Search Credit Memo Record Error', error)
        return []

      }
    }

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

    return { get, put, post, delete: doDelete }

  });
