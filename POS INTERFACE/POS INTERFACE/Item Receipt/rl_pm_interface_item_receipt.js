/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(["N/search", "N/runtime", "N/record", "N/task"], function (
  search,
  runtime,
  record,
  task
) {
  function _get(context) {
    log.debug("_get");
    try {
      return "success";
    } catch (error) {
      // throw error.messege
      log.error("Result error", error);
      return error;
      throw error;
    }
  }

  function _post(context) {
    try {
      //   var mrTask = task.create({
      //     taskType: task.TaskType.MAP_REDUCE,
      //     scriptId: "customscript_mr_pm_interface_item_receip",
      //     deploymentId: "customdeploy_mr_pm_interface_item_receip",
      //     params: { custscript_item_receipt_postdata: context },
      //   });

      log.debug("context", context);
      let list_update = [{}];
      let index_update = 0;

      //   var mrTaskId = mrTask.submit();
      //   log.debug("mrTaskId", mrTaskId);

      //   let status = "";
      //   while (status !== "COMPLETE") {
      //     log.debug("delay", "start delay");
      //     delay(10000);
      //     var summary = task.checkStatus(mrTaskId);
      //     status = summary.status;
      //     log.debug("status", summary.status);
      //     log.debug("delay", "end delay");
      //   }

      // start item receipt
      var trecord = record.transform({
        fromType: record.Type.PURCHASE_ORDER,
        fromId: context.internalid,
        toType: record.Type.ITEM_RECEIPT,
      });
      trecord.setValue("memo", context.memo);

      const id_type_off = getInternal({
        type: "customlist_xpm_type_of_transfer_list",
        filters: [
          ["name", "is", context.custbody_xpm_typetransfer_item_receipt],
        ],
      });
      if (id_type_off.length > 0) {
        trecord.setValue(
          "custbody_xpm_typetransfer_item_receipt",
          id_type_off[0].internalid
        );
      }

      const line_item_receipt = trecord.getLineCount("item");
      for (let lir = 0; lir < line_item_receipt; lir++) {
        const line_id = trecord.getSublistValue({
          sublistId: "item",
          fieldId: "custcol_xpm_lines_id_number",
          line: lir,
        });

        const match = context.item_line.find(
          (item) => item.custcol_xpm_lines_id_number === line_id
        );

        if (match) {
          log.debug("match", match);
          list_update[index_update] = {};
          list_update[index_update].po_id = context.internalid;
          list_update[index_update].line_item = match.line_item;

          trecord.setSublistValue({
            sublistId: "item",
            fieldId: "quantity",
            line: lir,
            value: match.quantity,
          });
          //
          const id_unit = getInternal({
            type: "unitstype",
            filters: [["name", "is", match.units]],
          });
          if (id_unit.length > 0) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "units",
              line: lir,
              value: id_unit[0].internalid,
            });
          }
          //
          let subrec = trecord.getSublistSubrecord({
            sublistId: "item",
            fieldId: "inventorydetail",
            line: lir,
          });
          //
          subrec.setSublistValue({
            sublistId: "inventoryassignment",
            fieldId: "receiptinventorynumber",
            value: match.serial_number,
            line: 0,
          });
          list_update[index_update].serial_number = match.serial_number;
          //
          const find_inventorystatus = getInternal({
            type: "inventorystatus",
            filters: [["name", "haskeywords", match.serial_number_status]],
          });
          log.debug("find_inventorystatus", find_inventorystatus);
          subrec.setSublistValue({
            sublistId: "inventoryassignment",
            fieldId: "inventorystatus",
            value: find_inventorystatus[0].internalid,
            line: 0,
          });
          list_update[index_update].serial_number_status =
            match.serial_number_status;

          //
          subrec.setSublistValue({
            sublistId: "inventoryassignment",
            fieldId: "quantity",
            value: match.quantity,
            line: 0,
          });

          //
          if (match.custcol_xpm_po_item_rate) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_po_item_rate",
              line: lir,
              value: match.custcol_xpm_po_item_rate,
            });
          }
          //
          if (match.rate) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "rate",
              line: lir,
              value: match.rate,
            });
          }
          //
          if (match.custcol_xpm_fg_no) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_fg_no",
              line: lir,
              value: match.custcol_xpm_fg_no,
            });

            list_update[index_update].custcol_xpm_fg_no =
              match.custcol_xpm_fg_no;
          }
          //
          if (match.custcol_xpm_item_size) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_size",
              line: lir,
              value: match.custcol_xpm_item_size,
            });
          }
          //
          if (match.custcol_xpm_item_size_ct) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_size_ct",
              line: lir,
              value: match.custcol_xpm_item_size_ct,
            });
          }
          //
          if (match.custcol_xpm_item_weight) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_weight",
              line: lir,
              value: match.custcol_xpm_item_weight,
            });
          }
          //
          if (match.custcol_xpm_gems_shape) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_gems_shape",
              line: lir,
              value: match.custcol_xpm_gems_shape,
            });
          }
          //
          if (match.custcol_xpm_item_color) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_color",
              line: lir,
              value: match.custcol_xpm_item_color,
            });
          }
          //
          if (match.custcol_xpm_item_clarity) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_clarity",
              line: lir,
              value: match.custcol_xpm_item_clarity,
            });
          }
          //
          if (match.custcol_xpm_item_c_p_s) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_c_p_s",
              line: lir,
              value: match.custcol_xpm_item_c_p_s,
            });
          }
          //
          if (match.custcol_xpm_item_rap_dis) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_item_rap_dis",
              line: lir,
              value: match.custcol_xpm_item_rap_dis,
            });
          }
          //
          if (match.custcol_xpm_diamond_info) {
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_diamond_info",
              line: lir,
              value: match.custcol_xpm_diamond_info,
            });
          }
          //
          if (match.custcol_xpm_gia_cer_type) {
            trecord.setSublistText({
              sublistId: "item",
              fieldId: "custcol_xpm_gia_cer_type",
              line: lir,
              text: match.custcol_xpm_gia_cer_type,
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_gia_cer_no",
              line: lir,
              value: match.custcol_xpm_gia_cer_no,
            });
            list_update[index_update].custcol_xpm_gia_cer_type =
              match.custcol_xpm_gia_cer_type;
            list_update[index_update].custcol_xpm_gia_cer_no =
              match.custcol_xpm_gia_cer_no;
          }
          //
          if (match.custcol_xpm_sarine_cer_type) {
            trecord.setSublistText({
              sublistId: "item",
              fieldId: "custcol_xpm_sarine_cer_type",
              line: lir,
              text: match.custcol_xpm_sarine_cer_type,
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_sarine_cer_no",
              line: lir,
              value: match.custcol_xpm_sarine_cer_no,
            });
            list_update[index_update].custcol_xpm_sarine_cer_type =
              match.custcol_xpm_sarine_cer_type;
            list_update[index_update].custcol_xpm_sarine_cer_no =
              match.custcol_xpm_sarine_cer_no;
          }
          //
          if (match.custcol_xpm_iidgr_cer_type) {
            trecord.setSublistText({
              sublistId: "item",
              fieldId: "custcol_xpm_iidgr_cer_type",
              line: lir,
              text: match.custcol_xpm_iidgr_cer_type,
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_iidgr_cer_no",
              line: lir,
              value: match.custcol_xpm_iidgr_cer_no,
            });
            list_update[index_update].custcol_xpm_iidgr_cer_type =
              match.custcol_xpm_iidgr_cer_type;
            list_update[index_update].custcol_xpm_iidgr_cer_no =
              match.custcol_xpm_iidgr_cer_no;
          }
          //
          if (match.custcol_xpm_hrd_cer_type) {
            trecord.setSublistText({
              sublistId: "item",
              fieldId: "custcol_xpm_hrd_cer_type",
              line: lir,
              text: match.custcol_xpm_hrd_cer_type,
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_hrd_cer_no",
              line: lir,
              value: match.custcol_xpm_hrd_cer_no,
            });
            list_update[index_update].custcol_xpm_hrd_cer_type =
              match.custcol_xpm_hrd_cer_type;
            list_update[index_update].custcol_xpm_hrd_cer_no =
              match.custcol_xpm_hrd_cer_no;
          }
          //
          if (match.custcol_xpm_igi_cer_type) {
            trecord.setSublistText({
              sublistId: "item",
              fieldId: "custcol_xpm_igi_cer_type",
              line: lir,
              text: match.custcol_xpm_igi_cer_type,
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_igi_cer_no",
              line: lir,
              value: match.custcol_xpm_igi_cer_no,
            });
            list_update[index_update].custcol_xpm_igi_cer_type =
              match.custcol_xpm_igi_cer_type;
            list_update[index_update].custcol_xpm_igi_cer_no =
              match.custcol_xpm_igi_cer_no;
          }
          //
          if (match.custcol_xpm_others_cer_no_type) {
            trecord.setSublistText({
              sublistId: "item",
              fieldId: "custcol_xpm_others_cer_no_type",
              line: lir,
              text: match.custcol_xpm_others_cer_no_type,
            });
            list_update[index_update].custcol_xpm_others_cer_no_type =
              match.custcol_xpm_others_cer_no_type;
          }
          //
          if (match.department) {
            const id_department = getInternal({
              type: "department",
              filters: [["name", "is", match.department]],
            });

            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "department",
              line: lir,
              value: id_department[0].internalid,
            });
          }
          //
          if (match.cseg_xpm_product_bn) {
            const id_product = getInternal({
              type: "customrecord_cseg_xpm_product_bn",
              filters: [["name", "is", match.cseg_xpm_product_bn]],
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "cseg_xpm_product_bn",
              line: lir,
              value: id_product[0].internalid,
            });
          }
          //
          if (match.location) {
            const id_location = getInternal({
              type: "location",
              filters: [["name", "is", match.location]],
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "location",
              line: lir,
              value: id_location[0].internalid,
            });
          }
          //
          if (match.cseg_pm_channel) {
            const id_channel = getInternal({
              type: "customrecord_cseg_pm_channel",
              filters: [["name", "is", match.cseg_pm_channel]],
            });
            trecord.setSublistValue({
              sublistId: "item",
              fieldId: "cseg_pm_channel",
              line: lir,
              value: id_channel[0].internalid,
            });
          }
          index_update++;
          //
        } else {
          trecord.setSublistValue({
            sublistId: "item",
            fieldId: "itemreceive",
            line: lir,
            value: false,
          });
        }
      }

      // save item receipt

      // const trecord_id = { test: "231" };
      // list_update[0] = {
      //   po_id: 5625,
      //   line_item: "111B1500-01",
      //   quantity: "1",
      //   units: "Pieces",
      //   serial_number: "B1-1800",
      //   serial_number_status: "Goods",
      //   custcol_xpm_po_item_rate: "651214.07",
      //   rate: "651214.07",
      //   custcol_xpm_fg_no: "fx00003",
      //   custcol_xpm_item_size: "",
      //   custcol_xpm_item_size_ct: "",
      //   custcol_xpm_item_weight: "",
      //   custcol_xpm_gems_shape: "",
      //   custcol_xpm_item_color: "",
      //   custcol_xpm_item_clarity: "",
      //   custcol_xpm_item_c_p_s: "",
      //   custcol_xpm_item_rap_dis: "",
      //   custcol_xpm_diamond_info: "",
      //   custcol_xpm_gia_cer_type: "Paper",
      //   custcol_xpm_gia_cer_no: "gia1349",
      //   custcol_xpm_sarine_cer_type: "Paper",
      //   custcol_xpm_sarine_cer_no: "sarine1349",
      //   custcol_xpm_iidgr_cer_type: "Paper",
      //   custcol_xpm_iidgr_cer_no: "iidgr1349",
      //   custcol_xpm_hrd_cer_type: "Paper",
      //   custcol_xpm_hrd_cer_no: "hrd1349",
      //   custcol_xpm_igi_cer_type: "Paper",
      //   custcol_xpm_igi_cer_no: "igi1349",
      //   custcol_xpm_others_cer_no_type: "potter_other-2_Both",
      //   department: "PRIMA",
      //   cseg_xpm_product_bn: "PRIMA GOLD",
      //   location: "HO",
      //   cseg_pm_channel: "NONE",
      //   custcol_xpm_lines_id_number: "#5625_1",
      // };

      // return {
      //   status: "success",
      //   message: "test",
      // };

      const trecord_id = trecord.save();
      let list_mounting_fg = [];
      log.debug("trecord_id", trecord_id);
      if (trecord_id) {
        log.debug("list_update", list_update);

        for (const element of list_update) {
          if (element.custcol_xpm_fg_no) {
            const find_mounting = getInternal({
              type: "customrecord_pm_mounting_parent",
              filters: [["name", "haskeywords", element.custcol_xpm_fg_no]],
            });
            log.debug("find_mounting", find_mounting);
            if (find_mounting.length == 0) {
              const idM = setMouning({
                type: "create",
                line_item: element.line_item,
                serial_number: element.serial_number,
                po_id: element.po_id,
              });
              log.debug("idM", idM);
              list_mounting_fg.push({
                mouning_id: idM,
                fg_no: element.custcol_xpm_fg_no,
              });
            } else {
              const idM = setMouning({
                type: "edit",
                line_item: element.line_item,
                serial_number: element.serial_number,
                po_id: element.po_id,
                internalid_fg: find_mounting[0].internalid,
              });
              log.debug("load idM", idM);
              list_mounting_fg.push({
                mouning_id: idM,
                fg_no: element.custcol_xpm_fg_no,
              });
            }
          }

          if (element.custcol_xpm_gia_cer_type) {
            const id_gia = setCertificate({
              custrecord_pm_item_cer_parent: element.line_item,
              serial_number: element.serial_number,
              custrecord_pm_cer_type: 1, // Certificate Type
              custrecord_pm_cer_cernumber: element.custcol_xpm_gia_cer_no,
              cer_type: getCerType(element.custcol_xpm_gia_cer_type),
            });
            log.debug("id_gia", id_gia);
          }
          if (element.custcol_xpm_sarine_cer_type) {
            const id_sarine = setCertificate({
              custrecord_pm_item_cer_parent: element.line_item,
              serial_number: element.serial_number,
              custrecord_pm_cer_type: 2, // Certificate Type
              custrecord_pm_cer_cernumber: element.custcol_xpm_sarine_cer_no,
              cer_type: getCerType(element.custcol_xpm_sarine_cer_type),
            });
            log.debug("id_sarine", id_sarine);
          }
          if (element.custcol_xpm_iidgr_cer_type) {
            const id_iidgr = setCertificate({
              custrecord_pm_item_cer_parent: element.line_item,
              serial_number: element.serial_number,
              custrecord_pm_cer_type: 4, // Certificate Type
              custrecord_pm_cer_cernumber: element.custcol_xpm_iidgr_cer_no,
              cer_type: getCerType(element.custcol_xpm_iidgr_cer_type),
            });
            log.debug("id_iidgr", id_iidgr);
          }
          if (element.custcol_xpm_hrd_cer_type) {
            const id_hrd = setCertificate({
              custrecord_pm_item_cer_parent: element.line_item,
              serial_number: element.serial_number,
              custrecord_pm_cer_type: 5, // Certificate Type
              custrecord_pm_cer_cernumber: element.custcol_xpm_hrd_cer_no,
              cer_type: getCerType(element.custcol_xpm_hrd_cer_type),
            });
            log.debug("id_hrd", id_hrd);
          }
          if (element.custcol_xpm_igi_cer_type) {
            const id_igi = setCertificate({
              custrecord_pm_item_cer_parent: element.line_item,
              serial_number: element.serial_number,
              custrecord_pm_cer_type: 6, // Certificate Type
              custrecord_pm_cer_cernumber: element.custcol_xpm_igi_cer_no,
              cer_type: getCerType(element.custcol_xpm_igi_cer_type),
            });
            log.debug("id_igi", id_igi);
          }
          if (element.custcol_xpm_others_cer_no_type) {
            const text_other =
              element.custcol_xpm_others_cer_no_type.split("_");

            const others_id = setCertificate({
              custrecord_pm_item_cer_parent: element.line_item,
              serial_number: element.serial_number,
              custrecord_pm_cer_type: 3, // Certificate Type
              custrecord_pm_cer_cernumber: text_other[1],
              cer_type: getCerType(text_other[2]),
              custrecord_pm_cer_remark: text_other[0],
            });
            log.debug("others_id", others_id);
          }
        }
      }

      const recordItemreceipt = record.load({
        type: "itemreceipt",
        id: trecord_id,
      });

      const document_number = recordItemreceipt.getValue("tranid");

      return {
        status: "success",
        message: {
          item_receipt_internal: trecord_id,
          item_receipt_document_number: document_number,
          item_receipt_mouting: list_mounting_fg,
        },
      };
    } catch (error) {
      // throw error.messege
      log.error("Result error", error);
      return {
        status: "error",
        message: error.message,
      };
      //   throw error;
    }
  }

  function _put(context) {}

  function _delete(context) {}

  function delay(milliseconds) {
    var endTime = new Date().getTime() + milliseconds;
    while (new Date().getTime() < endTime) {}
  }

  function setMouning(params) {
    // params = {
    //   type: "create",
    //   line_item: "",
    //   serial_number: "",
    //   po_id: "",
    //   //   internalid_fg:""
    // };
    log.debug("setMouning params", params);
    try {
      if (params.type == "create") {
        const mouning = record.create({
          type: "customrecord_pm_mounting_parent",
        });

        const find_item = getInternal({
          type: "item",
          filters: [["name", "haskeywords", params.line_item]],
        });
        log.debug("find_item", find_item);

        mouning.setSublistValue({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
          fieldId: "custrecord_pm_mounting_info_item",
          value: find_item[0].internalid,
          line: 0,
        });

        const resultSerial = getIdInventorydetail({
          serial: params.serial_number,
        });
        log.debug("resultSerial", resultSerial);

        mouning.setSublistValue({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
          fieldId: "custrecord_pm_mounting_info_serial",
          value: resultSerial[0].internalid_serial,
          line: 0,
        });
        mouning.setSublistText({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
          fieldId: "custrecord_pm_mounting_info_po",
          text: params.po_id,
          line: 0,
        });

        const idM = mouning.save();
        log.debug("idM", idM);
      } else {
        const mouning = record.load({
          type: "customrecord_pm_mounting_parent",
          id: params.internalid_fg,
          isDynamic: true,
        });

        mouning.selectNewLine({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
        });
        const find_item = getInternal({
          type: "item",
          filters: [["name", "haskeywords", params.line_item]],
        });
        log.debug("🚀 ~ params.type edit ~ find_item:", find_item);

        mouning.setSublistValue({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
          fieldId: "custrecord_pm_mounting_info_item",
          value: find_item[0].internalid,
        });
        const resultSerial = getIdInventorydetail({
          serial: params.serial_number,
        });
        log.debug("🚀 ~ params.type edit ~ resultSerial:", resultSerial);

        mouning.setCurrentSublistValue({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
          fieldId: "custrecord_pm_mounting_info_serial",
          value: resultSerial[0].internalid_serial,
        });
        mouning.setCurrentSublistText({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
          fieldId: "custrecord_pm_mounting_info_po",
          text: params.po_id,
        });
        mouning.commitLine({
          sublistId: "recmachcustrecord_pm_mounting_info_fg",
        });
        const idM = mouning.save();
        log.debug("load idM", idM);
      }

      //   return item_cer_id;
    } catch (error) {
      log.debug("🚀 ~ setMouning ~ error:", error);
      return {
        status: "error",
        message: "setMouning error",
      };
      throw error;
    }
  }

  function setCertificate(params) {
    try {
      const item_cer = record.create({
        type: "customrecord_pm_item_cer",
      });
      item_cer.setText(
        "custrecord_pm_item_cer_parent",
        params.custrecord_pm_item_cer_parent
      );
      const resultSerial = getIdInventorydetail({
        serial: params.serial_number,
      });
      item_cer.setValue(
        "custrecord_pm_cer_serial",
        resultSerial[0].internalid_serial
      );
      item_cer.setValue(
        "custrecord_pm_cer_type",
        params.custrecord_pm_cer_type
      );
      item_cer.setValue(
        "custrecord_pm_cer_cernumber",
        params.custrecord_pm_cer_cernumber
      );

      if (params?.cer_type == 1) {
        item_cer.setValue("custrecord_pm_cer_paper", true);
      }
      if (params?.cer_type == 2) {
        item_cer.setValue("custrecord_pm_cer_digital", true);
      }
      if (params?.cer_type == 3) {
        item_cer.setValue("custrecord_pm_cer_paper", true);
        item_cer.setValue("custrecord_pm_cer_digital", true);
      }
      if (params?.custrecord_pm_cer_remark) {
        item_cer.setValue(
          "custrecord_pm_cer_remark",
          params?.custrecord_pm_cer_remark
        );
      }
      const item_cer_id = item_cer.save();
      return item_cer_id;
    } catch (error) {
      log.debug("🚀 ~ setCertificate ~ error:", error);
      return {
        status: "error",
        message: "setCertificate error",
      };
      throw error;
    }
  }

  function getIdInventorydetail(params) {
    try {
      log.debug("params", params);

      var searchObj = search.create({
        type: "inventorydetail",
        filters: [
          ["inventorynumber.inventorynumber", "startswith", params.serial],
        ],
        columns: [
          "internalid",
          search.createColumn({
            name: "internalid",
            join: "inventoryNumber",
            label: "Internal ID",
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
          internalid_serial: e.getValue({
            name: "internalid",
            join: "inventoryNumber",
            label: "Internal ID",
          }),
        };
      });

      return results;
    } catch (error) {
      log.debug("🚀 ~ getInternal ~ error:", error);
      throw error;
    }
  }

  function getInternal(params) {
    try {
      log.debug("params", params);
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

  function getCerType(params) {
    if (params == "Paper") {
      return 1;
    }
    if (params == "Digital") {
      return 2;
    }
    if (params == "Both") {
      return 3;
    }
  }

  return {
    get: _get,
    post: _post,
    put: _put,
    delete: _delete,
  };
});
