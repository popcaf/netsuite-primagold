/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/runtime', 'N/record'], function (search, runtime, record) {

  function getInputData() {
    try {
      let searchUpdateItemCollectionResults = searchUpdateItemCollection()
      log.debug('searchUpdateItemCollectionResults', searchUpdateItemCollectionResults)

      let allItem = searchItemCollection(searchUpdateItemCollectionResults.map(r => r.collectionId))

      let leftitem = searchItemhasItemCollection(searchUpdateItemCollectionResults.map(r => r.oldCollectionName))

      // filter leftitem which is not in allItem
      leftitem = leftitem.filter(li => {
        let found = false
        allItem.forEach(ai => {
          if (li.item == ai.item) {
            found = true
          }
        })
        return !found
      })

      let data = []

      allItem.forEach(item => {
        let updateRecord = searchUpdateItemCollectionResults.filter(e => e.collectionId == item.internalId)

        if (updateRecord.length > 0) {
          updateRecord.forEach(ur => {
            data.push({
              collectionId: item.internalId,
              collectionName: ur.collectionName,
              oldCollectionName: ur.oldCollectionName,
              itemId: item.item,
              itemType: item.type,
              itemTypeText: item.type_text,
              itemCollection: item.item_collection,
              updateType: ur.updateType,
              updateRecordId: ur.internalId
            })
          })
        }

        let leftitemFilter = leftitem.filter(li => li.item_collection && li.item_collection.split(',').includes(item.name))

        if (leftitemFilter.length > 0) {
          leftitemFilter.forEach(lf => {
            data.push({
              collectionId: item.internalId,
              collectionName: item.name,
              oldCollectionName: item.name,
              itemId: lf.item,
              itemType: lf.type,
              itemTypeText: lf.type_text,
              itemCollection: lf.item_collection,
              updateType: 'Update',
            })
          })
        }
      })
      data.sort((a, b) => a.updateRecordId - b.updateRecordId)
      log.debug('data', data)

      return data
    } catch (error) {
      log.error('getInputData error', error)
      return []
    }
  }

  function map(context) {
    try {
      let data = JSON.parse(context.value)
      log.debug('map data', data)

      if (data.updateType == 'Update') {
        // Handle update logic
        comPareAndDeleteItemCollection(data.itemId, data.collectionName, data.oldCollectionName, context, data.itemType, data.itemCollection, data.collectionId)
        addItemCollectionToItem(data.itemId, data.collectionName, data.oldCollectionName, context, data.itemType, data.itemCollection, data.collectionId)
      } else if (data.updateType == 'Delete') {
        // Handle delete logic
        deleteAllCollection(data.itemId, data.collectionName, data.oldCollectionName, context, data.itemType, data.itemCollection, data.collectionId)
      }

      context.write({ key: data.updateRecordId, value: '' })

    } catch (error) {
      log.error('map error', error)
    }
  }

  function reduce(context) {
    try {
      let key = context.key
      if (!key) return
      record.submitFields({
        type: 'customrecord_pm_update_item_collection',
        id: key,
        values: {
          'custrecord_pm_update_item_updated': true
        }
      })
    } catch (error) {
      log.error('reduce error', error)
    }
  }

  function summarize(summary) {
    log.debug('success', 'Process completed successfully')
  }

  function searchUpdateItemCollection() {
    try {
      var customrecord_pm_update_item_collectionSearchObj = search.create({
        type: "customrecord_pm_update_item_collection",
        filters:
          [
            ["custrecord_pm_update_item_updated", "is", "F"]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_update_item_collection",
            "custrecord_pm_update_collection_name",
            "custrecord_pm_update_old_collection_name",
            "custrecord_pm_update_item_updated",
            "custrecord_pm_update_type"
          ]
      })

      var results = []
      const pagedData = customrecord_pm_update_item_collectionSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            collectionId: result.getValue('custrecord_pm_update_item_collection'),
            collectionName: result.getValue('custrecord_pm_update_collection_name'),
            oldCollectionName: result.getValue('custrecord_pm_update_old_collection_name'),
            itemUpdated: result.getValue('custrecord_pm_update_item_updated'),
            updateType: result.getValue('custrecord_pm_update_type')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerUnitStatus error', error)
      return []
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

  function comPareAndDeleteItemCollection(itemid, collectionName, oldCollectionName, context, type, allCollection, collectionId) {
    try {
      let collectionNamex = collectionName
      let oldCollectionNamex = oldCollectionName
      // if (context.type !== context.UserEventType.CREATE) {
      //   oldCollectionName = oldRec.getValue('name')
      // }

      // let itemCollection = searchItemCollection(collectionId)
      // log.debug('itemCollection 1', itemCollection)
      // log.debug('collectionName', collectionName)
      // log.debug('oldCollectionName', oldCollectionName)


      let searchItemhasItemCollectionResult = searchItemhasItemCollection([oldCollectionNamex])



      if (collectionNamex !== oldCollectionNamex) {
        // Delete oldCollectionName from itemCollection
        let recordName = ''
        if (type == 'InvtPart') {
          recordName = record.Type.INVENTORY_ITEM
        } else if (type == 'NonInvtPart') {
          recordName = record.Type.NON_INVENTORY_ITEM
        } else if (type == 'Assembly') {
          recordName = record.Type.ASSEMBLY_ITEM
        } else if (type == 'Kit') {
          recordName = record.Type.KIT_ITEM
        } else if (type == 'Service') {
          recordName = record.Type.SERVICE_ITEM
        } else if (type == 'Discount') {
          recordName = record.Type.DISCOUNT_ITEM
        } else if (type == 'Group') {
          recordName = record.Type.ITEM_GROUP
        } else if (type == 'Description') {
          recordName = record.Type.DESCRIPTION_ITEM
        }

        let itemcolArray = allCollection ? allCollection.split(',') : []
        let index = itemcolArray.indexOf(oldCollectionNamex)
        log.debug('index to delete', index)
        if (index > -1) {
          itemcolArray.splice(index, 1)
          log.debug('itemcolArray after splice', itemcolArray)
          try {
            record.submitFields({
              type: recordName,
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          } catch (error) {
            record.submitFields({
              type: 'serializedinventoryitem',
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          }
        }
      } else {
        // Compare item within itemCollection
        // if item not exist in itemCollection then delete itemCollection
        // searchItemhasItemCollectionResult = searchItemhasItemCollectionResult.map(item => {
        //   let has = false
        //   let filterCollection = itemCollection.filter(i => i.item == item.internalId)

        //   if (filterCollection.length) {
        //     has = true
        //   }

        //   return {
        //     ...item,
        //     has
        //   }
        // })
        // log.debug('searchItemhasItemCollectionResult', searchItemhasItemCollectionResult)
        // searchItemhasItemCollectionResult = searchItemhasItemCollectionResult.filter(item => !item.has)

        // searchItemhasItemCollectionResult.forEach(item => {
        let recordName = ''
        if (type == 'InvtPart') {
          recordName = record.Type.INVENTORY_ITEM
        } else if (type == 'NonInvtPart') {
          recordName = record.Type.NON_INVENTORY_ITEM
        } else if (type == 'Assembly') {
          recordName = record.Type.ASSEMBLY_ITEM
        } else if (type == 'Kit') {
          recordName = record.Type.KIT_ITEM
        } else if (type == 'Service') {
          recordName = record.Type.SERVICE_ITEM
        } else if (type == 'Discount') {
          recordName = record.Type.DISCOUNT_ITEM
        } else if (type == 'Group') {
          recordName = record.Type.ITEM_GROUP
        } else if (type == 'Description') {
          recordName = record.Type.DESCRIPTION_ITEM
        }

        let itemcolArray = allCollection ? allCollection.split(',') : []
        let index = itemcolArray.indexOf(oldCollectionNamex)
        if (index > -1) {
          itemcolArray.splice(index, 1)
          log.debug('itemcolArray after splice', itemcolArray)
          try {
            record.submitFields({
              type: recordName,
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          } catch (error) {
            record.submitFields({
              type: 'serializedinventoryitem',
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          }
        }

      }
    } catch (error) {
      throw `comPareAndDeleteItemCollection ${error}`
    }
  }

  function addItemCollectionToItem(itemid, collectionName, oldCollectionName, context, type, allCollection, collectionId) {
    try {
      let collectionNamex = collectionName
      // let itemCollection = searchItemCollection(rec.id)
      // log.debug('itemCollection 2', itemCollection)

      let recordName = ''
      if (type == 'InvtPart') {
        recordName = record.Type.INVENTORY_ITEM
      } else if (type == 'NonInvtPart') {
        recordName = record.Type.NON_INVENTORY_ITEM
      } else if (type == 'Assembly') {
        recordName = record.Type.ASSEMBLY_ITEM
      } else if (type == 'Kit') {
        recordName = record.Type.KIT_ITEM
      } else if (type == 'Service') {
        recordName = record.Type.SERVICE_ITEM
      } else if (type == 'Discount') {
        recordName = record.Type.DISCOUNT_ITEM
      } else if (type == 'Group') {
        recordName = record.Type.ITEM_GROUP
      } else if (type == 'Description') {
        recordName = record.Type.DESCRIPTION_ITEM
      }

      let itemcolArray = allCollection ? allCollection.split(',') : []
      let index = itemcolArray.indexOf(collectionNamex)

      // this item has in itemCollection

      let allItem = searchItemCollection(collectionId)

      let has = false
      allItem.forEach(i => {
        if (i.item == itemid) {
          has = true
          itemcolArray = i.item_collection ? i.item_collection.split(',') : []
        }
      })

      log.debug('has', has)
      log.debug('itemcolArray before push', itemcolArray)
      log.debug('index', index)

      if (has) {
        if (index == -1) {
          // log.debug('in condition')
          itemcolArray.push(collectionNamex)
          try {
            record.submitFields({
              type: recordName,
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          } catch (error) {
            record.submitFields({
              type: 'serializedinventoryitem',
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          }
        } else {
          try {
            record.submitFields({
              type: recordName,
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          } catch (error) {
            record.submitFields({
              type: 'serializedinventoryitem',
              id: itemid,
              values: {
                'custitem_pm_item_collection': itemcolArray.join(',')
              }
            })
          }
        }
      }
    } catch (error) {
      throw `addItemCollectionToItem ${error}`
    }
  }

  function deleteAllCollection(itemid, collectionName, oldCollectionName, context, type, allCollection, collectionId) {
    let collectionNamex = oldCollectionName
    let recordName = ''
    if (type == 'InvtPart') {
      recordName = record.Type.INVENTORY_ITEM
    } else if (type == 'NonInvtPart') {
      recordName = record.Type.NON_INVENTORY_ITEM
    } else if (type == 'Assembly') {
      recordName = record.Type.ASSEMBLY_ITEM
    } else if (type == 'Kit') {
      recordName = record.Type.KIT_ITEM
    } else if (type == 'Service') {
      recordName = record.Type.SERVICE_ITEM
    } else if (type == 'Discount') {
      recordName = record.Type.DISCOUNT_ITEM
    } else if (type == 'Group') {
      recordName = record.Type.ITEM_GROUP
    } else if (type == 'Description') {
      recordName = record.Type.DESCRIPTION_ITEM
    }

    let itemcolArray = item.item_collection ? item.item_collection.split(',') : []
    let index = itemcolArray.indexOf(collectionNamex)
    if (index > -1) {
      itemcolArray.splice(index, 1)
      try {
        record.submitFields({
          type: recordName,
          id: itemid,
          values: {
            'custitem_pm_item_collection': itemcolArray.join(',')
          }
        })
      } catch (error) {
        record.submitFields({
          type: 'serializedinventoryitem',
          id: itemid,
          values: {
            'custitem_pm_item_collection': itemcolArray.join(',')
          }
        })
      }
    }
  }

  function searchItemhasItemCollection(name) {
    try {
      let filter = []
      name.forEach(n => {
        if (filter.length > 0) {
          filter.push('OR')
        }
        filter.push(["custitem_pm_item_collection", "contains", n])
      })

      var itemcollectionSearchObj = search.create({
        type: "item",
        filters: filter,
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
            item: result.getValue('internalid'),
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
    getInputData: getInputData,
    map: map,
    reduce: reduce,
    summarize: summarize
  }
});
