/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search','N/record'], function (search,record) {

  function beforeLoad(context) {
    const rec = context.newRecord;
    if (context.type == context.UserEventType.VIEW) {

      let searchItemCollectionResult = searchItemCollection(rec.id)
      log.debug('searchItemCollectionResult', searchItemCollectionResult)


      let itemCollection = rec.getValue('custitem_test_item_collection')

      // compare searchItemCollectionResult within itemCollection
      // let isExist = searchItemCollectionResult.some(item => item.internalid == itemCollection)
      // log.debug('isExist', isExist)

      // let itemrec = record.load({
      //   type: record.Type.INVENTORY_ITEM,
      //   id: rec.id,
      //   isDynamic: true,
      // })

      // itemrec.setValue('custitem_test_item_collection', searchItemCollectionResult[0].internalid)
      // itemrec.save()
    }
  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {

  }

  function searchItemCollection(id) {
    try {
      var itemcollectionSearchObj = search.create({
        type: "itemcollection",
        filters:
          [
            ["item.internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "name",
            "description",
            "type",
            search.createColumn({
              name: "internalid",
              join: "item"
            })
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = itemcollectionSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalid: result.getValue('internalid'),
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchItemCollection error', error)
      return []
    }
  }

  return {
    beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    // afterSubmit: afterSubmit
  }
});
