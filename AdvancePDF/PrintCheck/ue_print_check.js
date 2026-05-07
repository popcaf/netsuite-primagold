/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(["N/record"], function (record) {
  function beforeLoad(context) {
    const rec = context.newRecord;
    const form = context.form;
    if (context.type == context.UserEventType.CREATE) {
      try {
        if (context.request.parameters?.cred) {
          var credId = context.request.parameters.cred;
          const creditmemoRecord = record.load({
            type: "creditmemo",
            id: credId,
          });

          const isDepartment = creditmemoRecord.getValue("department");
          if (isDepartment.length > 0) {
            rec.setValue("department", isDepartment);
          }
          const isDesct = creditmemoRecord.getValue(
            "custbody_v1_busunit_short_desct_tran"
          );
          if (isDesct.length > 0) {
            ๆ
            rec.setValue("custbody_v1_busunit_short_desct_tran", isDesct);
          }
          const isClass = creditmemoRecord.getValue("class");
          if (isClass.length > 0) {
            rec.setValue("class", isClass);
          }
          const isLocation = creditmemoRecord.getValue("location");
          if (isLocation.length > 0) {
            rec.setValue("location", isLocation);
          }
          const isTaxbranch = creditmemoRecord.getValue("csegtaxbranch");
          if (isTaxbranch.length > 0) {
            rec.setValue("csegtaxbranch", isTaxbranch);
          }
        }
      } catch (error) {
        log.error("Print Check Create Event error", error);
      }
    }
    if (context.type == context.UserEventType.VIEW) {
      try {
        // add button
        form.clientScriptModulePath = "./cs_print_check.js";
        let method = rec.getValue("custbody_xv1_payment_method");
        let show = true;
        let voided = rec.getValue("voided");

        let tobeprinted = rec.getValue("tobeprinted");

        let account = rec.getValue("account");

        if (rec.type == "vendorpayment" && rec.type == "customerrefund") {
          if (method != 2) show = false;
        }

        if (voided == 'T') show = false;

        let approvalstatus = ''

        if (rec.type == 'vendorpayment' || rec.type == 'check') {
          approvalstatus = rec.getValue("approvalstatus") || rec.getValue("custbody_xpm_approval_status");
          if (approvalstatus != 2) show = false;
        }

        if (show) {
          if (!voided || !tobeprinted)
            form.addButton({
              id: "custpage_print_check",
              label: "Print Cheque",
              functionName: `printCheque(${rec.id},${account})`,
            });
        }
      } catch (error) {
        log.error("Print Check error", error);
      }
    }
  }

  function beforeSubmit(context) { }

  function afterSubmit(context) {
    const rec = context.newRecord;
    const oldrec = context.oldRecord;
    try {
      let account = rec.getValue("account");
      let pritncheck = rec.getValue("tobeprinted");
      let oldpritncheck = oldrec.getValue("tobeprinted");

      let tranid = rec.getValue("tranid");
      let oldTranid = oldrec.getValue("tranid");

      if (oldpritncheck != pritncheck) {
        if (pritncheck) {
          log.debug("Print Check", "Print Check");
          log.debug("tranid", tranid);
          log.debug("oldTranid", oldTranid);

          let accrec = record.load({
            type: "account",
            id: account,
          });

          let number = accrec.getValue("curdocnum");

          if (parseFloat(oldTranid) >= parseFloat(number)) {
            accrec.setValue("curdocnum", parseFloat(oldTranid) + 1);
          }
          accrec.save();
        }
      }
    } catch (error) {
      log.debug("Print Check After Submit error", error);
    }
  }

  return {
    beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit,
  };
});
