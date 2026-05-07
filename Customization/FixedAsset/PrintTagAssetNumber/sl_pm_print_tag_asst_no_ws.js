/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/search', 'N/render', 'N/file', 'N/runtime', 'N/record', 'N/format', 'N/url'],
  function (serverWidget, search, render, file, runtime, record, format, url) {

    function onRequest(context) {
      var request = context.request;
      var response = context.response;
      let params = request.parameters;
      if (request.method === 'GET') {
        try {
          // Render PDF
          log.debug('params', params)
          let xmlTemplateFile = file.load('./tagAssetNumber.xml')
          let renderer = render.create();
          renderer.templateContent = xmlTemplateFile.getContents();

          let searchFamAssetResult = searchFamAsset();

          let arr = []
          let dataNumber = 0
          let deData = []

          searchFamAssetResult.forEach((e, i) => {
            deData.push({
              name: e.name,
              assettype: e.assettype,
              assetdescr: e.assetdescr
            })
            if (deData.length == 2) {
              arr.push({
                no: dataNumber,
                data: deData
              })
              dataNumber++
              deData = []
            }
            if (i == searchFamAssetResult.length - 1) {
              arr.push({
                no: dataNumber,
                data: deData
              })
            }
          })

          // Push Left Data if the last data is not 2
          if (arr.length) {
            if (arr[arr.length - 1].data.length < 2) {
              let length = arr[arr.length - 1].data.length
              for (let i = length; i < 2; i++) {
                arr[arr.length - 1].data.push({
                  label: '',
                  value: '',
                  prefix: '',
                  show: false
                })
              }
            }
          }

          log.debug('arr', arr)

          let scheme = 'https://';
          let host = url.resolveDomain({
            hostType: url.HostType.APPLICATION
          });
          let myBaseURL = scheme + host;


          renderer.addCustomDataSource({
            format: render.DataSource.OBJECT,
            alias: "JSON_Data",
            data: {}
          });

          let xmlfile = renderer.renderAsPdf();

          response.writeFile({
            file: xmlfile,
            isInline: true
          });

        } catch (error) {
          log.error('onRequest Error', error);
        }
      }
      // else {
      //   var assetNumber = request.parameters.asset_number;
      //   var assetId = request.parameters.asset_id;
      //   var assetRecord = record.load({
      //     type: record.Type.FIXED_ASSET,
      //     id: assetId
      //   });
      //   assetRecord.setValue({
      //     fieldId: 'custrecord_fa_tag_asset_no',
      //     value: assetNumber
      //   });
      //   assetRecord.save();
      //   response.write('Asset Number has been updated.');
      // }
    }

    function searchFamAsset() {
      try {
        var recordModelSearch = search.create({
          type: "customrecord_ncfar_asset",
          filters: [],
          columns:
            [
              "internalid",
              "name",
              "custrecord_assettype",
              "custrecord_assetdescr"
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
              assettype: result.getValue('custrecord_assettype'),
              assetdescr: result.getValue('custrecord_assetdescr')
            })
          });
        });

        return results;
      } catch (error) {
        log.debug('searchOutputTransactionJVL error', error)
        return []
      }
    }

    return {
      onRequest: onRequest
    }
  });
