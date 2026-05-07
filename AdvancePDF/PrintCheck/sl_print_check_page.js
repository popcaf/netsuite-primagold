/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/search', 'N/render', 'N/file', 'N/record', 'N/query', 'N/runtime'], function (serverWidget, search, render, file, record, query, runtime) {

  function onRequest(context) {
    const request = context.request;
    const response = context.response;

    let params = request.parameters;
    let print = params.print ? params.print : false

    if (!print) { //TODO GET Method
      try {
        //TODO Render page
        var form = serverWidget.createForm({
          title: 'Print Cheques'
        });

        form.clientScriptModulePath = './cs_print_check.js'

        // var fieldGroup = form.addFieldGroup({
        //   id: 'custpage_fieldgroup',
        //   label: 'Field Group'
        // });

        let searchTransactionResult = searchTransaction()

        let accountNewSet = []

        if (searchTransactionResult.length) {
          accountNewSet = [...new Set(searchTransactionResult.map(e => {
            return JSON.stringify({
              value: e.account,
              text: e.account_text
            })
          }))].map(e => JSON.parse(e))
        }


        form.addSubmitButton({
          label: 'Print'
        });

        let account = form.addField({
          id: 'custpage_account',
          type: serverWidget.FieldType.SELECT,
          label: 'Account',
        });

        account.addSelectOption({
          value: '',
          text: ''
        })

        if (accountNewSet.length) {
          accountNewSet.forEach(e => {
            account.addSelectOption({
              value: e.value,
              text: e.text
            })
          })
        }





        let firstCheckNumber = form.addField({
          id: 'custpage_check_number',
          type: serverWidget.FieldType.INTEGER,
          label: 'First Cheque Number',
        })


        let paramsacc = params.account ? params.account : ''
        if (paramsacc) {
          account.defaultValue = paramsacc

          let accrec = record.load({
            type: 'account',
            id: paramsacc,
            isDynamic: true
          })

          let accnumber = accrec.getValue('curdocnum')
          firstCheckNumber.defaultValue = accnumber ? accnumber : 1

        }
        firstCheckNumber.isMandatory = true

        let printBacktoFront = form.addField({
          id: 'custpage_print_back_to_front',
          type: serverWidget.FieldType.CHECKBOX,
          label: 'Print Back to Front',
        });

        // let type = form.addField({
        //   id: 'custpage_type',
        //   type: serverWidget.FieldType.SELECT,
        //   label: 'Type',
        // });

        // type.addSelectOption({
        //   value: '1',
        //   text: 'TTB Cheque'
        // })


        let lastCheckNumber = form.addField({
          id: 'custpage_last_check_number',
          type: serverWidget.FieldType.TEXT,
          label: 'Cheque Number',
        }).updateDisplayType({
          displayType: serverWidget.FieldDisplayType.DISABLED
        })

        createSublistTab(form, params)

        response.writePage(form);

      } catch (error) {
        log.debug('Print Check Error', error)
      }
    } else if (print) {
      try {
        let data = JSON.parse(params.data)

        let account = params.account ? params.account : ''
        let firstnumber = params.firstnumber ? params.firstnumber : ''
        let lastnumber = params.lastnumber ? params.lastnumber : ''
        let btof = params.btof == 'true' ? true : false
        let tranaccount = params.tranaccount ? params.tranaccount : ''

        if (data.length) {
          log.debug('data', data)
          log.debug('tranaccount', tranaccount)
          let searchTransactionforFindTranIdResult = searchTransactionforFindTranId(data.map(e => e))
          log.debug('searchTransactionforFindTranIdResult', searchTransactionforFindTranIdResult)



          let searchTransactionforPrintResult = searchTransactionforPrint(data.map(e => e))
          log.debug('searchTransactionforPrintResult', searchTransactionforPrintResult)

          if (searchTransactionforFindTranIdResult[0].tranid) {
            let searchTransactionforFindTranWithTranIdResult = searchTransactionforFindTranWithTranId(searchTransactionforFindTranIdResult[0].tranid.split('.')[0], tranaccount)

            if (searchTransactionforFindTranWithTranIdResult.length) searchTransactionforPrintResult = searchTransactionforFindTranWithTranIdResult
          }

          let searchVendorResult = searchVendor(searchTransactionforPrintResult.map(e => e.entity))
          let searchCustomerResult = searchCustomer(searchTransactionforPrintResult.map(e => e.entity))
          let searchCustomerQueryResult = searchCustomerQuery(searchTransactionforPrintResult.map(e => e.entity))
          let searchEmployeeResult = searchEmployee(searchTransactionforPrintResult.map(e => e.entity))

          log.debug('searchVendorResult', searchVendorResult)

          searchTransactionforPrintResult = searchTransactionforPrintResult.map((e, index) => {
            let vendor = searchVendorResult.find(f => f.internalid == e.entity)
            let customer = searchCustomerResult.find(f => f.internalid == e.entity)
            let customerquery = searchCustomerQueryResult.find(f => f.id == e.entity)

            let employee = searchEmployeeResult.find(f => f.internalid == e.entity)


            let entity_name = e.entity_name
            if (vendor) {



              if (!entity_name) {
                // try {
                //   // Change this
                //   let tranrec = record.load({
                //     type: searchTransactionforPrintResult[0].recordType,
                //     id: searchTransactionforPrintResult[0].internalid,
                //     isDynamic: true
                //   })

                //   let select = tranrec.getValue('payeeaddresslist')

                //   if (select > 0) {

                //     let searchEntityAddressResult = searchEntityAddress(searchTransactionforPrintResult[0].entity)

                //     if (searchEntityAddressResult.length) {
                //       let address = searchEntityAddressResult.filter(f => f.checkname).find(f => f.addressinternalid == select)
                //       if (address) entity_name = address.checkname
                //     }

                //   }
                //   // entity_name = vendor.addrname
                // } catch (error) {
                //   log.debug('searchEntityAddressResult error', error)
                // }
                entity_name = e.address_checkname
              }

              if (!entity_name) {
                entity_name = vendor.comments
              }

              if (!entity_name) {
                entity_name = vendor.printoncheckas
              }

              if (!entity_name) {
                entity_name = vendor.legalname
              }

              if (!entity_name) {
                entity_name = vendor.altname
              }
            }

            if (customer) {
              if (!entity_name) {
                entity_name = customer.comments
              }

              // addrname

              if (!entity_name) {

                try {
                  let transrec = record.load({
                    type: e.recordType,
                    id: e.internalid,
                    isDynamic: true
                  })

                  let addlist = transrec.getValue('payeeaddresslist')
                  log.debug('addlist', addlist)

                  if (addlist) {
                    let custaddr = searchCustomerResult.find(f => f.addressid == addlist)
                    log.debug('custaddr', custaddr)
                    entity_name = custaddr.checkname
                  }
                } catch (error) {
                  log.debug('searchCustomerResult error', error)
                }

              }


              if (!entity_name) {

                entity_name = customerquery.printoncheckas !== null ? customerquery.printoncheckas : ''
              }

              if (!entity_name) {
                entity_name = customer.legalname
              }

              if (!entity_name) {
                log.debug('4')

                entity_name = customer.altname
              }
            }

            if (employee) {
              if (!entity_name) {
                entity_name = employee.name
              }
            }

            let bahtTextResult = bahtText(Math.abs(e.amount))
            return {
              ...e,
              amount: Math.abs(e.amount),
              bahtText: bahtTextResult,
              entity_name: entity_name
            }
          })


          log.debug('searchTransactionforPrintResult', searchTransactionforPrintResult)

          let entity_new_set = [...new Set(searchTransactionforPrintResult.map(e => {
            return JSON.stringify({
              // entity: e.entity,
              entity_name: e.entity_name,
              address_checkname: e.address_checkname
            })
          }))].map(e => JSON.parse(e))
          log.debug('entity_new_set', entity_new_set)


          entity_new_set = entity_new_set.map(e => {

            // let filter = searchTransactionforPrintResult.filter(f => f.entity == e.entity && f.address_checkname == e.address_checkname && f.entity_name == e.entity_name)
            let filter = searchTransactionforPrintResult.filter(f => f.address_checkname == e.address_checkname && f.entity_name == e.entity_name)

            // SortDate DD/MM/YYYY
            filter = filter.sort((a, b) => {
              let dateA = a.date.split('/').reverse().join('')
              let dateB = b.date.split('/').reverse().join('')
              return dateA - dateB
            })

            return {
              // entity: e.entity,
              internalid: filter[0].internalid,
              entity_name: e.entity_name,
              address_checkname: e.address_checkname,
              data: filter,
              dataLength: filter.length
            }
          })


          entity_new_set = entity_new_set.map(e => {
            let number = 0

            log.debug('e', e)

            let amount = 0

            log.debug('e.data', e.data.length)

            let mapdata = e.data.map((f, index) => {
              number++
              let runningnumber
              if (e.data.length > 1) { runningnumber = `${firstnumber}.${number}` }
              else { runningnumber = firstnumber }

              if (account && firstnumber && lastnumber) {
                let type
                if (f.type == 'Check') type = 'check'
                if (f.type == 'CustRfnd') type = 'customerrefund'
                if (f.type == 'VendPymt') type = 'vendorpayment'

                record.submitFields({
                  type: type,
                  id: f.internalid,
                  values: {
                    tobeprinted: false,
                    tranid: runningnumber
                  }
                })
              }

              amount = parseFloat(amount) + parseFloat(f.amount)

              log.debug('runningnumber', runningnumber)
              return {
                ...f,
                number: runningnumber
              }
            })

            firstnumber++
            return {
              ...e,
              // data: data,
              amount: amount,
              internalid: e.internalid,
              // "internalid": data[0].internalid,
              "tranid": mapdata[0].tranid,
              "transactionnumber": mapdata[0].transactionnumber,
              "date": mapdata[0].date,
              "entity": mapdata[0].entity,
              "entity_text": mapdata[0].entity_text,
              "entity_name": mapdata[0].entity_name,
              "type": mapdata[0].type,
              "type_text": mapdata[0].type_text,
              "currency": mapdata[0].currency,
              "currency_text": mapdata[0].currency_text,
              "amount": amount,
              "ac": mapdata[0].ac,
              "recordType": mapdata[0].recordType,
              // "number": "654330.1"
            }
          })

          log.debug('firstnumber', firstnumber)

          log.debug('entity_new_set', entity_new_set)

          // if (account) {
          //   try {
          //     let accrec = record.load({
          //       type: 'account',
          //       id: account,
          //       isDynamic: true
          //     })
          //     accrec.setValue('curdocnum', parseFloat(lastnumber) + 1)
          //     accrec.save()
          //   } catch (error) {
          //     log.error('account error', error)
          //   }
          // }


          searchTransactionforPrintResult = entity_new_set

          // if (account && firstnumber && lastnumber) {
          //   searchTransactionforPrintResult.forEach(e => {
          //     let type
          //     if (e.type == 'Check') type = 'check'
          //     if (e.type == 'CustRfnd') type = 'customerrefund'
          //     if (e.type == 'VendPymt') type = 'vendorpayment'

          // record.submitFields({
          //   type: type,
          //   id: e.internalid,
          //   values: {
          //     tobeprinted: false, 
          //     tranid: firstnumber
          //   }
          // })

          //     firstnumber++
          //   })
          // }

          if (btof) {
            let sort = searchTransactionforPrintResult.map(e => parseFloat(e.internalid)).sort((a, b) => b - a)
            log.debug('sort', sort)

            searchTransactionforPrintResult = sort.map(e => {
              let result = searchTransactionforPrintResult.find(f => f.internalid == e)
              return result
            })
          }

          searchTransactionforPrintResult = searchTransactionforPrintResult.map((e, index) => {
            let newDate = splitDate(e.date)

            let bahtTextResult = bahtText(Math.abs(e.amount))
            return {
              ...e,
              d1: newDate.d1,
              d2: newDate.d2,
              m1: newDate.m1,
              m2: newDate.m2,
              y1: newDate.y1,
              y2: newDate.y2,
              y3: newDate.y3,
              y4: newDate.y4,
              amount: Math.abs(e.amount),
              bahtText: bahtTextResult,
            }
          })

          log.debug('searchTransactionforPrintResult Final', searchTransactionforPrintResult)



          // Render Print Check
          let xmlTemplateFile = file.load('./print_cheques.template.xml')

          let renderer = render.create();
          renderer.templateContent = xmlTemplateFile.getContents()

          renderer.addCustomDataSource({
            format: render.DataSource.OBJECT,
            alias: 'JSON_Data',
            data: {
              data: searchTransactionforPrintResult
            }
          });

          var pdfResult = renderer.renderAsPdf();
          //pdfResult.name = 'pdftemplate.pdf';
          log.debug('pdf', JSON.stringify(pdfResult));
          context.response.writeFile({
            file: pdfResult,
            isInline: true
          });
        }
      } catch (error) {
        log.error('render error', error)
      }
    }
  }

  function splitDate(date) {
    let datesplit = date.split('/')
    datesplit[0] = datesplit[0].padStart(2, '0')
    datesplit[1] = datesplit[1].padStart(2, '0')
    let d1 = datesplit[0][0]
    let d2 = datesplit[0][1]
    let m1 = datesplit[1][0]
    let m2 = datesplit[1][1]
    let y1 = datesplit[2][0]
    let y2 = datesplit[2][1]
    let y3 = datesplit[2][2]
    let y4 = datesplit[2][3]

    let result = {
      d1: d1,
      d2: d2,
      m1: m1,
      m2: m2,
      y1: y1,
      y2: y2,
      y3: y3,
      y4: y4,
    }
    return result
  }

  function searchTransaction() {
    try {
      var transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["mainline", "is", "T"],
            "AND",
            ["status", "noneof", "VendPymt:V", "Check:V", "CustRfnd:V"],
            "AND",
            ["tobeprinted", "is", "T"],
            "AND",
            // [[["type", "anyof", "VendPymt", "CustRfnd"], "AND", ["custbody_xv1_payment_method", "anyof", "2"]], "OR", [["type", "anyof", "Check"]]]
            [
              ["type", "anyof", "VendPymt", "CustRfnd", "Check", "CashRfnd"], "AND",
              [
                ["formulatext: {custbody_inpth_payment_method}", "contains", "Cheque"],
                'OR',
                ["formulatext: {custbody_inpth_payment_method}", "contains", "Check"]
              ]
            ],
            "AND",
            [
              [
                ["type", "anyof", "VendPymt"],
                "AND",
                ["approvalstatus", "anyof", "2"],
              ],
              "OR",
              [
                ["type", "anyof", "Check"],
                "AND",
                ["custbody_xpm_approval_status", "anyof", "2"]
              ],
              "OR",
              ["type", "anyof", "CustRfnd", "CashRfnd"]
            ]
          ],
        columns:
          [
            "internalid",
            "trandate",
            "asofdate",
            "postingperiod",
            "taxperiod",
            "type",
            "tranid",
            "entity",
            "account",
            "memo",
            "amount",
            "currency",
            "statusref",
            "transactionnumber",
            "account",
          ]
      })
      var results = []
      var i = 0
      var resultSet = transactionSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalid: e.getValue('internalid'),
          tranid: e.getValue('tranid'),
          transactionnumber: e.getValue('transactionnumber'),
          date: e.getText('trandate'),
          entity: e.getValue('entity'),
          entity_text: e.getText('entity'),
          entity_text: e.getText('entity'),
          type: e.getValue('type'),
          type_text: e.getText('type'),
          currency: e.getValue('currency'),
          currency_text: e.getText('currency'),
          amount: e.getValue('amount'),
          account: e.getValue('account'),
          account_text: e.getText('account'),

        }
      })

      return results;

    } catch (error) {
      log.debug('searchTransaction Error', error)
      return []

    }
  }

  function searchEntityAddress(id) {
    try {
      var vendorSearchObj = search.create({
        type: "vendor",
        filters: [
          ["internalid", "anyof", id],
        ],
        columns: [
          search.createColumn({
            name: "entityid",
            sort: search.Sort.ASC,
            label: "Name",
          }),
          search.createColumn({ name: "internalid", label: "internalid" }),
          search.createColumn({ name: "email", label: "Email" }),
          search.createColumn({ name: "phone", label: "Phone" }),
          search.createColumn({ name: "altphone", label: "Office Phone" }),
          search.createColumn({ name: "fax", label: "Fax" }),
          search.createColumn({ name: "altemail", label: "Alt. Email" }),
          search.createColumn({
            name: "isdefaultbilling",
            label: "Default Billing Address",
          }),
          search.createColumn({ name: "address", label: "Address" }),
          search.createColumn({ name: "address1", label: "Address 1" }),
          search.createColumn({ name: "address2", label: "Address 2" }),
          search.createColumn({ name: "address3", label: "Address 3" }),
          // search.createColumn({
          //   name: "addressinternalid",
          //   label: "Address Internal ID",
          // }),
          search.createColumn({
            name: "addressinternalid",
            join: "Address"
          }),
          search.createColumn({ name: "addresslabel", label: "Address Label" }),
          search.createColumn({ name: "addressphone", label: "Address Phone" }),
          search.createColumn({ name: "addressee", label: "Addressee" }),
          search.createColumn({ name: "city", label: "city" }),
          search.createColumn({ name: "zipcode", label: "Zip Code" }),
          search.createColumn({ name: "country", label: "Country" }),
          search.createColumn({
            name: "custrecord_inpth_branch_cheque_name",
            join: "Address"
          }),

        ],
      });
      var results = [];
      var i = 0;
      var resultSet = vendorSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      for (var i = 0; i < slice.length; i++) {
        results.push({
          internalid: slice[i].getValue("internalid"),
          trandate: slice[i].getValue("trandate"),
          address1: slice[i].getValue("address1"),
          address2: slice[i].getValue("address2"),
          zipcode: slice[i].getValue("zipcode"),
          city: slice[i].getValue("city"),
          country: slice[i].getText("country"),
          addressee: slice[i].getValue("addressee"),
          addresslabel: slice[i].getValue("addresslabel"),
          addressinternalid: slice[i].getValue({
            name: "addressinternalid",
            join: "Address"
          }),
          isdefaultbilling: slice[i].getValue("isdefaultbilling"),
          phone: slice[i].getValue("addressphone"),
          checkname: slice[i].getValue({
            name: "custrecord_inpth_branch_cheque_name",
            join: "Address"
          }),
        });
      }

      return results;
    } catch (error) {
      log.debug("searchEntityAddress Error", error);
      return [];
    }
  }

  function searchTransactionAccount(acc) {
    try {
      var transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["mainline", "is", "T"],
            "AND",
            ["status", "noneof", "VendPymt:V", "Check:V", "CustRfnd:V"],
            "AND",
            ["tobeprinted", "is", "T"],
            "AND",
            ["account", "anyof", acc],
            "AND",
            // [[["type", "anyof", "VendPymt", "CustRfnd"], "AND", ["custbody_xv1_payment_method", "anyof", "2"]], "OR", [["type", "anyof", "Check"]]]
            [
              ["type", "anyof", "VendPymt", "CustRfnd", "Check"], "AND",
              [
                ["formulatext: {custbody_inpth_payment_method}", "contains", "Cheque"],
                'OR',
                ["formulatext: {custbody_inpth_payment_method}", "contains", "Check"]
              ]
            ],
            "AND",
            [
              [
                ["type", "anyof", "VendPymt"],
                "AND",
                ["approvalstatus", "anyof", "2"],
              ],
              "OR",
              [
                ["type", "anyof", "Check"],
                "AND",
                ["custbody_xpm_approval_status", "anyof", "2"]
              ],
              "OR",
              ["type", "anyof", "CustRfnd", "CashRfnd"]
            ]
          ],
        columns:
          [
            "internalid",
            "trandate",
            "asofdate",
            "postingperiod",
            "taxperiod",
            "type",
            "tranid",
            "entity",
            "account",
            "memo",
            "amount",
            "currency",
            "statusref",
            "transactionnumber"
          ]
      })
      var results = []
      var i = 0
      var resultSet = transactionSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalid: e.getValue('internalid'),
          tranid: e.getValue('tranid'),
          transactionnumber: e.getValue('transactionnumber'),
          date: e.getText('trandate'),
          entity: e.getValue('entity'),
          entity_text: e.getText('entity'),
          entity_text: e.getText('entity'),
          type: e.getValue('type'),
          type_text: e.getText('type'),
          currency: e.getValue('currency'),
          currency_text: e.getText('currency'),
          amount: e.getValue('amount'),

        }
      })

      return results;

    } catch (error) {
      log.debug('searchTransactionAccount Error', error)
      return []

    }
  }

  function searchTransactionforPrint(id) {
    try {
      var transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["mainline", "is", "T"],
            "AND",
            ["internalid", "anyof", id]

          ],
        columns:
          [
            "internalid",
            "trandate",
            "asofdate",
            "postingperiod",
            "taxperiod",
            "type",
            "tranid",
            "entity",
            "account",
            "memo",
            "amount",
            "currency",
            "statusref",
            "transactionnumber",
            // "custbody_xv1_chq_name",
            // "custbody_xv1_chq_name_ctm",
            "custbody_inpth_ac_payee_only",
            // "custbody_xv1_ac_only_ctm",
            'recordType',
            'custbody_inpth_chqeue_name'
          ]
      })
      var results = []
      var val = []
      var i = 0
      var resultSet = transactionSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        val = val.concat(slice)
        i += 1000;
      } while (slice.length >= 1000);

      results = val.map(e => {
        let recordType = e.getValue('recordType')
        let ac = e.getValue('custbody_inpth_ac_payee_only')
        let name = ''

        let checkname = e.getValue('custbody_inpth_chqeue_name')
        if (checkname) name = checkname
        if (recordType == 'customerrefund') {
          ac = ''
          name = ''
        }



        let address_checkname = ''



        try {
          // Change this
          let tranrec = record.load({
            type: e.getValue('recordType'),
            id: e.getValue('internalid'),
            isDynamic: true
          })

          let select = tranrec.getValue('payeeaddresslist')

          if (select > 0) {

            let searchEntityAddressResult = searchEntityAddress(e.getValue('entity'))
            log.debug('searchEntityAddressResult', searchEntityAddressResult)

            if (searchEntityAddressResult.length) {
              log.debug('select', select)

              let address = searchEntityAddressResult.filter(f => f.checkname).find(f => f.addressinternalid == select)
              log.debug('address', address)

              if (address) address_checkname = address.checkname
            }

          }
          // entity_name = vendor.addrname
        } catch (error) {
          log.debug('searchEntityAddressResult error', error)
        }

        let date = e.getValue('trandate')
        let datesplit = date.split('/')
        datesplit[0] = datesplit[0].padStart(2, '0')
        datesplit[1] = datesplit[1].padStart(2, '0')

        date = datesplit.join('/')

        return {
          internalid: e.getValue('internalid'),
          tranid: e.getValue('tranid'),
          transactionnumber: e.getValue('transactionnumber'),
          date: date,
          entity: e.getValue('entity'),
          entity_text: e.getText('entity'),
          entity_text: e.getText('entity'),
          entity_name: name,
          type: e.getValue('type'),
          type_text: e.getText('type'),
          currency: e.getValue('currency'),
          currency_text: e.getText('currency'),
          amount: e.getValue('amount'),
          ac: ac,
          recordType: e.getValue('recordType'),
          address_checkname: address_checkname
        }
      })

      return results;

    } catch (error) {
      log.debug('searchTransactionforPrint Error', error)
      return []

    }
  }

  function searchTransactionforFindTranId(id) {
    try {
      var transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["mainline", "is", "T"],
            "AND",
            ["internalid", "anyof", id]

          ],
        columns:
          [
            "internalid",
            "tranid",
          ]
      })
      var results = []
      var i = 0
      var resultSet = transactionSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalid: e.getValue('internalid'),
          tranid: e.getValue('tranid'),
        }
      })

      return results;

    } catch (error) {
      log.debug('searchTransactionforFindTranId Error', error)
      return []

    }
  }

  function searchTransactionforFindTranWithTranId(id, account) {
    try {
      var transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["mainline", "is", "T"],
            "AND",
            ["type", "anyof", "VendPymt", "CustRfnd", "Check"],
            "AND",
            ["numbertext", "contains", id + '.'],
            "AND",
            ["account", "anyof", account]
          ],
        columns:
          [
            "internalid",
            "trandate",
            "asofdate",
            "postingperiod",
            "taxperiod",
            "type",
            "tranid",
            "entity",
            "account",
            "memo",
            "amount",
            "currency",
            "statusref",
            "transactionnumber",
            // "custbody_xv1_chq_name",
            // "custbody_xv1_chq_name_ctm",
            "custbody_inpth_ac_payee_only",
            // "custbody_xv1_ac_only_ctm",
            "custbody_inpth_chqeue_name",
            'recordType',
          ]
      })
      var results = []
      var i = 0
      var resultSet = transactionSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        let recordType = e.getValue('recordType')
        // let ac = e.getValue('custbody_xv1_ac_only')
        // let name = e.getValue('custbody_xv1_chq_name')


        // if (recordType == 'customerrefund') {
        //   ac = e.getValue('custbody_xv1_ac_only_ctm')
        //   name = e.getValue('custbody_xv1_chq_name_ctm')
        // }
        let name = e.getValue('custbody_inpth_chqeue_name')
        let ac = e.getValue('custbody_inpth_ac_payee_only')

        let date = e.getValue('trandate')
        let datesplit = date.split('/')
        datesplit[0] = datesplit[0].padStart(2, '0')
        datesplit[1] = datesplit[1].padStart(2, '0')

        date = datesplit.join('/')

        return {
          internalid: e.getValue('internalid'),
          tranid: e.getValue('tranid'),
          transactionnumber: e.getValue('transactionnumber'),
          date: date,
          entity: e.getValue('entity'),
          entity_text: e.getText('entity'),
          entity_text: e.getText('entity'),
          entity_name: name,
          type: e.getValue('type'),
          type_text: e.getText('type'),
          currency: e.getValue('currency'),
          currency_text: e.getText('currency'),
          amount: e.getValue('amount'),
          ac: ac,
          recordType: e.getValue('recordType'),
        }
      })

      return results;

    } catch (error) {
      log.debug('searchTransactionforFindTranWithTranId Error', error)
      return []

    }
  }

  function searchTransactionforPrintQuery(id) {
    try {


    } catch (error) {
      log.debug('searchTransactionforPrintQuery Error', error)
      return []

    }
  }

  function searchVendor(id) {
    try {
      var vendorSearchObj = search.create({
        type: "vendor",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            'internalid',
            search.createColumn({
              name: "entityid",
              sort: search.Sort.ASC
            }),
            "comments",
            "printoncheckas",
            "legalname",
            search.createColumn({
              name: "custrecord_inpth_branch_cheque_name",
              join: "Address"
            }),
            'isperson',
            'firstname',
            'lastname',
            'companyname',
          ]
      })
      var results = []
      var i = 0
      var resultSet = vendorSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        let isperson = e.getValue('isperson')
        let name = ''

        // log.debug('isperson', isperson)

        if (isperson) {
          name = e.getValue('firstname') + ' ' + e.getValue('lastname')
        } else {
          name = e.getValue('companyname')
        }

        let legalname = e.getValue('legalname')
        if (legalname !== '') name = legalname

        return {
          internalid: e.getValue('internalid'),
          comments: e.getValue('comments'),
          addrname: e.getValue({
            name: "custrecord_inpth_branch_cheque_name",
            join: "Address"
          }),
          printoncheckas: e.getValue('printoncheckas'),
          legalname: name,
          altname: '',
        }
      })

      return results;

    } catch (error) {
      log.debug('searchVendor Error', error)
      return []

    }
  }

  function searchCustomer(id) {
    try {
      var customerSearchObj = search.create({
        type: "customer",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "comments",
            search.createColumn({
              name: "custrecord_inpth_branch_cheque_name",
              join: "Address"
            }),
            // "custentity_xv1_legalname",
            // "altname",
            search.createColumn({
              name: "addressinternalid",
              join: "Address"
            }),
            search.createColumn({
              name: "custrecord_inpth_branch_cheque_name",
              join: "Address"
            }),
            'isperson',
            // "printoncheckas"
            'firstname',
            'lastname',
            'companyname',
            'legalname'
          ]
      });
      var results = []
      var i = 0
      var resultSet = customerSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        let isperson = e.getValue('isperson')
        let name = ''

        if (isperson == 'T') {
          name = e.getValue('firstname') + ' ' + e.getValue('lastname')
        } else {
          name = e.getValue('companyname')
        }

        let legalname = e.getValue('legalname')
        if (legalname !== '') name = legalname

        return {
          internalid: e.getValue('internalid'),
          addrname: e.getValue({
            name: "custrecord_inpth_branch_cheque_name",
            join: "Address"
          }),
          // printoncheckas: e.getValue('printoncheckas'),
          legalname: name,
          comments: e.getValue('comments'),
          altname: '',
          addressid: e.getValue({
            name: "addressinternalid",
            join: "Address"
          }),
          checkname: e.getValue({
            name: "custrecord_inpth_branch_cheque_name",
            join: "Address"
          }),
        }
      })

      return results;

    } catch (error) {
      log.debug('searchCustomer Error', error)
      return []

    }
  }

  function searchCustomerAddress(id) {
    try {
      var customerSearchObj = search.create({
        type: "customer",
        filters:
          [
            ["internalid", "anyof", "223"]
          ],
        columns:
          [
            "internalid",
            search.createColumn({
              name: "internalid",
              join: "Address"
            }),
            search.createColumn({
              name: "custrecord_inpth_branch_cheque_name",
              join: "Address"
            })
          ]
      })
      var results = []
      var i = 0
      var resultSet = customerSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalid: e.getValue('internalid'),
          addrname: e.getValue({
            name: "custrecord_inpth_branch_cheque_name",
            join: "Address"
          }),
          // printoncheckas: e.getValue('printoncheckas'),
          legalname: e.getValue('custentity_xv1_legalname'),
          comments: e.getValue('comments'),
          altname: e.getValue('altname'),
        }
      })

      return results;

    } catch (error) {
      log.debug('searchCustomerAddress Error', error)
      return []

    }
  }

  function searchCustomerQuery(id) {
    try {
      let strSql = `select id,printoncheckas from customer where id in (${id})`
      var rswh1 = query.runSuiteQL({ query: strSql }).asMappedResults();
      return rswh1
    } catch (error) {
      log.error('searchCustomerQuery Error', error)
      return []
    }

  }


  function searchEmployee(id) {
    try {
      var employeeSearchObj = search.create({
        type: "employee",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            search.createColumn({
              name: "entityid",
              sort: search.Sort.ASC
            })
          ]
      })
      var results = []
      var i = 0
      var resultSet = employeeSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        // slice.forEach(function (row) {
        //     var resultObj = {};
        //     row.columns.forEach(function (column) {
        //         resultObj[column.name] = row.getValue(column);
        //     });
        //     results.push(resultObj);
        //     i++;
        // });
        i += 1000;
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalid: e.getValue('internalid'),
          name: e.getValue("entityid"),
        }
      })

      return results;

    } catch (error) {
      log.debug('searchEmployee Error', error)
      return []

    }
  }

  function createSublistTab(from, params) {
    let sublist = from.addSublist({
      id: 'custpage_sublist',
      type: serverWidget.SublistType.LIST,
      label: 'Cheques'
    });

    sublist.addField({
      id: 'custpage_print',
      type: serverWidget.FieldType.CHECKBOX,
      label: 'Print',
    })

    sublist.addField({
      id: 'custpage_transaction',
      type: serverWidget.FieldType.TEXT,
      label: 'Transaction Number',
    })

    sublist.addField({
      id: 'custpage_internalid',
      type: serverWidget.FieldType.TEXT,
      label: 'Id',
    })

    sublist.addField({
      id: 'custpage_payee',
      type: serverWidget.FieldType.TEXT,
      label: 'Payee',
    })

    // sublist.addField({
    //   id: 'custpage_type',
    //   type: serverWidget.FieldType.TEXT,
    //   label: 'Type',
    // })

    sublist.addField({
      id: 'custpage_currency',
      type: serverWidget.FieldType.TEXT,
      label: 'Currenct',
    })

    sublist.addField({
      id: 'custpage_amount',
      type: serverWidget.FieldType.TEXT,
      label: 'Amount',
    })


    if (params.account) {
      let searchTransactionResult = searchTransactionAccount(params.account)



      if (searchTransactionResult.length) {
        searchTransactionResult.forEach((e, index) => {
          sublist.setSublistValue({
            id: 'custpage_transaction',
            line: index,
            value: e.transactionnumber
          })

          sublist.setSublistValue({
            id: 'custpage_internalid',
            line: index,
            value: e.internalid
          })

          sublist.setSublistValue({
            id: 'custpage_payee',
            line: index,
            value: e.entity_text
          })

          // sublist.setSublistValue({
          //   id: 'custpage_type',
          //   line: index,
          //   value: e.type_text
          // })

          sublist.setSublistValue({
            id: 'custpage_currency',
            line: index,
            value: e.currency_text
          })

          sublist.setSublistValue({
            id: 'custpage_amount',
            line: index,
            value: Math.abs(e.amount)
          })

        })
      }
    }
  }

  function bahtText(dexnum) {
    dexnum = parseFloat(dexnum);
    var dexnumtext = dexnum.toFixed(2) + '';
    var ssplit = dexnumtext.split('.');
    var intnumber = Number(ssplit[0]);
    var afdexnum = 0;
    var thainumbertext = '';

    if (ssplit.length > 1) {
      afdexnum = Number(ssplit[1]);
    }

    var a1 = "";
    var a2 = "";

    if (dexnum != 0) {
      if (afdexnum > 0) {
        thainumbertext = textNumberTH(intnumber) + 'บาท' + textNumberTH(afdexnum) + 'สตางค์';
        a1 = thainumbertext;

      } else {
        thainumbertext = textNumberTH(intnumber) + 'บาทถ้วน';
        a2 = thainumbertext;
      }
    }

    return thainumbertext;

  }

  function textNumberTH(numtotext) {
    var thainumtext = new Array('', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'); //หลักอื่นๆ
    var thainumtextdex = new Array('', '', 'ยี่', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'); //หลักสิบ
    var thainumvolume = new Array('', '', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'); //หน่วยประจำหลัก
    var NP; //Number Postion (R to L)
    var NV; //Thai Number Volume,
    var n; // number
    var DP = 0; //Dex Position Check
    var numistext = '';
    var stringnumtotext = String(numtotext).trim();
    var NL = stringnumtotext.length; // length of Number to Text
    for (var i = 0; i < NL; i++) {
      NP = NL - i;

      if (NP > 19) { NV = NP - 18; } else if (NP > 13) { NV = NP - 12; } else if (NP > 7) { NV = NP - 6; } else { NV = NP; } //ตัดแบ่งหลักล้าน

      n = Number(stringnumtotext.charAt(i));
      if (n != 0) {
        if (NV == 2) { //เมื่อตัวเลขหลักสิบ
          numistext += thainumtextdex[n] + thainumvolume[NV];
          DP = 1; //ถ้ามีหลักสิบ  การอ่านเลข 1 จะใช้ เอ็ด ถ้าไม่มีหลักสิบนี้ การอ่านเลข 1 จะใช้ หนึ่ง
        } else {
          if (DP == 1) { thainumtext[1] = 'เอ็ด'; } else { thainumtext[1] = 'หนึ่ง'; } //เพื่อระบุว่าหลักหน่วย ที่เป็น 1 ให้เขียนเป็น เอ็ด
          DP = 0;
          numistext += thainumtext[n] + thainumvolume[NV];
        }
      } else {
        if (NV == 7) { numistext += thainumtext[n] + thainumvolume[NV]; }
      }

    }
    return numistext;
  }




  return {
    onRequest: onRequest
  }
});
