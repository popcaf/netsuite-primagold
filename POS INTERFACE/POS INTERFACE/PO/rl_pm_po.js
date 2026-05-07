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
      log.error("Result error", error);
      return error;
      throw error;
    }
  }

  function _post(context) {
    try {
      const objectValue = context.data;
      log.debug("objectValue", objectValue);
      let objectData = {
        internalid: objectValue.internalid,
        tranid: objectValue.tranid,
        currency: objectValue.currency,
        entity: objectValue.entity,
        vendor_id: objectValue.vendor_id,
        trandate: objectValue.trandate,
        duedate: objectValue.duedate,
        custbody_xpm_vendor_due_date: objectValue.custbody_xpm_vendor_due_date,
        custbody_xpm_customer_expected_date:
          objectValue.custbody_xpm_customer_expected_date,
        custbody_xpm_hotline_reportr: objectValue.custbody_xpm_hotline_reportr,
        memo: objectValue.memo,
        custbody_xpm_po_head_memo: objectValue.custbody_xpm_po_head_memo,
        custbody_xpm_po_requestor: objectValue.custbody_xpm_po_requestor,
        custbody_xpm_last_interface_time:
          objectValue.custbody_xpm_last_interface_time,
        custbody_xpm_type_of_purchasing:
          objectValue.custbody_xpm_type_of_purchasing,
        custbody_xpm_reference_doc_no:
          objectValue.custbody_xpm_reference_doc_no,
        custbody_xpm_ordered_for: objectValue.custbody_xpm_ordered_for,
        custbody_xpm_confirm_no: objectValue.custbody_xpm_confirm_no,
        department: objectValue.department,
        cseg_xpm_product_bn: objectValue.cseg_xpm_product_bn,
        location: objectValue.location,
        csegtaxbranch: objectValue.csegtaxbranch,
        cseg_pm_channel: objectValue.cseg_pm_channel,
        billaddresslist: objectValue.billaddresslist,
        terms: objectValue.terms,
        incoterm: objectValue.incoterm,
        exchangerate: objectValue.exchangerate,
        custbody_xpm_po_examiner_1: objectValue.custbody_xpm_po_examiner_1,
        custbody_xpm_po_examiner_2: objectValue.custbody_xpm_po_examiner_2,
        custbody_xpm_po_examiner_3: objectValue.custbody_xpm_po_examiner_3,
        custbody_xpm_po_examiner_4: objectValue.custbody_xpm_po_examiner_4,
        custbody_xpm_close_po: objectValue.custbody_xpm_close_po,
        custbody_xpm_void_po: objectValue.custbody_xpm_void_po,
        custrecord_xpm_po_void_reason:
          objectValue.custrecord_xpm_po_void_reason,
        custrecord_xpm_po_void_by: objectValue.custrecord_xpm_po_void_by,
        custrecord_xpm_po_void_date: objectValue.custrecord_xpm_po_void_date,
        custbody_xpm_examiner_approver_type_1:
          objectValue.custbody_xpm_examiner_approver_type_1,
        custbody_xpm_examiner_approver_type_2:
          objectValue.custbody_xpm_examiner_approver_type_2,
        custbody_xpm_examiner_approver_type_3:
          objectValue.custbody_xpm_examiner_approver_type_3,
        custbody_xpm_examiner_approver_type_4:
          objectValue.custbody_xpm_examiner_approver_type_4,
        item: [],
        relationships: [],
      };

      log.debug("objectValue.item", objectValue.item);

      objectValue.item.forEach((element) => {
        objectData.item.push({
          lineId: element.custcol_xpm_lines_id_number,
          custcol_xpm_lines_id_number: element.custcol_xpm_lines_id_number,
          item: element.item,
          quantity: element.quantity,
          units: element.units,
          rate: element.rate,
          taxcode: element.taxcode,
          taxrate1: element.taxrate1,
          tax1amt: element.tax1amt,
          grossamt: element.grossamt,
          amount: element.amount,
          custcol_xpm_po_memo_line: element.custcol_xpm_po_memo_line,
          custcol_xpm_item_size: element.custcol_xpm_item_size,
          custcol_xpm_item_weight: element.custcol_xpm_item_weight,
          custcol_xpm_po_mounting_information:
            element.custcol_xpm_po_mounting_information,
          custcol_xpm_po_gems_information:
            element.custcol_xpm_po_gems_information,
          description: element.description,
          department: element.department,
          cseg_xpm_product_bn: element.cseg_xpm_product_bn,
          location: element.location,
          cseg_pm_channel: element.cseg_pm_channel,
          expectedreceiptdate: element.expectedreceiptdate,
          custcol_xpm_fg_no: element.custcol_xpm_fg_no,
          custcol_xpm_item_size_ct: element.custcol_xpm_item_size_ct,
          custcol_xpm_item_gia_certification:
            element.custcol_xpm_item_gia_certification,
          custcol_xpm_paper_gia_cer_no: element.custcol_xpm_paper_gia_cer_no,
          custcol_xpm_digital_gia_cer_no:
            element.custcol_xpm_digital_gia_cer_no,
          custcol_xpm_item_sarine_certification:
            element.custcol_xpm_item_sarine_certification,
          custcol_xpm_pape_sarine_cer_no:
            element.custcol_xpm_pape_sarine_cer_no,
          custcol_xpm_digital_sarine_cer_no:
            element.custcol_xpm_digital_sarine_cer_no,
          custcolxpm_others_certificates_no:
            element.custcolxpm_others_certificates_no,
          custcol_xpm_gems_shape: element.custcol_xpm_gems_shape,
          custcol_xpm_item_color: element.custcol_xpm_item_color,
          custcol_xpm_item_clarity: element.custcol_xpm_item_clarity,
          custcol_xpm_item_c_p_s: element.custcol_xpm_item_c_p_s,
          custcol_xpm_item_rap_dis: element.custcol_xpm_item_rap_dis,
          custcol_xpm_diamond_info: element.custcol_xpm_diamond_info,
        });
      });

      objectValue.relationships.forEach((element) => {
        objectData.relationships.push({
          lineId: element.lineId,
          custcol_xpm_lines_id_number: element.custcol_xpm_lines_id_number,
          entityid: element.entityid,
          title: element.title,
          email: element.email,
          phone: element.phone,
          contactrole: element.contactrole,
          company: element.company,
          defaultshipping: element.defaultshipping,
          defaultbilling: element.defaultbilling,
          label: element.label,
          addressbookaddress_text: element.addressbookaddress_text,
        });

        // log.debug("objectData", objectData);
      });
      var poSearch = [];
      if (objectData.internalid) {
        poSearch =
          searchPO({
            id: objectData.internalid,
            // ref_doc: objectData.custbody_xpm_reference_doc_no,
          }) || [];
      }

      log.debug("poSearch", poSearch);

      // return poSearch;

      if (poSearch.length > 0) {
        for (let i = 0; i < poSearch.length; i++) {
          for (let j = 0; j < objectData.item.length; j++) {
            if (
              poSearch[i].status == "Open" ||
              poSearch[i].status == "Pending Billing/Partially Received" ||
              poSearch[i].status == "Pending Receipt"
            ) {
              if (
                poSearch[i].lineidnumber ==
                objectData.item[j].custcol_xpm_lines_id_number
              ) {
                if (poSearch[i].received == 0) {
                  log.debug("lineidnumber", poSearch[i].lineidnumber);
                  log.debug(
                    "objectValue.item[j].custcol_xpm_lines_id_number",
                    objectValue.item[j].custcol_xpm_lines_id_number
                  );

                  const poUpdate = record.load({
                    type: "purchaseorder",
                    id: poSearch[i].internalid,
                  });

                  const poId = setPO(poUpdate, objectData);

                  log.debug("poId > 0", poId);

                  if (!poId?.status) {
                    return {
                      status: "success",
                      message: "Transaction created",
                      TransactionId: poId,
                    };
                  } else {
                    return {
                      status: "Error",
                      message: poId.message,
                    };
                  }
                }
              }
            }
          }
        }

        poSearch.forEach((element) => {
          if (
            element.status == "Open" ||
            element.status == "Pending Billing/Partially Received" ||
            element.status == "Pending Receipt"
          ) {
            objectValue.item.forEach((element) => {});
          }
        });
      } else {
        var poRecord = record.create({
          type: "purchaseorder",
          // isDynamic: true,
        });
        let list_line_id_number = [];
        let po_document_number = "";

        const poId = setPO(poRecord, objectData);

        log.debug("poId else", poId);
        log.debug("!poId?.status", !poId?.status);

        if (!poId?.status) {
          const poUpdateLine = record.load({
            type: "purchaseorder",
            id: poId,
          });

          po_document_number = poUpdateLine.getValue("tranid");
          let lineItem = poUpdateLine.getLineCount("item");
          for (let index = 0; index < lineItem; index++) {
            const lineId = poUpdateLine.getSublistValue({
              sublistId: "item",
              fieldId: "custcol_xpm_lines_id_number",
              line: index,
            });

            if (!lineId) {
              poUpdateLine.setSublistValue({
                sublistId: "item",
                fieldId: "custcol_xpm_lines_id_number",
                line: index,
                value: "#" + poId + "_" + (parseInt(index) + 1),
              });
            }
            list_line_id_number.push(lineId);
          }

          const listContact = [
            // {
            //   entityid: "tester1234",
            //   title: "jobtitle",
            //   email: "tester@email.com",
            //   phone: "01234567",
            //   contactrole: "-40",
            //   company: "13",
            //   defaultshipping: true,
            //   defaultbilling: true,
            //   label: "00000",
            //   addressbookaddress_text:
            //     "Pranda Jewelry Public Company Limited 28, Bangna-Trad 28 Road, Bangna Tai Subdistrict Bangna District 10260 Thailand",
            // },
          ];

          listContact.forEach((element, index) => {
            poUpdateLine.setSublistValue({
              sublistId: "contacts",
              fieldId: "entityid",
              value: element.entityid,
              line: index,
            });
            poUpdateLine.setSublistValue({
              sublistId: "contacts",
              fieldId: "title",
              value: element.title,
              line: index,
            });
            poUpdateLine.setSublistValue({
              sublistId: "contacts",
              fieldId: "email",
              value: element.email,
              line: index,
            });
            poUpdateLine.setSublistValue({
              sublistId: "contacts",
              fieldId: "phone",
              value: element.phone,
              line: index,
            });
            poUpdateLine.setSublistValue({
              sublistId: "contacts",
              fieldId: "contactrole",
              value: element.contactrole,
              line: index,
            });
          });

          poUpdateLine.setValue("custbody_xpm_last_interface_time", new Date());

          poUpdateLine.save();
        }
        if (!poId?.status) {
          return {
            status: "success",
            message: "Transaction created",
            TransactionId: poId,
            DocumentNumber: po_document_number,
            lineidnumber: list_line_id_number,
          };
        } else {
          return {
            status: "Error",
            message: poId.message,
          };
        }
      }

      // var mrTask = task.create({
      //   taskType: task.TaskType.MAP_REDUCE,
      //   scriptId: "customscript_mr_pm_po",
      //   deploymentId: "customdeploy_mr_pm_po",
      //   params: { custscript_po_postdata: context },
      // });

      // var mrTaskId = mrTask.submit();
      // log.debug("mrTaskId", mrTaskId);
    } catch (error) {
      // throw error.messege
      log.error("Result error", error);
      return error;
      throw error;
    }
  }

  function _put(context) {}

  function _delete(context) {}

  function searchPO(params) {
    try {
      var poSearchObj = search.create({
        type: "purchaseorder",
        filters: [
          ["internalid", "anyof", params.id],
          // "AND",
          // ["mainline", "is", "T"],
          // "AND",
          // ["custbody_xpm_reference_doc_no", "startswith", params.ref_doc],
        ],
        columns: [
          "internalid",
          search.createColumn({ name: "tranid", label: "Document Number" }),
          search.createColumn({
            name: "custbody_xpm_reference_doc_no",
            label: "Reference Doc No.",
          }),
          search.createColumn({
            name: "quantityshiprecv",
            label: "Quantity Fulfilled/Received",
          }),
          search.createColumn({
            name: "custcol_xpm_lines_id_number",
            label: "#Lines ID Number",
          }),
          search.createColumn({ name: "statusref", label: "Status" }),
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
          document_number: e.getValue("tranid"),
          status: e.getText("statusref"),
          received: e.getValue({
            name: "quantityshiprecv",
            label: "Quantity Fulfilled/Received",
          }),
          lineidnumber: e.getValue({
            name: "custcol_xpm_lines_id_number",
            label: "#Lines ID Number",
          }),
          ref_doc: e.getValue("custbody_xpm_reference_doc_no"),
        };
      });

      return results;
    } catch (error) {
      log.debug("🚀 ~ searchPO ~ error:", error);
    }
  }

  function setPO(poRecord, objectData) {
    try {
      log.debug("objectData", objectData);

      const dateNow = new Date();

      const monthNow = dateNow.getMonth();
      const yearNow = dateNow.getFullYear();

      poRecord.setValue({
        fieldId: "custbody_pm_create_from_api",
        value: true,
      });

      poRecord.setValue({
        fieldId: "approvalstatus",
        value: 2,
      });
      poRecord.setValue({
        fieldId: "custbody_xpm_po_use_for",
        value: 1,
      });
      // const resultVendor = searchNameVendor({ name: objectData.entity });
      const resultVendor = searchNameVendor({ name: objectData.vendor_id });
      if (resultVendor.length > 0) {
        poRecord.setValue({
          fieldId: "entity",
          value: resultVendor[0].internalid,
        });
      } else {
        return {
          status: "Error",
          message: objectData.entity + " not found",
        };
      }

      // Set 'tranid' if present
      if (objectData.tranid) {
        // poRecord.setValue({
        //   fieldId: "tranid",
        //   value: objectData.tranid,
        // });
      }

      // Set 'currency' if present
      if (objectData.currency) {
        let currencySearch = objectData.currency == "THB" ? 1 : 2;
        poRecord.setValue({
          fieldId: "currency",
          value: currencySearch,
        });
      }

      // 'entity' is already handled above

      // Set 'trandate' if present
      if (objectData.trandate) {
        poRecord.setText({
          fieldId: "trandate",
          text: objectData.trandate,
        });
      } else {
        poRecord.setText({
          fieldId: "trandate",
          text: `${dateNow.getDate()}/${monthNow + 1}/${yearNow}`,
        });
      }

      // Set 'duedate' if present
      if (objectData.duedate) {
        poRecord.setText({
          fieldId: "duedate",
          text: objectData.duedate,
        });
      }

      // Set 'custbody_xpm_vendor_due_date' if present
      if (objectData.custbody_xpm_vendor_due_date) {
        poRecord.setText({
          fieldId: "custbody_xpm_vendor_due_date",
          text: objectData.custbody_xpm_vendor_due_date,
        });
      }

      // Set 'custbody_xpm_customer_expected_date' if present
      if (objectData.custbody_xpm_customer_expected_date) {
        poRecord.setText({
          fieldId: "custbody_xpm_customer_expected_date",
          text: objectData.custbody_xpm_customer_expected_date,
        });
      }

      // Set 'memo' if present
      if (objectData.memo) {
        poRecord.setValue({
          fieldId: "memo",
          value: objectData.memo,
        });
      }

      // Set 'custbody_xpm_po_head_memo' if present
      if (objectData.custbody_xpm_po_head_memo) {
        poRecord.setValue({
          fieldId: "custbody_xpm_po_head_memo",
          value: objectData.custbody_xpm_po_head_memo,
        });
      }

      // Set 'custbody_xpm_ordered_for' if present
      if (objectData.custbody_xpm_ordered_for) {
        const id_ordered_for = getInternal({
          type: "location",
          filters: [["name", "is", objectData.custbody_xpm_ordered_for]],
        });
        log.debug("id_ordered_for", id_ordered_for);
        if (id_ordered_for.length > 0) {
          poRecord.setValue({
            fieldId: "custbody_xpm_ordered_for",
            value: id_ordered_for[0].internalid,
          });
        }
      }

      // Set 'department' if present
      if (objectData.department) {
        const id_department = getInternal({
          type: "department",
          filters: [["name", "is", objectData.department]],
        });
        if (id_department.length > 0) {
          poRecord.setValue({
            fieldId: "department",
            value: id_department[0].internalid,
          });
        }
      }

      // Set 'location' if present
      if (objectData.location) {
        // const id_location = getInternal({
        //   type: "location",
        //   filters: [["name", "is", objectData.location]],
        // });
        const id_location = getInternalAndTaxBranch({
          type: "location",
          filters: [["name", "is", objectData.location]],
        });
        log.debug("id_location", id_location);

        if (id_location.length > 0) {
          poRecord.setValue({
            fieldId: "location",
            value: id_location[0].internalid,
          });

          poRecord.setValue({
            fieldId: "csegtaxbranch",
            value: id_location[0].taxbranch,
          });
        }
      }

      // Set 'csegtaxbranch' if present
      // if (objectData.csegtaxbranch) {
      //   const id_csegtaxbranch = getInternal({
      //     type: "customrecord_csegtaxbranch",
      //     filters: [["name", "is", objectData.csegtaxbranch]],
      //   });
      //   log.debug("id_csegtaxbranch", id_csegtaxbranch);
      //   if (id_csegtaxbranch.length > 0) {
      //     poRecord.setValue({
      //       fieldId: "csegtaxbranch",
      //       value: id_csegtaxbranch[0].internalid,
      //     });
      //   }
      // }

      // Set 'cseg_pm_channel' if present
      if (objectData.cseg_pm_channel) {
        const id_channel = getInternal({
          type: "customrecord_cseg_pm_channel",
          filters: [["name", "is", objectData.cseg_pm_channel]],
        });
        if (id_channel.length > 0) {
          poRecord.setValue({
            fieldId: "cseg_pm_channel",
            value: id_channel[0].internalid,
          });
        }
      }

      // Set 'cseg_xpm_product_bn' if present
      if (objectData.cseg_xpm_product_bn) {
        const id_product = getInternal({
          type: "customrecord_cseg_xpm_product_bn",
          filters: [["name", "is", objectData.cseg_xpm_product_bn]],
        });
        log.debug("id_product", id_product);

        if (id_product.length > 0) {
          poRecord.setValue({
            fieldId: "cseg_xpm_product_bn",
            value: id_product[0].internalid,
          });
        }
      }

      // Set 'billaddresslist' if present
      if (objectData.billaddresslist) {
        poRecord.setText({
          fieldId: "billaddresslist",
          value: objectData.billaddresslist,
        });
      }

      // The 'item' and 'relationships' arrays are handled below, so no need to set here

      // --- The rest of your original code ---
      if (objectData.custbody_xpm_vendor_due_date) {
        poRecord.setText({
          fieldId: "custbody_xpm_vendor_due_date",
          text: objectData.custbody_xpm_vendor_due_date,
        });
      }
      if (objectData.custbody_xpm_hotline_reportr) {
        poRecord.setValue({
          fieldId: "custbody_xpm_hotline_reportr",
          value: objectData.custbody_xpm_hotline_reportr,
        });
      }
      if (objectData.custbody_xpm_po_requestor) {
        const id_em = getInternal({
          type: "employee",
          filters: [["entityid", "is", objectData.custbody_xpm_po_requestor]],
        });
        log.debug("id_em", id_em);
        if (id_em.length > 0) {
          poRecord.setValue({
            fieldId: "custbody_xpm_po_requestor",
            value: id_em[0].internalid,
          });
        }
      }
      if (objectData.custbody_xpm_reference_doc_no) {
        poRecord.setValue({
          fieldId: "custbody_xpm_reference_doc_no",
          value: objectData.custbody_xpm_reference_doc_no,
        });
      }
      if (objectData.custbody_xpm_confirm_no) {
        poRecord.setValue({
          fieldId: "custbody_xpm_confirm_no",
          value: objectData.custbody_xpm_confirm_no,
        });
      }
      if (objectData.exchangerate) {
        poRecord.setValue({
          fieldId: "exchangerate",
          value: objectData.exchangerate,
        });
      }
      if (objectData.terms) {
        poRecord.setValue({
          fieldId: "terms",
          value: objectData.terms,
        });
      }
      if (objectData.incoterm) {
        poRecord.setValue({
          fieldId: "incoterm",
          value: objectData.incoterm,
        });
      }
      if (objectData.custbody_xpm_examiner_approver_type_1) {
        poRecord.setValue({
          fieldId: "custbody_xpm_examiner_approver_type_1",
          value: objectData.custbody_xpm_examiner_approver_type_1,
        });
      }
      if (objectData.custbody_xpm_examiner_approver_type_2) {
        poRecord.setValue({
          fieldId: "custbody_xpm_examiner_approver_type_2",
          value: objectData.custbody_xpm_examiner_approver_type_2,
        });
      }
      if (objectData.custbody_xpm_examiner_approver_type_3) {
        poRecord.setValue({
          fieldId: "custbody_xpm_examiner_approver_type_3",
          value: objectData.custbody_xpm_examiner_approver_type_3,
        });
      }
      if (objectData.custbody_xpm_examiner_approver_type_4) {
        poRecord.setValue({
          fieldId: "custbody_xpm_examiner_approver_type_4",
          value: objectData.custbody_xpm_examiner_approver_type_4,
        });
      }
      if (objectData.custbody_xpm_po_examiner_1) {
        poRecord.setValue({
          fieldId: "custbody_xpm_po_examiner_1",
          value: objectData.custbody_xpm_po_examiner_1,
        });
      }
      if (objectData.custbody_xpm_po_examiner_2) {
        poRecord.setValue({
          fieldId: "custbody_xpm_po_examiner_2",
          value: objectData.custbody_xpm_po_examiner_2,
        });
      }
      if (objectData.custbody_xpm_po_examiner_3) {
        poRecord.setValue({
          fieldId: "custbody_xpm_po_examiner_3",
          value: objectData.custbody_xpm_po_examiner_3,
        });
      }
      if (objectData.custbody_xpm_po_examiner_4) {
        poRecord.setValue({
          fieldId: "custbody_xpm_po_examiner_4",
          value: objectData.custbody_xpm_po_examiner_4,
        });
      }
      if (objectData.custbody_xpm_close_po) {
        poRecord.setValue({
          fieldId: "custbody_xpm_close_po",
          value: objectData.custbody_xpm_close_po,
        });
      }
      if (objectData.custbody_xpm_void_po) {
        poRecord.setValue({
          fieldId: "custbody_xpm_void_po",
          value: objectData.custbody_xpm_void_po,
        });
      }
      if (objectData.custrecord_xpm_po_void_reason) {
        poRecord.setValue({
          fieldId: "custrecord_xpm_po_void_reason",
          value: objectData.custrecord_xpm_po_void_reason,
        });
      }
      if (objectData.custrecord_xpm_po_void_by) {
        poRecord.setValue({
          fieldId: "custrecord_xpm_po_void_by",
          value: objectData.custrecord_xpm_po_void_by,
        });
      }
      if (objectData.custrecord_xpm_po_void_date) {
        poRecord.setValue({
          fieldId: "custrecord_xpm_po_void_date",
          value: objectData.custrecord_xpm_po_void_date,
        });
      }

      if (objectData.custbody_xpm_void_po) {
        const poVoidDetail = record.create({
          type: "customrecord_xpm_po_void_details",
        });
        poVoidDetail.setValue(
          "custrecord_xpm_po_void_transaction",
          objectData.internalid
        );
        poVoidDetail.setValue(
          "custrecord_xpm_po_void_reason",
          objectData.custrecord_xpm_po_void_reason
        );
        poVoidDetail.setText(
          "custrecord_xpm_po_void_by",
          objectData.custrecord_xpm_po_void_by
        );
        poVoidDetail.setValue("custrecord_xpm_po_void_date", new Date());
        const idVoid = poVoidDetail.save();
        log.debug("idVoid", idVoid);

        if (idVoid) {
          poRecord.setValue({
            fieldId: "memo",
            value: "VOID",
          });
          // log.debug("po_void", po_void);
        }
      }

      objectData.item.forEach((element, index) => {
        const id_item = getInternal({
          type: "item",
          filters: [["name", "is", element.item]],
        });
        log.debug("id_item", id_item);

        if (
          objectData.custbody_xpm_close_po ||
          objectData.custbody_xpm_void_po
        ) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "isclosed",
            value: true,
            line: index,
          });
        }

        if (id_item.length > 0) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "item",
            value: id_item[0].internalid,
            line: index,
          });
        }

        poRecord.setSublistValue({
          sublistId: "item",
          fieldId: "quantity",
          value: element.quantity,
          line: index,
        });

        poRecord.setSublistValue({
          sublistId: "item",
          fieldId: "custcol_xpm_po_memo_line",
          value: element.custcol_xpm_po_memo_line,
          line: index,
        });

        const id_unit = getInternal({
          type: "unitstype",
          filters: [["name", "is", element.units]],
        });

        if (id_unit.length > 0) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "units",
            value: id_unit[0].internalid,
            line: index,
          });
        }

        poRecord.setSublistValue({
          sublistId: "item",
          fieldId: "rate",
          value: element.rate,
          line: index,
        });

        poRecord.setSublistValue({
          sublistId: "item",
          fieldId: "amount",
          value: element.amount,
          line: index,
        });

        if (element.taxcode) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "taxcode",
            value: element.taxcode,
            line: index,
          });
        }

        if (element.taxrate1) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "taxrate1",
            value: element.taxrate1,
            line: index,
          });
        }

        if (element.taxrate1) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "tax1amt",
            value: element.tax1amt,
            line: index,
          });
        }

        if (element.grossamt) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "grossamt",
            value: element.grossamt,
            line: index,
          });
        }

        if (element.custcol_xpm_fg_no) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_fg_no",
            value: element.custcol_xpm_fg_no,
            line: index,
          });
        }
        if (element.custcol_xpm_item_size) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_size",
            value: element.custcol_xpm_item_size,
            line: index,
          });
        }
        if (element.custcol_xpm_fg_no) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_fg_no",
            value: element.custcol_xpm_fg_no,
            line: index,
          });
        }
        if (element.custcol_xpm_item_size_ct) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_size_ct",
            value: element.custcol_xpm_item_size_ct,
            line: index,
          });
        }
        if (element.custcol_xpm_item_weight) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_weight",
            value: element.custcol_xpm_item_weight,
            line: index,
          });
        }
        if (element.custcol_xpm_gems_shape) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_gems_shape",
            value: element.custcol_xpm_gems_shape,
            line: index,
          });
        }
        if (element.custcol_xpm_item_color) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_color",
            value: element.custcol_xpm_item_color,
            line: index,
          });
        }
        if (element.custcol_xpm_item_clarity) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_clarity",
            value: element.custcol_xpm_item_clarity,
            line: index,
          });
        }
        if (element.custcol_xpm_item_c_p_s) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_c_p_s",
            value: element.custcol_xpm_item_c_p_s,
            line: index,
          });
        }
        if (element.custcol_xpm_item_rap_dis) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_item_rap_dis",
            value: element.custcol_xpm_item_rap_dis,
            line: index,
          });
        }
        if (element.custcol_xpm_diamond_info) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_diamond_info",
            value: element.custcol_xpm_diamond_info,
            line: index,
          });
        }
        if (element.description) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "description",
            value: element.description,
            line: index,
          });
        }

        // Set department if present
        if (element.department) {
          const id_department = getInternal({
            type: "department",
            filters: [["name", "is", element.department]],
          });
          if (id_department.length > 0) {
            poRecord.setSublistValue({
              sublistId: "item",
              fieldId: "department",
              value: id_department[0].internalid,
              line: index,
            });
          }
        }

        // Set cseg_xpm_product_bn if present
        if (element.cseg_xpm_product_bn) {
          const id_product = getInternal({
            type: "customrecord_cseg_xpm_product_bn",
            filters: [["name", "is", element.cseg_xpm_product_bn]],
          });
          if (id_product.length > 0) {
            poRecord.setSublistValue({
              sublistId: "item",
              fieldId: "cseg_xpm_product_bn",
              value: id_product[0].internalid,
              line: index,
            });
          }
        }

        // Set location if present
        if (element.location) {
          const id_location = getInternal({
            type: "location",
            filters: [["name", "is", element.location]],
          });

          // const id_location = getInternalAndTaxBranch({
          //   type: "location",
          //   filters: [["name", "is", element.location]],
          // });

          if (id_location.length > 0) {
            poRecord.setSublistValue({
              sublistId: "item",
              fieldId: "location",
              value: id_location[0].internalid,
              line: index,
            });

            // poRecord.setSublistValue({
            //   sublistId: "item",
            //   fieldId: "cseg_pm_channel",
            //   value: id_location[0].taxbranch,
            //   line: index,
            // });
          }
        }

        // Set cseg_pm_channel if present
        if (element.cseg_pm_channel) {
          const id_channel = getInternal({
            type: "customrecord_cseg_pm_channel",
            filters: [["name", "is", element.cseg_pm_channel]],
          });
          if (id_channel.length > 0) {
            poRecord.setSublistValue({
              sublistId: "item",
              fieldId: "cseg_pm_channel",
              value: id_channel[0].internalid,
              line: index,
            });
          }
        }

        if (element.expectedreceiptdate) {
          poRecord.setSublistText({
            sublistId: "item",
            fieldId: "expectedreceiptdate",
            text: element.expectedreceiptdate,
            line: index,
          });
        }

        if (element.lineId) {
          poRecord.setSublistValue({
            sublistId: "item",
            fieldId: "custcol_xpm_lines_id_number",
            value: element.lineId,
            line: index,
          });
        }
      });

      // var createContact = record.create({
      //   type: "contact",
      // });

      objectData.relationships.forEach((element, index) => {
        poRecord.setSublistValue({
          sublistId: "contacts",
          fieldId: "entityid",
          value: element.entityid,
          line: index,
        });
        poRecord.setSublistValue({
          sublistId: "contacts",
          fieldId: "title",
          value: element.title,
          line: index,
        });
        poRecord.setSublistValue({
          sublistId: "contacts",
          fieldId: "email",
          value: element.email,
          line: index,
        });
        poRecord.setSublistValue({
          sublistId: "contacts",
          fieldId: "phone",
          value: element.phone,
          line: index,
        });
        poRecord.setSublistValue({
          sublistId: "contacts",
          fieldId: "contactrole",
          value: element.contactrole,
          line: index,
        });
        // createContact.setValue({
        //   fieldId: "entityid",
        //   value: element.entityid,
        // });
        // createContact.setValue({
        //   fieldId: "title",
        //   value: element.title,
        // });
        // createContact.setValue({
        //   fieldId: "company",
        //   value: element.company,
        // });
        // createContact.setValue({
        //   fieldId: "email",
        //   value: element.email,
        // });
        // createContact.setValue({
        //   fieldId: "phone",
        //   value: element.phone,
        // });
        // createContact.setValue({
        //   fieldId: "contactrole",
        //   value: element.contactrole,
        // });
        // createContact.setValue({
        //   fieldId: "defaultshipping",
        //   value: element.defaultshipping,
        // });
        // createContact.setValue({
        //   fieldId: "defaultbilling",
        //   value: element.defaultbilling,
        // });
        // createContact.setValue({
        //   fieldId: "label",
        //   value: element.label,
        // });
        // createContact.setText({
        //   fieldId: "addressbookaddress_text",
        //   text: element.addressbookaddress_text,
        // });
        // createContact.save();
      });
      // return "test";

      poRecord.setValue("custbody_xpm_last_interface_time", new Date());

      const poId = poRecord.save();
      // const poId = { status: "error", message: "test" };

      return poId;
    } catch (error) {
      log.debug("🚀 ~ setPO ~ error:", error);
      return {
        status: "Error",
        message: error.message,
      };
    }
  }

  function searchNameVendor(params) {
    try {
      log.debug("searchNameVendor params", params);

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

  return {
    get: _get,
    post: _post,
    put: _put,
    delete: _delete,
  };
});
