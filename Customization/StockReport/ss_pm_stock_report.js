/**
 *@NApiVersion 2.1
 *@NScriptType ScheduledScript
 */
define(['N/ui/serverWidget', 'N/file', 'N/query', 'N/search', 'N/file', 'N/render', 'N/encode', 'N/runtime', 'N/redirect', 'N/record'],
  function (serverWidget, file, query, search, file, render, encode, runtime, redirect, record) {
    const monthThai = ['', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']

    function execute(context) {
      try {
        let params = runtime
          .getCurrentScript()
          .getParameter({ name: "custscript_pm_stock_report_params" });

        params = JSON.parse(params);
        log.debug('params', params)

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
          data = searchStockProductAllGroup(params);

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time,
            type: params.custpage_report_type
          }
        } else if (params.custpage_report_type == '2') {
          data = searchStockProductSubModelGroup(params);

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time,
            type: params.custpage_report_type
          }
        } else if (params.custpage_report_type == '3') {
          data = searchStockProductWithLocation(params);
          // Sort from String
          data = data.sort((a, b) => ('' + a.location).localeCompare(b.location))

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time,
            type: params.custpage_report_type
          }
        } else if (params.custpage_report_type == '4') {
          data = searchStockProductAndSerail(params);
          data = data.sort((a, b) => ('' + a.location).localeCompare(b.location))

          additional = {
            monthWord: monthWord,
            currentDate: currentDay + '/' + currentMonth + '/' + currentYear,
            time: time,
            type: params.custpage_report_type
          }
        }

        xmlTemplateFile = file.load('./xml_stock_excel.xml')


        let renderer = render.create();
        let xmlfilecontext = xmlTemplateFile.getContents()
        renderer.templateContent = xmlfilecontext

        renderer.addCustomDataSource({
          format: render.DataSource.OBJECT,
          alias: 'JSON_Data',
          data: {
            data: data,
            additional: additional
          }
        });

        var xmlfile = renderer.renderAsString();

        var base64EncodedString = encode.convert({
          string: xmlfile,
          inputEncoding: encode.Encoding.UTF_8,
          outputEncoding: encode.Encoding.BASE_64
        });

        let fileno = runtime.getCurrentScript().getParameter({ name: "custscript_pm_stock_report_file_no" });


        var xlsFile = file.create({
          name: `StockReport${fileno}`,
          fileType: file.Type.EXCEL,
          contents: base64EncodedString,
          folder: -20,
        })

        let filesave = xlsFile.save()

        file.delete({
          id: filesave
        });

        filesave = xlsFile.save()

        log.debug('Usage meter', runtime.getCurrentScript().getRemainingUsage())
        if (filesave) {
          let excelfile = file.load({
            id: filesave
          });

          let recid = runtime.getCurrentScript().getParameter({ name: "custscript_pm_stock_report_recid" });
          log.debug('recid', recid)
          let incRec = record.load({
            type: 'customrecord_pm_stock_report_status',
            id: recid
          })

          incRec.setValue('custrecord_pm_stock_report_file', excelfile.id)
          incRec.setValue('custrecord_pm_stock_report_status', 'Success')

          incRec.save()

        }


      } catch (error) {
        log.error({
          title: 'Error parsing parameters',
          details: error
        });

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

    return {
      execute: execute
    }
  });
