/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function beforeLoad(context) {
    const rec = context.newRecord;
    const field = context.fieldId
    try {
      if (context.type == context.UserEventType.CREATE) {

        let lineType = ['item', 'expense', 'line']
        if (rec.type == 'itemreceipt') {
          lineType.forEach(type => {
            let lineCount = rec.getLineCount({ sublistId: type })
            if (lineCount > 0) {
              for (let i = 0; i < lineCount; i++) {
                let productBrand = rec.getSublistValue({ fieldId: 'cseg_xpm_product_bn', sublistId: type, line: i })
                if (productBrand) {
                  rec.setSublistValue({ fieldId: 'cseg_xpm_fam_prd_bn', value: productBrand, sublistId: type, line: i })

                  let prdbrand = getSublistValue({ fieldId: 'cseg_xpm_product_bn', sublistId: type, line: i })
                }
              }
            }
          })
        }

        // let taxbracnfield = rec.getSublistField({ fieldId: 'csegtaxbranch', sublistId: type })
        // taxbracnfield.isMandatory = false

        // log.debug('taxbracnfield', taxbracnfield)
      }
    } catch (error) {
      log.error('beforeLoad', error)
    }



  }

  function beforeSubmit(context) {
    const rec = context.newRecord;
    try {
      if (context.type == context.UserEventType.CREATE) {
        try {
          let memo = rec.getValue('memo')
          if (memo == "Invoice for Asset Disposal" && rec.type == 'invoice') {
            rec.setText("custbody_pm_ar_invoice_type", "IVHO")

            let trandate = rec.getValue('trandate')
            rec.setValue('custbody_pm_doc_date', trandate)
          }
        } catch (error) {
          log.error('set Default error', error)
        }

        try {
          if (rec.type !== 'customrecord_ncfar_asset' && rec.type !== 'customrecord_ncfar_assetproposal') {

            let lineType = ['item', 'expense', 'line']

            // New Loop for Sovle Mandatory
            // Get Memo in Line
            // let memo = ''
            // lineType.forEach(type => {
            //   let lineCount = rec.getLineCount({ sublistId: type })
            //   if (lineCount > 0) {
            //     for (let i = 0; i < lineCount; i++) {
            //       let memoLine = rec.getSublistValue({ fieldId: 'memo', sublistId: type, line: i })
            //       if (memoLine) {
            //         memo = memoLine
            //       }
            //       rec.setValue('cseg_pm_channel', 1)
            //       rec.setSublistValue({
            //         sublistId: type,
            //         fieldId: 'cseg_pm_channel',
            //         line: i,
            //         value: 1
            //       })
            //     }
            //   }
            // })
            // log.debug('memo', memo)

            lineType.forEach(type => {
              let lineCount = rec.getLineCount({ sublistId: type })


              log.debug('lineCount', lineCount)

              if (lineCount > 0) {
                for (let i = 0; i < lineCount; i++) {
                  log.debug('i', i)
                  try {
                    if (rec.type == 'itemreceipt' || rec.type == 'vendorbill' || rec.type == 'journalentry') {
                      let productBrand = rec.getSublistValue({ fieldId: 'cseg_xpm_product_bn', sublistId: type, line: i })
                      log.debug('productBrand', productBrand)
                      if (productBrand) {
                        rec.setSublistValue({ fieldId: 'cseg_xpm_fam_prd_bn', value: productBrand, sublistId: type, line: i })
                      }
                    } else {
                      let productBrandFam = rec.getSublistValue({ fieldId: 'cseg_xpm_fam_prd_bn', sublistId: type, line: i })

                      if (productBrandFam) {
                        rec.setSublistValue({ fieldId: 'cseg_xpm_product_bn', value: productBrandFam, sublistId: type, line: i })

                        let prdbrand = rec.getSublistValue({ fieldId: 'cseg_xpm_product_bn', sublistId: type, line: i })

                        rec.setValue('cseg_xpm_product_bn', productBrandFam)



                        let channel = rec.getSublistValue({ fieldId: 'cseg_pm_channel', sublistId: type, line: i })
                        rec.setValue('cseg_pm_channel', channel)
                      }

                    }
                  } catch (error) {
                    log.error('set Product Brand CH error', error)
                  }
                }
              }
            })
          }

        } catch (error) {
          log.error('set Product Brand error', error)
        }

        if (rec.type == 'customrecord_ncfar_assetproposal') {

          let res = rec.getValue('custrecord_propresidvalue')

          if (!res) {
            rec.setValue('custrecord_propresidvalue', 1)
          }
        }
      }
    } catch (error) {
      log.error('beforeSubmit', error)
    }

    // let lineType = ['item', 'expense', 'line']
    // // Mandatory Field
    // lineType.forEach(type => {
    //   try {
    //     let lineCount = rec.getLineCount({ sublistId: type })
    //     // log.debug('manda', 'manda')
    //     // log.debug('lineCount', lineCount)

    //     // let taxbracnfield = rec.getSublistField({ fieldId: 'csegtaxbranch', sublistId: type })
    //     // taxbracnfield.isMandatory = false
    //     let sublistField = rec.getSublistFields({ sublistId: type })
    //     log.debug('sublistField', sublistField)


    //     // if (lineCount > 0) {
    //     // for (let i = 0; i < lineCount; i++) {
    //     // let productBrandFam = rec.getSublistValue({ fieldId: 'cseg_xpm_fam_prd_bn', sublistId: type, line: i })
    //     // let channel = rec.getSublistField({ fieldId: 'cseg_pm_channel', sublistId: type, line: 0 })
    //     // log.debug('channel', channel)

    //     // channel.isMandatory = false
    //     // log.debug('channel', channel)
    //     // }
    //     // }
    //   } catch (error) {
    //     log.error('channel error', error)
    //   }
    // })
  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
      if (context.type !== context.UserEventType.VIEW) {
        try {
          if (rec.type == 'customrecord_ncfar_asset') {
            let inv = rec.getValue('custrecord_assetsalesinvoice')
            log.debug('inv', inv)
            if (inv) {
              let famrec = record.load({
                type: 'customrecord_ncfar_asset',
                id: rec.id,
                isDynamic: true,
              })

              let transrec = record.load({
                type: record.Type.INVOICE,
                id: inv,
                isDynamic: true,
              })

              let branchbrand = famrec.getValue('custrecord_xpm_product_brand_fam')
              let taxbranch = famrec.getValue('custrecord_inpth_fam_tax_bran')
              let channel = famrec.getValue('cseg_pm_channel')

              // transrec.setValue('cseg_xpm_product_bn', branchbrand)
              transrec.setValue('csegtaxbranch', taxbranch)
              transrec.setValue('cseg_pm_channel', channel)

              transrec.save()
            }
          }

        } catch (error) {
          log.error('set Default error', error)
        }
      }


    } catch (error) {
      log.error('afterSubmit', error)
    }
  }

  function searchFamAsset(id) {
    try {
      var recordModelSearch = search.create({
        type: "customrecord_ncfar_asset",
        filters: [

          ["custrecord_assetsalesinvoice", "anyof", id],
        ],
        columns:
          [
            "internalid",
            "name",
            "custrecord_xpm_product_brand_fam",
            "custrecord_inpth_fam_tax_bran",
            "cseg_pm_channel"
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = recordModelSearch.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalid: result.getValue('internalid'),
            name: result.getValue('name'),
            branchbrand: result.getValue('custrecord_xpm_product_brand_fam'),
            taxbranch: result.getValue('custrecord_inpth_fam_tax_bran'),
            channel: result.getValue('cseg_pm_channel')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchFamAsset error', error)
      return []
    }
  }

  return {
    beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
