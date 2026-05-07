/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/runtime', 'N/record'], function (search, runtime, record) {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    const oldRec = context.oldRecord;
    try {

      if (context.type == context.UserEventType.DELETE) {
        // deleteAllCollection(rec, oldRec, context)
        createLogUpdate(rec, oldRec, context, 'Delete')
      } else {
        // comPareAndDeleteItemCollection(rec, oldRec, context)
        // addItemCollectionToItem(rec)
        createLogUpdate(rec, oldRec, context, 'Update')
      }

      log.debug('usage', runtime.getCurrentScript().getRemainingUsage())
    } catch (error) {
      log.error('error', error)
    }
  }

  function comPareAndDeleteItemCollection(rec, oldRec, context) {
    try {
      let collectionName = rec.getValue('name')
      let oldCollectionName

      if (context.type !== context.UserEventType.CREATE) {
        oldCollectionName = oldRec.getValue('name')
      }

      let itemCollection = searchItemCollection(rec.id)
      // log.debug('itemCollection 1', itemCollection)
      // log.debug('collectionName', collectionName)
      // log.debug('oldCollectionName', oldCollectionName)


      let searchItemhasItemCollectionResult = searchItemhasItemCollection(oldCollectionName)

      if (searchItemhasItemCollectionResult.length) {
        if (collectionName !== oldCollectionName) {
          // Delete oldCollectionName from itemCollection
          searchItemhasItemCollectionResult.forEach(item => {
            let recordName = ''
            if (item.type == 'InvtPart') {
              recordName = record.Type.INVENTORY_ITEM
            } else if (item.type == 'NonInvtPart') {
              recordName = record.Type.NON_INVENTORY_ITEM
            } else if (item.type == 'Assembly') {
              recordName = record.Type.ASSEMBLY_ITEM
            } else if (item.type == 'Kit') {
              recordName = record.Type.KIT_ITEM
            } else if (item.type == 'Service') {
              recordName = record.Type.SERVICE_ITEM
            } else if (item.type == 'Discount') {
              recordName = record.Type.DISCOUNT_ITEM
            } else if (item.type == 'Group') {
              recordName = record.Type.ITEM_GROUP
            } else if (item.type == 'Description') {
              recordName = record.Type.DESCRIPTION_ITEM
            }

            let itemcolArray = item.item_collection ? item.item_collection.split(',') : []
            let index = itemcolArray.indexOf(oldCollectionName)
            if (index > -1) {
              itemcolArray.splice(index, 1)
              try {
                record.submitFields({
                  type: recordName,
                  id: item.internalId,
                  values: {
                    'custitem_pm_item_collection': itemcolArray.join(',')
                  }
                })
              } catch (error) {
                record.submitFields({
                  type: 'serializedinventoryitem',
                  id: item.internalId,
                  values: {
                    'custitem_pm_item_collection': itemcolArray.join(',')
                  }
                })
              }
            }
          })
        } else {
          // Compare item within itemCollection
          // if item not exist in itemCollection then delete itemCollection
          searchItemhasItemCollectionResult = searchItemhasItemCollectionResult.map(item => {
            let has = false
            let filterCollection = itemCollection.filter(i => i.item == item.internalId)

            if (filterCollection.length) {
              has = true
            }

            return {
              ...item,
              has
            }
          })
          log.debug('searchItemhasItemCollectionResult', searchItemhasItemCollectionResult)
          searchItemhasItemCollectionResult = searchItemhasItemCollectionResult.filter(item => !item.has)

          searchItemhasItemCollectionResult.forEach(item => {
            let recordName = ''
            if (item.type == 'InvtPart') {
              recordName = record.Type.INVENTORY_ITEM
            } else if (item.type == 'NonInvtPart') {
              recordName = record.Type.NON_INVENTORY_ITEM
            } else if (item.type == 'Assembly') {
              recordName = record.Type.ASSEMBLY_ITEM
            } else if (item.type == 'Kit') {
              recordName = record.Type.KIT_ITEM
            } else if (item.type == 'Service') {
              recordName = record.Type.SERVICE_ITEM
            } else if (item.type == 'Discount') {
              recordName = record.Type.DISCOUNT_ITEM
            } else if (item.type == 'Group') {
              recordName = record.Type.ITEM_GROUP
            } else if (item.type == 'Description') {
              recordName = record.Type.DESCRIPTION_ITEM
            }

            let itemcolArray = item.item_collection ? item.item_collection.split(',') : []
            let index = itemcolArray.indexOf(oldCollectionName)
            if (index > -1) {
              itemcolArray.splice(index, 1)
              try {
                record.submitFields({
                  type: recordName,
                  id: item.internalId,
                  values: {
                    'custitem_pm_item_collection': itemcolArray.join(',')
                  }
                })
              } catch (error) {
                record.submitFields({
                  type: 'serializedinventoryitem',
                  id: item.internalId,
                  values: {
                    'custitem_pm_item_collection': itemcolArray.join(',')
                  }
                })
              }
            }
          })

        }
      }
    } catch (error) {
      throw `comPareAndDeleteItemCollection ${error}`
    }
  }

  function addItemCollectionToItem(rec) {
    try {
      let collectionName = rec.getValue('name')
      let itemCollection = searchItemCollection(rec.id)
      log.debug('itemCollection 2', itemCollection)

      itemCollection.forEach(item => {
        let recordName = ''
        if (item.type == 'InvtPart') {
          recordName = record.Type.INVENTORY_ITEM
        } else if (item.type == 'NonInvtPart') {
          recordName = record.Type.NON_INVENTORY_ITEM
        } else if (item.type == 'Assembly') {
          recordName = record.Type.ASSEMBLY_ITEM
        } else if (item.type == 'Kit') {
          recordName = record.Type.KIT_ITEM
        } else if (item.type == 'Service') {
          recordName = record.Type.SERVICE_ITEM
        } else if (item.type == 'Discount') {
          recordName = record.Type.DISCOUNT_ITEM
        } else if (item.type == 'Group') {
          recordName = record.Type.ITEM_GROUP
        } else if (item.type == 'Description') {
          recordName = record.Type.DESCRIPTION_ITEM
        }

        let itemcolArray = item.item_collection ? item.item_collection.split(',') : []
        let index = itemcolArray.indexOf(collectionName)
        if (index == -1) {
          // log.debug('in condition')
          itemcolArray.push(collectionName)
          try {
            record.submitFields({
              type: recordName,
              id: item.item,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          } catch (error) {
            record.submitFields({
              type: 'serializedinventoryitem',
              id: item.item,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          }
        }

      })
    } catch (error) {
      throw `addItemCollectionToItem ${error}`
    }
  }

  function deleteAllCollection(rec, oldRec, context) {
    let collectionName = oldRec.getValue('name')
    let searchItemhasItemCollectionResult = searchItemhasItemCollection(collectionName)
    searchItemhasItemCollectionResult.forEach(item => {
      let recordName = ''
      if (item.type == 'InvtPart') {
        recordName = record.Type.INVENTORY_ITEM
      } else if (item.type == 'NonInvtPart') {
        recordName = record.Type.NON_INVENTORY_ITEM
      } else if (item.type == 'Assembly') {
        recordName = record.Type.ASSEMBLY_ITEM
      } else if (item.type == 'Kit') {
        recordName = record.Type.KIT_ITEM
      } else if (item.type == 'Service') {
        recordName = record.Type.SERVICE_ITEM
      } else if (item.type == 'Discount') {
        recordName = record.Type.DISCOUNT_ITEM
      } else if (item.type == 'Group') {
        recordName = record.Type.ITEM_GROUP
      } else if (item.type == 'Description') {
        recordName = record.Type.DESCRIPTION_ITEM
      }

      let itemcolArray = item.item_collection ? item.item_collection.split(',') : []
      let index = itemcolArray.indexOf(collectionName)
      if (index > -1) {
        itemcolArray.splice(index, 1)
        try {
          record.submitFields({
            type: recordName,
            id: item.internalId,
            values: {
              'custitem_pm_item_collection': itemcolArray.join(',')
            }
          })
        } catch (error) {
          record.submitFields({
            type: 'serializedinventoryitem',
            id: item.internalId,
            values: {
              'custitem_pm_item_collection': itemcolArray.join(',')
            }
          })
        }
      }
    })
  }

  function createLogUpdate(rec, oldRec, context, type) {
    try {
      let logrec = record.create({
        type: 'customrecord_pm_update_item_collection',
        isDynamic: true
      })

      logrec.setValue('custrecord_pm_update_item_collection', rec.id)
      logrec.setValue('custrecord_pm_update_collection_name', rec.getValue('name'))
      logrec.setValue('custrecord_pm_update_old_collection_name', oldRec.getValue('name'))
      logrec.setValue('custrecord_pm_update_type', type)

      let logId = logrec.save()

    } catch (error) {
      log.error('createLogUpdate error', error)
    }
  }

  function searchItemCollection(id) {
    try {
      var itemcollectionSearchObj = search.create({
        type: "itemcollection",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "name",
            search.createColumn({
              name: "internalid",
              join: "item"
            }),
            search.createColumn({
              name: "type",
              join: "item"
            }),
            search.createColumn({
              name: "custitem_pm_item_collection",
              join: "item"
            })
          ]
      });

      var results = []
      const pagedData = itemcollectionSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            name: result.getValue('name'),
            item: result.getValue({
              name: 'internalid',
              join: 'item'
            }),
            type: result.getValue({
              name: 'type',
              join: 'item'
            }),
            type_text: result.getText({
              name: 'type',
              join: 'item'
            }),
            item_collection: result.getValue({
              name: 'custitem_pm_item_collection',
              join: 'item'
            })
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerUnitStatus error', error)
      return []
    }
  }

  function searchItemhasItemCollection(name) {
    try {
      var itemcollectionSearchObj = search.create({
        type: "item",
        filters:
          [
            ["custitem_pm_item_collection", "contains", name]
          ],
        columns:
          [
            "internalid",
            "name",
            "custitem_pm_item_collection",
            "type"
          ]
      });

      var results = []
      const pagedData = itemcollectionSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            name: result.getValue('name'),
            item_collection: result.getValue('custitem_pm_item_collection'),
            type: result.getValue('type')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerUnitStatus error', error)
      return []
    }
  }


  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
