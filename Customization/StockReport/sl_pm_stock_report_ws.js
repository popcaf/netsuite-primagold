/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/render', 'N/record', 'N/search', 'N/file', 'N/format', 'N/config', 'N/url', 'N/task'], function (serverWidget, render, record, search, file, format, config, url, task) {
  const monthThai = ['', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']

  function onRequest(context) {

    if (context.request.method === 'POST') {
      let params = context.request.parameters;

      let id = params.custpage_id


      exportPage(context, id)

    } else {
      try {
        let params = context.request.parameters;
        log.debug('params', params)
        // let data = JSON.parse(params.data)

        // Render Print Check
        let xmlTemplateFile = file.load('./xml_stock_report_all.xml');
        let data = [];
        let additional = {};
        let splitDate = params.custpage_date.split('/')

        let monthWord = monthThai[parseInt(splitDate[1])]
        let currentDate = new Date();
        currentDate.setHours(currentDate.getHours() + 14); // Bangkok time offset
        let currentDay = currentDate.getDate()
        let currentMonth = currentDate.getMonth() + 1
        let currentYear = currentDate.getFullYear() + 543

        let hh = currentDate.getHours()
        let mm = currentDate.getMinutes()
        let ss = currentDate.getSeconds()
        let time = hh.toString().padStart(2, '0') + ':' + mm.toString().padStart(2, '0') + ':' + ss.toString().padStart(2, '0')

        if (params.custpage_report_type == '1') {
          xmlTemplateFile = file.load('./xml_stock_report_all.xml');
          data = searchStockProductAllGroup(params);

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time
          }
        } else if (params.custpage_report_type == '2') {
          xmlTemplateFile = file.load('./xml_stock_report_sub_model.xml');
          data = searchStockProductSubModelGroup(params);

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time
          }
        } else if (params.custpage_report_type == '3') {
          xmlTemplateFile = file.load('./xml_stock_report_dep_loc.xml');

          data = searchStockProductWithLocation(params);
          log.debug('data', data)
          if (params.print_type == 'pdf') {

            let location = [...new Set(data.map(item => item.location))]
            log.debug('location', location)
            let newData = location.map(loc => {
              let locData = data.filter(item => item.location == loc)

              return {
                location: loc,
                data: locData
              }
            })

            data = newData
          }
          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time
          }
        } else if (params.custpage_report_type == '4') {
          xmlTemplateFile = file.load('./xml_stock_report_serial.xml');
          data = searchStockProductAndSerail(params);
          log.debug('data', data)


          if (params.print_type == 'pdf') {
            let location = [...new Set(data.map(item => item.location))]
            log.debug('location', location)

            let newData = location.map(loc => {
              let locData = data.filter(item => item.location == loc)
              let productGroup = [...new Set(locData.map(item => item.productcode))]
              productGroup = productGroup.map(item => {
                let dataFilter = locData.filter(subItem => subItem.productcode == item)
                log.debug('dataFilter1', dataFilter)

                let subModelGroup = [...new Set(dataFilter.map(item => item.submodel))]
                log.debug('subModelGroup', subModelGroup)
                subModelGroup = subModelGroup.map(sub => {
                  let dataFilter22 = dataFilter.filter(subItem => subItem.submodel == sub)
                  log.debug('dataFilter22', dataFilter22)
                  return {
                    submodel: sub,
                    data: dataFilter22
                  }
                })

                return {
                  productcode: item,
                  data: subModelGroup
                }
              })


              // let subGroup = [...new Set(locData.map(item => {
              //   let dataFilter = locData.filter(subItem => subItem.productcode == item.productcode && subItem.submodel == item.submodel)

              //   return JSON.stringify({
              //     productcode: item.productcode,
              //     submodel: item.submodel,
              //     data: dataFilter
              //   })
              // }))].map(item => JSON.parse(item))
              // log.debug('subGroup', subGroup)

              // inLocData
              // locData = locData.map(item => {


              //   return {}
              // })


              return {
                location: loc,
                data: productGroup
              }
            })

            data = newData
            log.debug('data', data)


          }

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time
          }
        }

        if (params.print_type == 'excel') {
          log.debug('post params', params)

          let incRec = record.create({
            type: 'customrecord_pm_stock_report_status',
            isDynamic: true
          })

          incRec.setValue({
            fieldId: 'custrecord_pm_stock_report_status',
            value: 'Generating file'
          })
          let saveId = incRec.save()

          for (let i = 0; i < 5; i++) {
            try {

              var mapReduceTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ss_pm_stock_report',
                deploymentId: `customdeploy_ss_pm_stock_report_${i + 1}`,
                params: {
                  'custscript_pm_stock_report_params': JSON.stringify(params),
                  'custscript_pm_stock_report_recid': saveId,
                  'custscript_pm_stock_report_file_no': i + 1
                }
              });

              let taskId = mapReduceTask.submit()
            } catch (error) {
              log.error('mapReduceTask error', error)
            }
          }


          exportPage(context, saveId)
        } else {
          var configRecObj = config.load({
            type: config.Type.COMPANY_INFORMATION
          });

          let logoUrl = configRecObj.getValue('pagelogo')
          let logoFile = file.load({
            id: logoUrl
          });
          let logoUrlPath = logoFile.url.replace(/&/g, '&amp;')
          log.debug('logoUrlPath', logoUrlPath)

          let renderer = render.create();
          renderer.templateContent = xmlTemplateFile.getContents()

          renderer.addCustomDataSource({
            format: render.DataSource.OBJECT,
            alias: 'JSON_Data',
            data: {
              data: data,
              additional: additional,
              logoUrl: logoUrlPath
            }
          });

          var pdfResult = renderer.renderAsPdf();
          //pdfResult.name = 'pdftemplate.pdf';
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

  function searchStockProductAllGroup(params) {
    try {
      var customrecord_pm_product_stockSearchObj = search.create({
        type: "customrecord_pm_product_stock",
        filters:
          [
            ["custrecord_pm_product_stock_date", "on", params.custpage_date],
          ],
        columns:
          [
            search.createColumn({
              name: "custrecord_pm_product_stock_code",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_qty",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_weight",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_cost",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_price",
              summary: "SUM"
            })

          ]
      });
      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_product_stockSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            productcode: result.getValue({ name: "custrecord_pm_product_stock_code", summary: "GROUP" }),
            quantity: result.getValue({ name: "custrecord_pm_product_stock_qty", summary: "SUM" }),
            weight: result.getValue({ name: "custrecord_pm_product_stock_weight", summary: "SUM" }),
            cost: result.getValue({ name: "custrecord_pm_product_stock_cost", summary: "SUM" }),
            price: result.getValue({ name: "custrecord_pm_product_stock_price", summary: "SUM" })
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchMounting error', error)
      return []
    }
  }

  function searchStockProductSubModelGroup(params) {
    try {
      var customrecord_pm_product_stockSearchObj = search.create({
        type: "customrecord_pm_product_stock",
        filters:
          [
            ["custrecord_pm_product_stock_date", "on", params.custpage_date],
          ],
        columns:
          [
            search.createColumn({
              name: "custrecord_pm_product_stock_code",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_sub_model",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_qty",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_weight",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_cost",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_price",
              summary: "SUM"
            })
          ]
      });
      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_product_stockSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            productcode: result.getValue({ name: "custrecord_pm_product_stock_code", summary: "GROUP" }),
            submodel: result.getText({ name: "custrecord_pm_product_stock_sub_model", summary: "GROUP" }),
            quantity: result.getValue({ name: "custrecord_pm_product_stock_qty", summary: "SUM" }),
            weight: result.getValue({ name: "custrecord_pm_product_stock_weight", summary: "SUM" }),
            cost: result.getValue({ name: "custrecord_pm_product_stock_cost", summary: "SUM" }),
            price: result.getValue({ name: "custrecord_pm_product_stock_price", summary: "SUM" })
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchStockProductSubModelGroup error', error)
      return []
    }
  }

  function searchStockProductWithLocation(params) {
    try {
      let filters = [
        ["custrecord_pm_product_stock_date", "on", params.custpage_date],
      ]

      let location = JSON.parse(params.custpage_location)

      if (location.length > 0) {
        filters.push("AND", ["custrecord_pm_product_stock_dep", "anyof", location])
      }

      var customrecord_pm_product_stockSearchObj = search.create({
        type: "customrecord_pm_product_stock",
        filters: filters,
        columns:
          [
            search.createColumn({
              name: "custrecord_pm_product_stock_code",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_sub_model",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_dep",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_qty",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_weight",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_price",
              summary: "SUM"
            })
          ]
      });
      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_product_stockSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            productcode: result.getValue({ name: "custrecord_pm_product_stock_code", summary: "GROUP" }),
            submodel: result.getText({ name: "custrecord_pm_product_stock_sub_model", summary: "GROUP" }),
            location: result.getText({ name: "custrecord_pm_product_stock_dep", summary: "GROUP" }),
            quantity: result.getValue({ name: "custrecord_pm_product_stock_qty", summary: "SUM" }),
            weight: result.getValue({ name: "custrecord_pm_product_stock_weight", summary: "SUM" }),
            price: result.getValue({ name: "custrecord_pm_product_stock_price", summary: "SUM" })
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchStockProductWithLocation error', error)
      return []
    }
  }

  function searchStockProductAndSerail(params) {
    try {
      let filters = [
        ["custrecord_pm_product_stock_date", "on", params.custpage_date],
      ]

      let location = JSON.parse(params.custpage_location)

      if (location.length > 0) {
        filters.push("AND", ["custrecord_pm_product_stock_dep", "anyof", location])
      }

      var customrecord_pm_product_stockSearchObj = search.create({
        type: "customrecord_pm_product_stock",
        filters: filters,
        columns:
          [
            "custrecord_pm_product_stock_code",
            "custrecord_pm_product_stock_sub_model",
            "custrecord_pm_product_stock_dep",
            "custrecord_pm_product_stock_qty",
            "custrecord_pm_product_stock_weight",
            "custrecord_pm_product_stock_price",
            "custrecord_pm_product_stock_date",
            search.createColumn({
              name: "custrecord_pm_product_stock_dt_item",
              join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_dt_serial",
              join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_dt_size",
              join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_dt_color",
              join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_dt_weight",
              join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_product_stock_dt_price",
              join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT"
            })
          ]
      });
      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_product_stockSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            productcode: result.getValue({ name: "custrecord_pm_product_stock_code" }),
            submodel: result.getText({ name: "custrecord_pm_product_stock_sub_model" }),
            location: result.getText({ name: "custrecord_pm_product_stock_dep" }),
            quantity: result.getValue({ name: "custrecord_pm_product_stock_qty" }),
            weight: result.getValue({ name: "custrecord_pm_product_stock_weight" }),
            price: result.getValue({ name: "custrecord_pm_product_stock_price" }),
            item: result.getText({ name: "custrecord_pm_product_stock_dt_item", join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT" }),
            serial: result.getValue({ name: "custrecord_pm_product_stock_dt_serial", join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT" }),
            size: result.getValue({ name: "custrecord_pm_product_stock_dt_size", join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT" }),
            color: result.getValue({ name: "custrecord_pm_product_stock_dt_color", join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT" }),
            weight: result.getValue({ name: "custrecord_pm_product_stock_dt_weight", join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT" }),
            price: result.getValue({ name: "custrecord_pm_product_stock_dt_price", join: "CUSTRECORD_PM_PRODUCT_STOCK_DT_PARENT" })
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchStockProductAndSerail error', error)
      return []
    }
  }

  function exportPage(context, recId) {
    const form = serverWidget.createForm({
      title: 'Export Stock Report'
    });


    form.addSubmitButton({ label: 'Refresh' })
    form.clientScriptModulePath = './cs_pm_stock_report.js';

    let idField = form.addField({
      id: 'custpage_id',
      type: serverWidget.FieldType.TEXT,
      label: 'ID'
    }).updateDisplayType({
      displayType: serverWidget.FieldDisplayType.DISABLED
    })

    idField.defaultValue = recId
    log.debug('recId', recId)
    let incRec = record.load({
      type: 'customrecord_pm_stock_report_status',
      id: recId
    })

    let incStatus = incRec.getValue({
      fieldId: 'custrecord_pm_stock_report_status'
    })

    let incFile = incRec.getValue({
      fieldId: 'custrecord_pm_stock_report_file'
    })


    let fileField = form.addField({
      id: 'custpage_document',
      type: serverWidget.FieldType.INLINEHTML,
      label: 'Document'
    })

    if (incFile) {
      // file.defaultValue = incFile

      let filed = file.load({
        id: incFile
      })

      let url = filed.url

      // log.debug('file url', url)
      // fileField.defaultValue = '<a href="' + url + '" style="color:blue;">Download</a>'
      form.addButton({
        id: 'custpage_download',
        label: 'Download',
        functionName: 'downloadFile(' + JSON.stringify(filed) + ')'
      })
    } else {
      file.defaultValue = '<p>File is generating</p>'
    }

    let status = form.addField({
      id: 'custpage_status',
      type: serverWidget.FieldType.TEXT,
      label: 'Status',
    }).updateDisplayType({
      displayType: serverWidget.FieldDisplayType.DISABLED
    })

    if (incStatus) {
      status.defaultValue = incStatus
    }

    context.response.writePage(form);

  }



  return {
    onRequest: onRequest
  }
});
