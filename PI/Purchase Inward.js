

var rollno = 0;

frappe.ui.form.on('PI', {
    company: function(frm) {
        // Uncomment and adjust as needed
        // if (frm.doc.company == 'SCORPION KNITS') {
        //     cur_frm.set_value('naming_series', 'OPI.-.financial_year.-.');
        // } else {
        //     cur_frm.set_value('naming_series', 'MPI.-.financial_year.-.');
        // }
    },

    onload: function(frm) {
        if (frm.is_new()) {
            frappe.call({
                method: "regent.regent.client.get_default_company",
                args: { "name": "1" },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        var company = r.message[0];
                        cur_frm.set_value("company", company['company']);
                    }
                }
            });
        }

        frm.set_query('supplier', function() {
            return {
                filters: {
                    workflow_state: 'Approved'
                }
            };
        });

        frappe.call({
            method: "regent.purchase.client.get_max_rollno",
            args: { "docstatus": "0" },
            async: false,
            callback: function(r) {
                if (!r.exc && r.message) {
                    var company = r.message[0];
                    rollno = company['rollno'];
                }
            }
        });

        frm.set_query('mill', 'yarn_details', () => {
            return {
                filters: {
                    mill: 1
                }
            };
        });

        if (frm.doc.type === 'Fabric') {
            frm.set_query("pono", function() {
                return {
                    query: "regent.purchase.client.fabric_po_list",
                    filters: {
                        'supplier': frm.doc.supplier
                    }
                };
            });
        }
		if (frappe.session.user === "fabric1@sgapparels.com" ||  frappe.session.user === "fabric2@sgapparels.com") {
            let df = frappe.meta.get_docfield("PI", "type", frm.doc.name);

            // Restrict options
            df.options = ["Fabric", "Yarn"];

            frm.refresh_field("type");
        }
		if (frappe.session.user === "suguna@sgapparels.com" ||  frappe.session.user === "yugeshls@sgapparels.com" ||  frappe.session.user === "gobika@sgapparels.com") {
            let df = frappe.meta.get_docfield("PI", "type", frm.doc.name);

            // Restrict options
            df.options = ["Accessory"];

            frm.refresh_field("type");
        }
    },

    after_save: function(frm) {
        update_po(frm);
    },
     refresh: function(frm) {
        if (frm.doc.type === 'Fabric') {
          frm.set_query('pono', function() {
                return {
                    query: "regent.purchase.client.get_pi_fabric_filter",
                    filters: {
                        supplier: frm.doc.supplier
                    }
                };
            });
        }

        if (frm.doc.type === 'Yarn') {
            frm.set_query('pono', function() {
                return {
                    query: "regent.purchase.client.get_pi_yarn_filter",
                    filters: {
                        supplier: frm.doc.supplier
                    }
                };
            });
        }

        if (frm.doc.type === 'Accessory') {
            frm.set_query('pono', function() {
                return {
                    query: "regent.purchase.client.get_pi_acc_filter",
                    filters: {
                        supplier: frm.doc.supplier
                    }
                };
            });
        }
    },
    type: function(frm) {
        if (frm.doc.type === 'Fabric') {
          frm.set_query('pono', function() {
                return {
                    query: "regent.purchase.client.get_pi_fabric_filter",
                    filters: {
                        supplier: frm.doc.supplier
                    }
                };
            });
        }

        if (frm.doc.type === 'Yarn') {
            frm.set_query('pono', function() {
                return {
                    query: "regent.purchase.client.get_pi_yarn_filter",
                    filters: {
                        supplier: frm.doc.supplier
                    }
                };
            });
        }

        if (frm.doc.type === 'Accessory') {
            frm.set_query('pono', function() {
                return {
                    query: "regent.purchase.client.get_pi_acc_filter",
                    filters: {
                        supplier: frm.doc.supplier
                    }
                };
            });
        }

    },

    validate: function(frm) {
        qty_checking(frm);
        grand_total(frm);
        // if (frm.doc.type === 'Fabric') {
            // total_roll_wt(frm);
            // if (Number(frm.doc.temp_total_weight) !== Number(frm.doc.roll_weight)) {
                // frappe.throw("Roll Weight not Matched, Please Check");
                // validated = false;
            // }
        // }
    },

    test: function(frm) {
        alert("test abc");
    },

    pono: function(frm) {
        check_status(frm);
        if (frm.doc.type === "Yarn") {
            if (frm.doc.pono && frm.doc.supplier) {
                frappe.call({
                    method: "regent.purchase.client.get_yarnpo_details",
                    args: { "parent": frm.doc.pono },
                    callback: function(r) {
                        if (!r.exc && r.message) {
                            cur_frm.clear_table("yarn_details");
                            for (var i = 0; i < r.message.length; i++) {
                                var d = frm.add_child("yarn_details");
                                var item = r.message[i];
                                for (var key in item) {
                                    if (!is_null(item[key])) {
                                        if (key === 'order_no') d.order_no = item[key];
                                        if (key === 'ref_no') d.ref_no = item[key];
                                        if (key === 'yarn') d.yarn = item[key];
                                        if (key === 'panel') d.panel = item[key];
                                        if (key === 'mill') d.mill = item[key];
                                        if (key === 'colour') d.colour = item[key];
                                        if (key === 'item_code') d.item_code = item[key];
                                        if (key === 'item_name') d.item_name = item[key];
                                        if (key === 'bls_qty') d.po_qty = item[key];
                                        if (key === 'rate') d.rate = item[key];
                                        if (key === 'gst_per') d.gst_per = item[key];
                                        if (key === 'hsn') d.hsn = item[key];
                                    }
                                }
                            }
                            frm.refresh_field("yarn_details");
                            grand_total(frm);
                            final_total(frm);
                            calc_tax(frm);
                        }
                    }
                });
            } else {
                msgprint('Please check Supplier Name or Type is Not Selected');
                cur_frm.set_value("pono", "");
                cur_frm.set_value("ref_no", "");
            }
        }

        if (frm.doc.type === "Fabric") {
            if (frm.doc.pono && frm.doc.supplier) {
                frappe.call({
                    method: "regent.purchase.client.get_fabricpo_details",
                    args: { "parent": frm.doc.pono },
                    callback: function(r) {
                        if (!r.exc && r.message) {
                            cur_frm.clear_table("fabric_details");
                            for (var i = 0; i < r.message.length; i++) {
                                var d = frm.add_child("fabric_details");
                                var item = r.message[i];
                                for (var key in item) {
                                    if (!is_null(item[key])) {
                                        if (key === 'order_no') d.order_no = item[key];
                                        if (key === 'ref_no') d.ref_no = item[key];
                                        if (key === 'fabric_group') d.fabric_group = item[key];
                                        if (key === 'fabric') d.fabric = item[key];
                                        if (key === 'panel') d.panel = item[key];
                                        if (key === 'yarn') d.yarn = item[key];
                                        if (key === 'colour') d.colour = item[key];
                                        if (key === 'gsm') d.gsm = item[key];
                                        if (key === 'dia') d.dia = item[key];
                                        if (key === 'uom') d.uom = item[key];
                                        if (key === 'bls_qty') d.po_qty = item[key];
                                        if (key === 'item_code') d.item_code = item[key];
                                        if (key === 'item_name') d.item_name = item[key];
                                        if (key === 'rate') d.rate = item[key];
                                        if (key === 'gst_per') d.gst_per = item[key];
                                        if (key === 'hsn') d.hsn = item[key];
                                    }
                                }
                            }
                            frm.refresh_field("fabric_details");
                            grand_total(frm);
                            final_total(frm);
                            calc_tax(frm);
                        }
                    }
                });
            } else {
                msgprint('Please check Supplier Name or Type is Not Selected');
                cur_frm.set_value("pono", "");
                cur_frm.set_value("ref_no", "");
            }
        }

        if (frm.doc.type === "Accessory") {
            if (frm.doc.pono && frm.doc.supplier) {
                frappe.call({
                    method: "regent.purchase.client.get_accessorypo_details",
                    args: { "parent": frm.doc.pono },
                    callback: function(r) {
                        if (!r.exc && r.message) {
                            cur_frm.clear_table("accessory_details");
                            for (var i = 0; i < r.message.length; i++) {
                                var d = frm.add_child("accessory_details");
                                var item = r.message[i];
                                for (var key in item) {
                                    if (!is_null(item[key])) {
                                        if (key === 'order_no') d.order_no = item[key];
                                        if (key === 'ref_no') d.ref_no = item[key];
                                        if (key === 'style_no') d.style_no = item[key];
                                        if (key === 'type') d.type = item[key];
                                        if (key === 'accessory') d.accessory = item[key];
                                        if (key === 'panel') d.panel = item[key];
                                        if (key === 'colour') d.colour = item[key];
                                        if (key === 'acc_colour') d.acc_colour = item[key];
                                        if (key === 'size') d.size = item[key];
                                        if (key === 'uom') d.uom = item[key];
                                        if (key === 'qty') d.po_qty = item[key];
                                        if (key === 'qty') d.qty = item[key];
                                        if (key === 'rate') d.rate = item[key];
                                        if (key === 'amount') d.amount = item[key];
                                        if (key === 'gst_per') d.gst_per = item[key];
                                        if (key === 'hsn') d.hsn = item[key];
                                        d.amount = d.qty * d.rate;
                                    }
                                }
                            }
                            frm.refresh_field("accessory_details");
                            grand_total(frm);
                            calc_tax(frm);
                            final_total(frm);
                        }
                    }
                });
            } else {
                msgprint('Please check Supplier Name or Type is Not Selected');
                cur_frm.set_value("pono", "");
                cur_frm.set_value("ref_no", "");
            }
        }
    },

    gst_applicable: function(frm) {
        calc_tax(frm);
    },

    update_rolls: function(frm) {
        update_rolls(frm);
    },

    after_workflow_action: function(frm) {
        if (frm.doc.workflow_state === 'Approved') {
            frm.set_value("approvedby", frappe.session.user);
            frm.save();
        }
    }
});

var check_status = function(frm) {
    clear_details(frm);
    if (frm.doc.pono) {
        frappe.call({
            method: "regent.purchase.client.get_po_status",
            args: { "name": frm.doc.pono },
            callback: function(r) {
                if (!r.exc && r.message) {
                    var ws = r.message[0];
                    var state = ws['workflow_state'];
                    if (state !== "Approved") {
                        cur_frm.set_value("pono", "");
                        frm.refresh_field("pono");
                        msgprint("PO No not Approved");
                        clear_details(frm);
                    }
                }
            }
        });
    }
};

var clear_details = function(frm) {
    cur_frm.clear_table("yarn_details");
    cur_frm.clear_table("fabric_details");
    cur_frm.clear_table("accessory_details");
    frm.refresh_field("fabric_details");
    frm.refresh_field("yarn_details");
    frm.refresh_field("accessory_details");
};

frappe.ui.form.on("Purchase Inward Yarn Items", {
    // bags: function(frm, cdt, cdn) {
        // calculate_yarn_total(frm, cdt, cdn);
        // calc_tax(frm);
        // grand_total(frm);
    // },
    weight: function(frm, cdt, cdn) {
        calculate_yarn_total(frm, cdt, cdn);
        calc_tax(frm);
        grand_total(frm);
    },
    rate: function(frm, cdt, cdn) {
        calculate_yarn_total(frm, cdt, cdn);
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    },
    amount: function(frm, cdt, cdn) {
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    },yarn_details_remove:function(frm,cdt,cdn) {
        
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    }
});

frappe.ui.form.on("Purchase Inward Fabric Items", {
    qty: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        grand_total(frm);
    },
    rate: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    },
    amount: function(frm, cdt, cdn) {
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    },
    load_rolls: function(frm, cdt, cdn) {
        cur_frm.clear_table("temp_rolls");
        frm.refresh_field("temp_rolls");
        load_rolls(frm, cdt, cdn);
    },fabric_details_remove:function(frm,cdt,cdn) {
        
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    }
});

frappe.ui.form.on("Temp PI Fabric Rolls", {
    weight: function(frm, cdt, cdn) {
        temp_total_wt(frm);
    }
});

var irollno_lead = 0;

var load_rolls = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    var dtls = frm.doc.roll_details || [];
    var oldrecord = 0;

    for (var i in dtls) {
        if (dtls[i].rowno == child.idx) {
            var d = frm.add_child("temp_rolls");
            d.order_no = dtls[i].order_no;
            d.ref_no = dtls[i].ref_no;
            d.fabric_group = dtls[i].fabric_group;
            d.fabric = dtls[i].fabric;
            d.panel = dtls[i].panel;
            d.yarn = dtls[i].yarn;
            d.colour = dtls[i].colour;
            d.gsm = dtls[i].gsm;
            d.dia = dtls[i].dia;
            d.uom = dtls[i].uom;
            d.roll_no = dtls[i].roll_no;
            d.weight = dtls[i].weight;
            d.rowno = child.idx;
            d.item_code = dtls[i].item_code;
            d.item_name = dtls[i].item_name;
            d.rate = dtls[i].rate;
            d.amount = dtls[i].amount;
            d.gst_per = dtls[i].gst_per;
            d.hsn = dtls[i].hsn;
            oldrecord = "1";
        }
    }

    frm.refresh_field("temp_rolls");

    if (oldrecord === '1') {
        var tbl = frm.doc.roll_details || [];
        var i = tbl.length;
        while (i--) {
            if (tbl[i].rowno == child.idx) {
                cur_frm.get_field("roll_details").grid.grid_rows[i].remove();
            }
        }
        cur_frm.refresh();
    }

    temp_total_wt(frm);
    frm.refresh_field("temp_rolls");

    if (oldrecord === "0") {
        var irollno = irollno_lead + 1;
        for (var i = 0; i < child.roll; i++) {
            var d = frm.add_child("temp_rolls");
            let text1 = "OPI";
            let text2 = frm.doc.financial_year;
            let text3 = text1.concat(text2);
            let text4 = ("00000" + irollno).slice(-6);
            let result = text3.concat(text4);

            d.order_no = child.order_no;
            d.ref_no = child.ref_no;
            d.fabric_group = child.fabric_group;
            d.fabric = child.fabric;
            d.panel = child.panel;
            d.yarn = child.yarn;
            d.colour = child.colour;
            d.gsm = child.gsm;
            d.dia = child.dia;
            d.uom = child.uom;
            d.roll_no = result;
            d.rowno = child.idx;
            d.item_code = child.item_code;
            d.item_name = child.item_name;
            d.rate = child.rate;
            d.amount = child.amount;
            d.gst_per = child.gst_per;
            d.hsn = child.hsn;
            irollno = Number(irollno) + 1;
            irollno_lead = Number(irollno) + 1;
        }
    }
    frm.refresh_field("temp_rolls");
};

var update_rolls = function(frm) {
    var dtls = frm.doc.temp_rolls || [];
    for (var i in dtls) {
        var d = frm.add_child("roll_details");
        d.order_no = dtls[i].order_no;
        d.ref_no = dtls[i].ref_no;
        d.fabric_group = dtls[i].fabric_group;
        d.fabric = dtls[i].fabric;
        d.panel = dtls[i].panel;
        d.yarn = dtls[i].yarn;
        d.colour = dtls[i].colour;
        d.gsm = dtls[i].gsm;
        d.dia = dtls[i].dia;
        d.uom = dtls[i].uom;
        d.roll_no = dtls[i].roll_no;
        d.weight = dtls[i].weight;
        d.rowno = dtls[i].rowno;
        d.item_code = dtls[i].item_code;
        d.item_name = dtls[i].item_name;
        d.rate = dtls[i].rate;
        d.amount = dtls[i].amount;
        d.gst_per = dtls[i].gst_per;
        d.hsn = dtls[i].hsn;
    }
    frm.refresh_field("roll_details");
    cur_frm.clear_table("temp_rolls");
    frm.refresh_field("temp_rolls");
    total_roll_wt(frm);
};

var temp_validate_rolls = function(frm) {
    var dtls = frm.doc.temp_rolls || [];
    var rowno = dtls[0].rowno;
    var fabdtls = frm.doc.fabric_details || [];
    var fabwt = Number(fabdtls[rowno - 1].qty);
    if (Number(fabwt) !== Number(frm.doc.temp_total_weight)) {
        frappe.throw("Roll Weight not Matched");
    }
};

frappe.ui.form.on("Purchase Inward Accessory Items", {
    qty: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        grand_total(frm);
    },
    rate: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    },
    amount: function(frm, cdt, cdn) {
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    },
	accessory_details_remove:function(frm,cdt,cdn) {
        
        grand_total(frm);
        calc_tax(frm);
        final_total(frm);
    }
});

var calculate_yarn_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    // frappe.model.set_value(cdt, cdn, "weight", (child.bags * child.bag_wt).toFixed(3));
    frappe.model.set_value(cdt, cdn, "amount", (child.weight * child.rate).toFixed(2));
};

var calculate_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "amount", (child.qty * child.rate).toFixed(2));
};

frappe.ui.form.on("Purchase Order Discount", {
    percentage: function(frm, cdt, cdn) {
        calculate_discount_total(frm, cdt, cdn);
        final_total(frm);
    },
    amount: function(frm, cdt, cdn) {
        final_total(frm);
    }
});

frappe.ui.form.on("Purchase Order Tax", {
    rate: function(frm, cdt, cdn) {
        calculate_tax_total(frm, cdt, cdn);
        final_total(frm);
    },
    amount: function(frm, cdt, cdn) {
        final_total(frm);
    }
});

frappe.ui.form.on("Purchase Order Other Charges", {
    amount: function(frm, cdt, cdn) {
        final_total(frm);
    }
});

var calculate_discount_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "amount", (frm.doc.total_amount * 0.01 * child.percentage).toFixed(0));
};

var calculate_tax_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "amount", (frm.doc.before_tax_amount * 0.01 * child.rate).toFixed(0));
};

var grand_total = function(frm) {
    var total = 0;
    var iqty = 0;

    if (frm.doc.type === "Yarn") {
        var yarn_details = frm.doc.yarn_details || [];
        for (var i = 0; i < yarn_details.length; i++) {
            total += Number(yarn_details[i].amount || 0);
            iqty += Number(yarn_details[i].weight || 0);
        }
    }

    if (frm.doc.type === "Fabric") {
        var dtls = frm.doc.fabric_details || [];
        for (var i = 0; i < dtls.length; i++) {
            total += Number(dtls[i].amount || 0);
            iqty += Number(dtls[i].qty || 0);
        }
    }

    if (frm.doc.type === "Accessory") {
        var dtls = frm.doc.accessory_details || [];
        for (var i = 0; i < dtls.length; i++) {
            total += Number(dtls[i].amount || 0);
            iqty += Number(dtls[i].qty || 0);
        }
    }

    var itQty = Number(iqty);
    var nettotal = Number(total);
    cur_frm.set_value("total_qty", itQty);
    cur_frm.set_value("total_amount", nettotal);
    final_total(frm);
};

var temp_total_wt = function(frm) {
    var dtls = frm.doc.temp_rolls || [];
    var total = 0;
    for (var i = 0; i < dtls.length; i++) {
        total += Number(dtls[i].weight || 0);
    }
    cur_frm.set_value("temp_total_weight", total);
};

var total_roll_wt = function(frm) {
    var dtls = frm.doc.roll_details || [];
    var total = 0;
    for (var i = 0; i < dtls.length; i++) {
        total += Number(dtls[i].weight || 0);
    }
    cur_frm.set_value("roll_weight", total);
};

var final_total = function(frm) {
    var dtls = frm.doc.type === "Yarn" ? frm.doc.yarn_details :
              frm.doc.type === "Fabric" ? frm.doc.fabric_details :
              frm.doc.accessory_details || [];

    var total = 0;
    for (var i = 0; i < dtls.length; i++) {
        if (dtls[i].amount) {
            total += Number(dtls[i].amount);
        }
    }

    var discount = frm.doc.discount_details || [];
    var distotal = 0;
    for (var i = 0; i < discount.length; i++) {
        if (discount[i].amount) {
            distotal += Number(discount[i].amount);
        }
    }

    cur_frm.set_value("before_tax_amount", total + distotal);

    var oc = frm.doc.oc_details || [];
    var octotal = 0;
    for (var i = 0; i < oc.length; i++) {
        if (oc[i].amount) {
            octotal += Number(oc[i].amount);
        }
    }

    var tax = frm.doc.tax_details || [];
    var taxtotal = 0;
    for (var i = 0; i < tax.length; i++) {
        if (tax[i].amount) {
            taxtotal += Number(tax[i].amount);
        }
    }

    octotal = octotal || 0;
    distotal = distotal || 0;
    taxtotal = taxtotal || 0;

    var nettotal = Number(total) + Number(octotal) + Number(distotal) + Number(taxtotal);
    var igrandtotal = Math.round(nettotal);
    var round = (nettotal - igrandtotal) * -1;

    frm.set_value("sub_total", nettotal);
    frm.set_value("round_off", round);
    frm.set_value("grand_total", igrandtotal);
};

var calc_tax = function(frm) {
	
    clear_child_table(frm);
    var dtls = frm.doc.type === "Yarn" ? frm.doc.yarn_details :
              frm.doc.type === "Fabric" ? frm.doc.fabric_details :
              frm.doc.accessory_details || [];
    var subgrid = dtls;

    var tax;
    var oldtax;
    var tax_items = [];

    for (var i = 0; i < dtls.length; i++) {
        if (oldtax !== dtls[i].gst_per) {
            var total = 0;
            tax = dtls[i].gst_per;
            for (var j = 0; j < subgrid.length; j++) {
                if (tax === subgrid[j].gst_per) {
                    total += Number(subgrid[j].amount || 0);
                }
            }

            if (total > 0 && tax_items.indexOf(tax) === -1) {
                tax_items.push(tax);
                if (frm.doc.bp_tax_cat === "INTRA STATE") {
                    var r1 = frappe.model.add_child(cur_frm.doc, "Purchase Order Tax", "tax_details");
                    r1.gst_per = "CGST";
                    r1.rate = tax / 2;
                    r1.amount = (total * (tax / 2) * 0.01).toFixed(2);
                    frm.refresh_field('tax_details');

                    var r2 = frappe.model.add_child(cur_frm.doc, "Purchase Order Tax", "tax_details");
                    r2.gst_per = "SGST";
                    r2.rate = tax / 2;
                    r2.amount = (total * (tax / 2) * 0.01).toFixed(2);
                    frm.refresh_field('tax_details');
                }
                if (frm.doc.bp_tax_cat === "INTER STATE") {
                    var r1 = frappe.model.add_child(cur_frm.doc, "Purchase Order Tax", "tax_details");
                    r1.gst_per = "IGST";
                    r1.rate = tax;
                    r1.amount = (total * tax * 0.01).toFixed(2);
                    frm.refresh_field('tax_details');
                }
            }
            oldtax = tax;
        }
    }
    grand_total(frm);
};

var clear_child_table = function(frm) {
    cur_frm.clear_table("tax_details");
    cur_frm.refresh_fields();
};

var update_po = function(frm) {
    var blsqty = 0;
    var qty = 0;

    if (frm.doc.type === "Fabric") {
        var dtls = frm.doc.fabric_details || [];
        for (var i = 0; i < dtls.length; i++) {
            blsqty += Number(dtls[i].po_qty || 0);
            qty += Number(dtls[i].qty || 0);
        }
    }
    if (frm.doc.type === "Accessory") {
        var dtls = frm.doc.accessory_details || [];
        for (var i = 0; i < dtls.length; i++) {
            blsqty += Number(dtls[i].po_qty || 0);
            qty += Number(dtls[i].qty || 0);
        }
    }
    if (frm.doc.type === "Yarn") {
        var dtls = frm.doc.yarn_details || [];
        for (var i = 0; i < dtls.length; i++) {
            blsqty += Number(dtls[i].po_qty || 0);
            qty += Number(dtls[i].weight || 0);
        }
    }

    if (blsqty === qty) {
        frappe.call({
            method: "regent.purchase.client.update_opo_status",
            args: { "pono": frm.doc.pono, "strstatus": '1' },
            callback: function(r) {
                if (!r.exc && r.message) {
                    var status = r.message[0];
                }
            }
        });
    }
};

var qty_checking = function(frm) {
 
};