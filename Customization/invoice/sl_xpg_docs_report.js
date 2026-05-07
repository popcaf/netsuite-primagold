/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/record', 'N/render', 'N/runtime', 'N/search', 'N/ui/serverWidget', 'N/url', 'N/file'],
    /**
 * @param{record} record
 * @param{render} render
 * @param{runtime} runtime
 * @param{search} search
 * @param{serverWidget} serverWidget
 * @param{url} url
 * @param{file} file
 */
    (record, render, runtime, search, serverWidget, url, file) => {
        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         * @since 2015.2
         */
        const onRequest = (scriptContext) => {
            try {
                const request = scriptContext.request;
                const response = scriptContext.response;

                let params = request.parameters;
                // log.debug('prarms', params);
                let xmlTemplateFile = file.load('./xpg_invoice_report.xml') //render file xml

                let renderer = render.create(); //create render file xml
                renderer.templateContent = xmlTemplateFile.getContents() //recieve content from form

                let scheme = 'https://';
                let host = url.resolveDomain({
                    hostType: url.HostType.APPLICATION
                });
                let myBaseURL = scheme + host;
                log.debug('myBaseURL', myBaseURL);

                // let tahomafont = file.load({
                //     id: '../../Font/tahoma.ttf'
                // });
                // log.debug('tahomafont', tahomafont);

                // let tahomabdfont = file.load({
                //     id: '../../Font/tahomabd.ttf'

                // });
                // log.debug('tahomabdfont', tahomabdfont);

                // let fontnormal = myBaseURL + (tahomafont.url).replace(/&/g, "&amp;");
                // log.debug('fontnormal', fontnormal);
                // let fontbold = myBaseURL + (tahomabdfont.url).replace(/&/g, "&amp;");
                // log.debug('fontbold', fontbold);

                let data = JSON.parse(params.data);

                // let invImages = record.load({
                //     type: record.Type.INVOICE,
                //     id: data
                // });

                // let subsi = invImages.getValue("subsidiary");

                // let subRec = record.load({
                //     type: record.Type.SUBSIDIARY,
                //     id: subsi
                // });

                // let img = file.load({
                //     id: subRec.getValue("logo"),
                // });

                // // log.debug('img', img);

                // let urlset = 'http://2927704.shop.netsuite.com/core/media/media.nl?id=2589&c=2927704&h=eHk242oXiyGp8DS35rZih4jbMAhJlZ-1IrRh3QvthbxwoCcU';

                let invload = record.load({
                    type: "invoice",
                    id: data
                });
                // log.debug("memorecload", memorecload);

                let checkbilladdr = invload.getValue("billaddresslist");
                // log.debug('checkbilladdr', checkbilladdr);
                let checklabelcontact = invload.getText("billaddresslist");
                // log.debug('checklabelcontact', checklabelcontact);
                let billToAddress = invload.getText("billaddress");
                // log.debug('billToAddress', billToAddress);
                let billToSplit = billToAddress.split("\n").slice(1, -1);
                // log.debug('billToSplit', billToSplit);
                let billToResult = billToSplit.join(" ");
                // log.debug('billToResult', billToResult);
                // Discount item Header
                let discountitem = invload.getText("discountitem");
                log.debug('discountitem', discountitem);
                let discountvals = invload.getValue("discounttotal");
                log.debug('discountvals', discountvals);
                // let disrate = invload.getValue("discountrate");
                // log.debug('disrate', disrate);

                let INVHeader = searchINVHeader(data);
                // log.debug('INVHeader', INVHeader);
                let customer = customerInfo(INVHeader[0]?.entity);
                log.debug('customer', customer);
                let customerBill = [];
                customer.forEach(e => {
                    if (e.label == checklabelcontact) {
                        customerBill.push(e);
                    }
                });
                log.debug('customerBill', customerBill);
                // let customerBill = searchAddrBill(INVHeader[0]?.entity);
                // log.debug('customerBill', customerBill);
                let itemList = searchItem(data);
                log.debug('itemList', itemList);
                let itemFilters = itemsFilter();
                log.debug('itemFilters', itemFilters);

                let item = [];
                let distBaht, sum = 0, discount = 0, totalsum = 0, sub = 0, disgold = 0, disvat = 0, disitem = 0, nonvat = 0;
                let total = [], totaldis = [], totaltax = [], subtotal = [], totalgold = [], totaldisvat = [], totoaldisitem = [], totalnonvat = [];
                itemList.forEach((e, i) => {
                    // Amount Calculate on Total
                    if (e.amount > 0 && e.qty > 0) {
                        total.push(parseFloat(e.amount) + parseFloat(e.gross));
                    } else {
                        if(e.amount < 0) {
                            total.push((parseFloat(e.amount) * -1) + parseFloat(e.gross));
                        } else {
                            total.push((parseFloat(e.amount) * -1) + (parseFloat(e.gross) * -1));
                        }
                    }
                    // Subtotal & nonvat Calcualte Total
                    if (e.taxcode == "GOLD") {
                        totalnonvat.push(parseFloat(e.goldnonvat));
                        totaltax.push(parseFloat(e.exptVat));
                    } else if (e.taxcode == "GOODS" || e.taxcode == "VAT0") {
                        totalnonvat.push(parseFloat(e.amount));
                        totaltax.push(parseFloat(e.gross));
                    } else {
                        totalnonvat.push(parseFloat(e.amount));
                        totaltax.push(parseFloat(e.gross));
                    }
                    if (e.amount < 0 && e.qty == "") {
                        totaldisvat.push(parseFloat(e.amount) + parseFloat(e.gross));
                    }
                    // if(e.amount < 0 && e.gross != 0) {
                    //     totaldis.push(parseFloat(e.amount));
                    // }
                    if (e.type === "Discount") {
                        totoaldisitem.push(parseFloat(e.amount) + parseFloat(e.gross));
                    }
                    // if (e.gross > 0 && e.qty > 0) {
                    // totaltax.push(parseFloat(e.gross));
                    // }
                    if (e.item == "Discount") {
                        subtotal.push(parseFloat(e.amount));
                    }
                    if (e.exptGold) {
                        totalgold.push(parseFloat(e.exptGold));
                    }
                });
                log.debug('total', `Total: ${total},Totalnonvat: ${totalnonvat}`);
                // log.debug('totalnonvat', totalnonvat);
                // log.debug('totaldis', totaldis);
                // log.debug('totoaldisitem', totoaldisitem);
                // log.debug('totaltax', totaltax);
                // log.debug('subtotal', subtotal);
                // log.debug('totalgold', totalgold);
                // log.debug('totaldisvat', totaldisvat);
                var last_element = itemList[itemList.length - 1];
                if (last_element.type === "Discount") {
                    totoaldisitem.pop();
                }

                total.forEach((num) => {
                    sum += num
                })
                totalnonvat.forEach((num) => {
                    nonvat += num
                })
                // totaldis.forEach((num) => {
                //     discount += num
                // })
                totoaldisitem.forEach((num) => {
                    disitem += num
                })
                totaltax.forEach((num) => {
                    totalsum += num
                })
                subtotal.forEach((num) => {
                    sub += (num * -1)
                })
                log.debug('sub', sub);
                totalgold.forEach((num) => {
                    disgold += num
                })
                totaldisvat.forEach((num) => {
                    disvat += num
                })
                log.debug('sum', sum);
                log.debug('nonvat', nonvat);
                // log.debug('discount', discount);
                // log.debug('disitem', disitem);
                // log.debug('totalsum', totalsum);
                // log.debug('disgold', disgold);
                // log.debug('disvat', disvat);

                let items;
                item = itemList.map((e) => {
                    itemList.forEach(e => {
                        e.amount = parseFloat(e.amount);
                        e.gross = parseFloat(e.gross);
                        e.exptGold = parseFloat(e.exptGold);
                        e.goldnonvat = parseFloat(e.goldnonvat);
                    });

                    itemFilters.forEach(i => {
                        if (e.item == i.name) {
                            items = i.filter
                        }
                    })

                    if (e.amount < 0) {
                        e.amount = e.amount * -1
                    }

                    if (e.item != discountitem) {
                        e.amount = e.amount + e.gross;
                    }

                    if (e.type !== "Discount" && e.qty < 0) {
                        e.qty = e.qty * -1
                    }

                    // itemList.filter((e) => {
                    //     if (e.amount < 0) {
                    //         distBaht = e.amount
                    //         distBaht += distBaht * -1
                    //     }
                    // })

                    // total.forEach((e) => {
                    //     sum += e.amount
                    // })

                    return {
                        ...e,
                        // distBaht,
                        items,
                        // distype
                        // sum
                    }
                })

                if (discountvals != "") {
                    item.pop()
                }

                let itemdisplay = [];
                item.forEach((e) => {
                    if (e.items === true && e.amount > 0) {
                        // if(e.amount > 0) {
                        sum = sum - e.amount
                        // }
                    }
                    // if ((e.amount > 0 && e.gross != "") || e.item == "Asset Item" || e.item != "Discount %") {
                    if (e.type !== "Subtotal" && e.items != true) { //|| e.amount > 0/e.gross == 0
                        itemdisplay.push(e)
                    }
                    // }
                })

                log.debug('item', item);
                log.debug('itemList', itemList);
                log.debug('itemdisplay', itemdisplay);

                renderer.addCustomDataSource({
                    format: render.DataSource.OBJECT,
                    alias: 'JSON_Data',
                    data: {
                        // data: 1,
                        // img: urlset,
                        tranid: INVHeader[0]?.tranid,
                        date: INVHeader[0]?.date,
                        branch: INVHeader[0]?.taxbranch,
                        code: INVHeader[0]?.code,
                        brxaddr1: INVHeader[0]?.addr1,
                        brxaddr2: INVHeader[0]?.addr2,
                        brxcity: INVHeader[0]?.city,
                        brxstate: INVHeader[0]?.state,
                        brxzip: INVHeader[0]?.zip,
                        memo: INVHeader[0]?.memo,
                        // Customer Details
                        condition: checklabelcontact,
                        taxid: customer[0]?.taxID,
                        label: INVHeader[0]?.label != "" ? INVHeader[0]?.label : checklabelcontact,
                        name: INVHeader[0]?.name != "" ? INVHeader[0]?.name : customer[0]?.name,
                        number: customerBill[0]?.number,
                        room: customerBill[0]?.room,
                        unit: customerBill[0]?.unit,
                        floor: customerBill[0]?.floor,
                        building: customerBill[0]?.building,
                        village: customerBill[0]?.village,
                        alley: customerBill[0]?.alley,
                        villageno: customerBill[0]?.villageNo,
                        road: customerBill[0]?.road,
                        bill2: customerBill[0]?.addr2,
                        city: customerBill[0]?.city,
                        state: customerBill[0]?.province,
                        zip: customerBill[0]?.zip,
                        addr: billToResult,
                        // Item Section
                        item: itemdisplay,
                        amount: sum + disitem, // + (sub * 7 / 100))
                        dist: discountvals * -1,
                        goldvat: disgold,
                        nonvat: nonvat < 0 ? nonvat * -1 : nonvat, //+ disitem - discount
                        vat: totalsum, //INVHeader[0]?.taxtotal
                        tamt: INVHeader[0]?.amount, // - disgold
                        bamt: BAHTTEXT(INVHeader[0]?.amount), // - disgold
                        // Arpprove Section
                        status: INVHeader[0]?.status,
                        //Font Tohama
                        // standard: fontnormal,
                        // bold: fontbold
                    }
                });

                // Set render to PDF File
                var pdfResult = renderer.renderAsPdf();
                //pdfResult.name = 'pdftemplate.pdf';
                scriptContext.response.writeFile({
                    file: pdfResult,
                    isInline: true
                });

            } catch (error) {
                log.debug('Report Error', error);
            }
        }

        function searchINVHeader(id) {
            try {
                var invoiceSearchObj = search.create({
                    type: "invoice",
                    filters:
                        [
                            ["mainline", "is", "T"],
                            "AND",
                            ["internalid", "anyof", id],
                        ],
                    columns:
                        [
                            "internalid",
                            "tranid",
                            "custbody_pm_doc_date",
                            "entity",
                            "csegtaxbranch",
                            search.createColumn({
                                name: "custrecord_inpth_branchcode",
                                join: "csegtaxbranch"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address1",
                                join: "csegtaxbranch"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address2",
                                join: "csegtaxbranch"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_city",
                                join: "csegtaxbranch"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_state",
                                join: "csegtaxbranch"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_zip",
                                join: "csegtaxbranch"
                            }),
                            "amount",
                            "status",
                            "billaddress",
                            "taxtotal",
                            "memo",
                            "custbody_inpth_actual_customer_name",
                            "custbody_inpth_tax_branch_number"
                        ]
                });

                var results = [];
                const pagedData = invoiceSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        let slice = result;
                        // let addr = slice.getValue("billaddress") != "" ? slice.getValue("billaddress").replace('Thailand','').split(" ").splice(2) : "";

                        results.push({
                            internalid: slice.getValue('internalid'),
                            tranid: slice.getValue('tranid'),
                            date: slice.getValue('custbody_pm_doc_date'),
                            entity: slice.getValue('entity'),
                            taxbranch: slice.getText('csegtaxbranch'),
                            code: slice.getValue({
                                name: "custrecord_inpth_branchcode",
                                join: "csegtaxbranch"
                            }),
                            addr1: slice.getValue({
                                name: "custrecord_inpth_address1",
                                join: "csegtaxbranch"
                            }),
                            addr2: slice.getValue({
                                name: "custrecord_inpth_address2",
                                join: "csegtaxbranch"
                            }),
                            city: slice.getValue({
                                name: "custrecord_inpth_city",
                                join: "csegtaxbranch"
                            }),
                            state: slice.getValue({
                                name: "custrecord_inpth_state",
                                join: "csegtaxbranch"
                            }),
                            zip: slice.getValue({
                                name: "custrecord_inpth_zip",
                                join: "csegtaxbranch"
                            }),
                            amount: slice.getValue("amount"),
                            status: slice.getValue("status"),
                            taxtotal: slice.getValue("taxtotal"),
                            memo: slice.getValue("memo"),
                            name: slice.getValue("custbody_inpth_actual_customer_name"),
                            label: slice.getValue("custbody_inpth_tax_branch_number")
                        });

                    });
                });
                return results;

            } catch (error) {
                log.debug('search Inv Header Error', error)
                return []

            }
        }

        const customerInfo = (id) => {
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
                            "vatregnumber",
                            // "altname",
                            "companyname",
                            "custentity_pm_customer_legal_name",
                            "isperson",
                            "altname",
                            "salutation",
                            "firstname",
                            "middlename",
                            "lastname",
                            search.createColumn({
                                name: "addresslabel",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "addressee",
                                join: "Address"
                            }),
                            // search.createColumn({
                            //     name: "custrecord_inpth_branch_cheque_name",
                            //     join: "Address"
                            // }),
                            search.createColumn({
                                name: "custrecord_inpth_address_number",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_room",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_unit",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_floor",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_building",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_village",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_alley",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_village_no",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_road",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "address2",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "city",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_province",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "zipcode",
                                join: "Address"
                            }),
                        ]
                });

                var results = [];

                const pagedData = customerSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        let slice = result;
                        let legalName = slice.getValue("custentity_pm_customer_legal_name");
                        let name = slice.getValue("isperson") == false ? slice.getValue("companyname") : slice.getValue("salutation") + " " + slice.getValue("firstname") + " " + slice.getValue("middlename") + " " + slice.getValue("lastname");
                        results.push({
                            internalid: slice.getValue("internalid"),
                            taxID: slice.getValue("vatregnumber"),
                            name: legalName != "" ? legalName : name,
                            label: slice.getValue({
                                name: "addresslabel",
                                join: "Address"
                            }),
                            isperson: slice.getValue("isperson"),
                            number: slice.getValue({
                                name: "custrecord_inpth_address_number",
                                join: "Address"
                            }),
                            room: slice.getValue({
                                name: "custrecord_inpth_address_room",
                                join: "Address"
                            }),
                            floor: slice.getValue({
                                name: "custrecord_inpth_address_floor",
                                join: "Address"
                            }),
                            unit: slice.getValue({
                                name: "custrecord_inpth_address_unit",
                                join: "Address"
                            }),
                            village: slice.getValue({
                                name: "custrecord_inpth_address_village",
                                join: "Address"
                            }),
                            alley: slice.getValue({
                                name: "custrecord_inpth_address_alley",
                                join: "Address"
                            }),
                            villageNo: slice.getValue({
                                name: "custrecord_inpth_address_village_no",
                                join: "Address"
                            }),
                            road: slice.getValue({
                                name: "custrecord_inpth_address_road",
                                join: "Address"
                            }),
                            addr2: slice.getValue({
                                name: "address2",
                                join: "Address"
                            }),
                            city: slice.getValue({
                                name: "city",
                                join: "Address"
                            }),
                            province: slice.getValue({
                                name: "custrecord_inpth_address_province",
                                join: "Address"
                            }),
                            zip: slice.getValue({
                                name: "zipcode",
                                join: "Address"
                            })
                        });

                    });
                });
                return results;

            } catch (error) {
                log.debug('search Customer Custom Error', error)
                return []

            }
        }

        const searchItem = (id) => {
            try {
                var itemSearchObj = search.create({
                    type: "invoice",
                    filters:
                        [
                            ["internalid", "anyof", id],
                            "AND",
                            ["mainline", "is", "F"],
                            "AND",
                            ["taxline", "is", "F"],
                            "AND",
                            ["cogs", "is", "F"]
                        ],
                    columns:
                        [
                            "internalid",
                            search.createColumn({
                                name: "itemid",
                                join: "item"
                            }),
                            search.createColumn({
                                name: "displayname",
                                join: "item"
                            }),
                            search.createColumn({
                                name: "type",
                                join: "item"
                            }),
                            "memo",
                            "custcol_pm_gold_weight_exempt",
                            "custcol_xpm_item_weight",
                            "amount",
                            "quantity",
                            "custcol_pm_gold_value_exempt",
                            "taxamount",
                            "taxcode",
                            "custcol_pm_net_vaule_nonvat",
                            "custcol_pm_real_vat_amt",
                            "rate"
                        ]
                });

                var results = [];
                const pagedData = itemSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        let slice = result

                        results.push({
                            internalid: slice.getValue('internalid'),
                            item: slice.getValue({
                                name: "itemid",
                                join: "item"
                            }),
                            name: slice.getValue({
                                name: "displayname",
                                join: "item"
                            }),
                            type: slice.getValue({
                                name: "type",
                                join: "item"
                            }),
                            desc: slice.getValue("memo"),
                            exptVat: slice.getValue("custcol_pm_gold_weight_exempt"),
                            weight: slice.getValue("custcol_xpm_item_weight"),
                            amount: slice.getValue("amount"),
                            qty: slice.getValue("quantity"),
                            exptGold: slice.getValue("custcol_pm_gold_value_exempt"),
                            gross: slice.getValue("taxamount"),
                            taxcode: slice.getText("taxcode"),
                            goldnonvat: slice.getValue("custcol_pm_net_vaule_nonvat"),
                            exptVat: slice.getValue("custcol_pm_real_vat_amt"),
                            rate: slice.getValue("rate")
                        });

                    });
                });
                return results;

            } catch (error) {
                log.debug('searchItem Error', error)
                return []

            }
        }

        function BAHTTEXT(num, suffix) {
            'use strict';

            if (typeof suffix === 'undefined') {
                suffix = 'บาทถ้วน';
            }

            num = num || 0;
            num = num.toString().replace(/[, ]/g, ''); // remove commas, spaces

            if (isNaN(num) || (Math.round(parseFloat(num) * 100) / 100) === 0) {
                return 'ศูนย์บาทถ้วน';
            } else {

                var t = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'],
                    n = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'],
                    len,
                    digit,
                    text = '',
                    parts,
                    i;

                if (num.indexOf('.') > -1) { // have decimal

                    /* 
                     * precision-hack
                     * more accurate than parseFloat the whole number 
                     */

                    parts = num.toString().split('.');

                    num = parts[0];
                    parts[1] = parseFloat('0.' + parts[1]);
                    parts[1] = (Math.round(parts[1] * 100) / 100).toString(); // more accurate than toFixed(2)
                    parts = parts[1].split('.');

                    if (parts.length > 1 && parts[1].length === 1) {
                        parts[1] = parts[1].toString() + '0';
                    }

                    num = parseInt(num, 10) + parseInt(parts[0], 10);


                    /* 
                     * end - precision-hack
                     */
                    text = num ? BAHTTEXT(num) : '';

                    if (parseInt(parts[1], 10) > 0) {
                        text = text.replace('ถ้วน', '') + BAHTTEXT(parts[1], 'สตางค์');
                    }

                    return text;

                } else {

                    if (num.length > 7) { // more than (or equal to) 10 millions

                        var overflow = num.substring(0, num.length - 6);
                        var remains = num.slice(-6);
                        return BAHTTEXT(overflow).replace('บาทถ้วน', 'ล้าน') + BAHTTEXT(remains).replace('ศูนย์', '');

                    } else {

                        len = num.length;
                        for (i = 0; i < len; i = i + 1) {
                            digit = parseInt(num.charAt(i), 10);
                            if (digit > 0) {
                                if (len > 2 && i === len - 1 && digit === 1 && suffix !== 'สตางค์') {
                                    text += 'เอ็ด' + t[len - 1 - i];
                                } else {
                                    text += n[digit] + t[len - 1 - i];
                                }
                            }
                        }

                        // grammar correction
                        text = text.replace('หนึ่งสิบ', 'สิบ');
                        text = text.replace('สองสิบ', 'ยี่สิบ');
                        text = text.replace('สิบหนึ่ง', 'สิบเอ็ด');

                        return text + suffix;
                    }

                }

            }
        }

        const itemsFilter = (id) => {
            try {
                var itemSearchObj = search.create({
                    type: "item",
                    filters:
                        [
                            ["custitem_pm_item_gold_vat_script", "is", "T"]
                        ],
                    columns:
                        [
                            "custitem_pm_item_gold_vat_script",
                            "itemid"
                        ]
                });

                var results = [];

                const pagedData = itemSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        let slice = result;
                        results.push({
                            name: slice.getValue("itemid"),
                            filter: slice.getValue("custitem_pm_item_gold_vat_script")
                        });

                    });
                });
                return results;
            } catch (error) {
                log.debug('search Item Filter Error', error)
                return []
            }

        }

        function searchAddrBill(id) {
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
                            search.createColumn({
                                name: "addressee",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_number",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_unit",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_village",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_village_no",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_room",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_road",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_province",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_floor",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_subdistrict",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_branch_cheque_name",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "custrecord_inpth_address_alley",
                                join: "Address"
                            }),
                            search.createColumn({
                                name: "addresslabel",
                                join: "Address"
                            })
                        ]
                });

                var results = [];

                const pagedData = customerSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        let slice = result;

                        results.push({
                            internalid: slice.getValue("internalid"),
                            label: slice.getValue({
                                name: "addresslabel",
                                join: "Address"
                            }),
                            number: slice.getValue({
                                name: "custrecord_inpth_address_number",
                                join: "Address"
                            }),
                            room: slice.getValue({
                                name: "custrecord_inpth_address_room",
                                join: "Address"
                            }),
                            floor: slice.getValue({
                                name: "custrecord_inpth_address_floor",
                                join: "Address"
                            }),
                            unit: slice.getValue({
                                name: "custrecord_inpth_address_unit",
                                join: "Address"
                            }),
                            village: slice.getValue({
                                name: "custrecord_inpth_address_village",
                                join: "Address"
                            }),
                            villageNo: slice.getValue({
                                name: "custrecord_inpth_address_village_no",
                                join: "Address"
                            }),
                            road: slice.getValue({
                                name: "custrecord_inpth_address_road",
                                join: "Address"
                            }),
                            province: slice.getValue({
                                name: "custrecord_inpth_address_province",
                                join: "Address"
                            }),
                            subdistrict: slice.getValue({
                                name: "custrecord_inpth_address_subdistrict",
                                join: "Address"
                            })
                        });

                    });
                });
                return results;

            } catch (error) {
                log.debug('Search Customer Error', error)
                return []

            }
        }

        return { onRequest }

    });

