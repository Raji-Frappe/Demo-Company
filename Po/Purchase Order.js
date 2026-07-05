

var mill = "";
var d_date = 0;
var weight = 0;

frappe.ui.form.on("PO", {
	
    company: function(frm) {
    },
    refresh: function(frm){
      if (frm.doc.type === "Yarn") {
        frm.fields_dict["yarn_details"].grid.toggle_enable("yarn", frm.doc.general_order);
        
        frm.fields_dict["yarn_details"].grid.toggle_enable("mill", frm.doc.general_order);
        
      }
      if (frm.doc.type === "Fabric") {
        frm.fields_dict["fabric_details"].grid.toggle_enable("fabric", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("colour", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("gsm", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("uom", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("dia", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("qty", frm.doc.general_order);
      }
    },
    general_order: function(frm){
      if (frm.doc.type === "Yarn") {
        frm.fields_dict["yarn_details"].grid.toggle_enable("yarn", frm.doc.general_order);
        frm.fields_dict["yarn_details"].grid.toggle_enable("panel", frm.doc.general_order);
        frm.fields_dict["yarn_details"].grid.toggle_enable("mill", frm.doc.general_order);
        frm.fields_dict["yarn_details"].grid.toggle_enable("weight", frm.doc.general_order);
      }
      if (frm.doc.type === "Fabric") {
        frm.fields_dict["fabric_details"].grid.toggle_enable("fabric", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("colour", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("gsm", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("uom", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("dia", frm.doc.general_order);
        frm.fields_dict["fabric_details"].grid.toggle_enable("qty", frm.doc.general_order);
      }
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

        frm.set_query('mill', 'yarn_details', () => {
            return {
                filters: {
                    mill: 1
                }
            };
        });

        frm.set_query('supplier', function() {
            return {
                filters: {
                    workflow_state: 'Approved'
                }
            };
        });

        frm.set_query('delivery_at', function() {
            return {
                filters: {
                    workflow_state: 'Approved'
                }
            };
        });

        frm.set_query('ord_entry_no', () => {
            return {
                query: "regent.purchase.client.get_not_complete_ordno",
                filters: {
                    "docstatus": 0
                }
            };
        });

        frm.set_query('acc_group', function() {
            var childTableData = frm.doc.ord_entry_no;
            var orderNoValue = null;

            if (childTableData && childTableData.length > 0) {
                orderNoValue = childTableData[0].order_no;
            }

            return {
                query: 'regent.purchase.client.get_filter_acc_group',
                filters: {
                    order_no: orderNoValue
                }
            };
        });
        if (frappe.session.user === "fabric1@sgapparels.com" ||  frappe.session.user === "fabric2@sgapparels.com") {
            let df = frappe.meta.get_docfield("PO", "type", frm.doc.name);

           
            df.options = ["Fabric", "Yarn"];

            frm.refresh_field("type");
        }
		if (frappe.session.user === "suguna@sgapparels.com" ||  frappe.session.user === "yugeshls@sgapparels.com" ||  frappe.session.user === "gobika@sgapparels.com") {
            let df = frappe.meta.get_docfield("PO", "type", frm.doc.name);

           
            df.options = ["Accessory"];

            frm.refresh_field("type");
        }

    },

    validate: function(frm) {
        weight_checking(frm);
        qty_checking(frm);
		calc_tax(frm);

        if (frm.doc.ord_entry_no) {
            frappe.call({
                method: "regent.knitting.client.get_complete_ordno",
                args: { "parent": 0 },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        var orderNoChildTable = frm.doc.ord_entry_no;
                        var orderNoNames = r.message.map(item => item.name);

                        for (var i = 0; i < orderNoChildTable.length; i++) {
                            var dtls = orderNoChildTable[i];
                            if (orderNoNames.includes(dtls.order_no)) {
                                frappe.msgprint("Please Check Order Entry Order No Completed Or Rejected: " + dtls.order_no);
                                frappe.validated = false;
                            }
                        }
                    }
                }
            });
        }
    },

    load_del_dtls: function(frm) {
        if (frm.doc.type === "Fabric") {
            load_fab_breakup(frm);
        }
        if (frm.doc.type === "Yarn") {
            load_yarn_breakup(frm);
        }
    },

    load_si: function(frm) {
        clear_details(frm);
        var batch = frm.doc.ord_entry_no;

        for (var i in batch) {
            load_si_details(frm, batch[i].order_no);
        }
    },

    load_details: function(frm) {
      
        var batch = frm.doc.ord_entry_no;

        for (var i in batch) {
            frappe.call({
                method: "regent.purchase.client.check_general_order",
                args: { "orderno": batch[i].order_no },
                async: false,
                callback: function(r) {
                    if (!r.exc && r.message) {
                        var style = r.message[0];
                        cur_frm.set_value("general_order", style['general_order']);
                    }
                }
            });

            if (frm.doc.general_order === '1') {
                var df1 = frappe.meta.get_docfield("Purchase Order Fabric Items", "panel", cur_frm.doc.name);
                var df2 = frappe.meta.get_docfield("Purchase Order Fabric Items", "fabric", cur_frm.doc.name);
                var df3 = frappe.meta.get_docfield("Purchase Order Fabric Items", "colour", cur_frm.doc.name);
                var df4 = frappe.meta.get_docfield("Purchase Order Fabric Items", "gsm", cur_frm.doc.name);
                var df5 = frappe.meta.get_docfield("Purchase Order Fabric Items", "dia", cur_frm.doc.name);
                df1.read_only = 0;
                df2.read_only = 0;
                df3.read_only = 0;
                df4.read_only = 0;
                df5.read_only = 0;
            } else {
                var df1 = frappe.meta.get_docfield("Purchase Order Fabric Items", "panel", cur_frm.doc.name);
                var df2 = frappe.meta.get_docfield("Purchase Order Fabric Items", "fabric", cur_frm.doc.name);
                var df3 = frappe.meta.get_docfield("Purchase Order Fabric Items", "colour", cur_frm.doc.name);
                var df4 = frappe.meta.get_docfield("Purchase Order Fabric Items", "gsm", cur_frm.doc.name);
                var df5 = frappe.meta.get_docfield("Purchase Order Fabric Items", "dia", cur_frm.doc.name);
                df1.read_only = 1;
                df2.read_only = 1;
                df3.read_only = 1;
                df4.read_only = 1;
                df5.read_only = 1;
            }

            load_dtls(frm, batch[i].order_no);
        }
    },

    gst_applicable: function(frm) {
        calc_tax(frm);
    },

    type: function(frm) {
        if (frm.doc.type === "Fabric") {
           
        }

    
    },

    after_workflow_action: function(frm) {
        if (frm.doc.workflow_state === 'Approved') {
            frm.set_value("approvedby", frappe.session.user);
            frm.save();
        }
    },update_rate: function(frm) {
    if (frm.doc.up_rate !== null && frm.doc.up_rate !== undefined) {
        let dtls = [];

        if (frm.doc.type === "Accessory") {
            dtls = frm.doc.accessory_details || [];
            dtls.forEach(function(row) {
                frappe.model.set_value(row.doctype, row.name, "rate", frm.doc.up_rate);
            });
        } else if (frm.doc.type === "Fabric") {
            dtls = frm.doc.fabric_details || [];
            dtls.forEach(function(row) {
                frappe.model.set_value(row.doctype, row.name, "rate", frm.doc.up_rate);
            });
        } else if (frm.doc.type === "Yarn") {
            dtls = frm.doc.yarn_details || [];
            dtls.forEach(function(row) {
                frappe.model.set_value(row.doctype, row.name, "rate", frm.doc.up_rate);
            });
        }
		frm.set_value("up_rate","")
    }
},
general_order: function(frm) {
        toggle_stock_column(frm);
    }




});

function toggle_stock_column(frm) {
    frappe.after_ajax(() => {
        const is_editable = cint(frm.doc.general_order) === 1;

        // -------- FABRIC DETAILS --------
        let fabric_grid = frm.fields_dict.fabric_details?.grid;
        if (fabric_grid) {
            ["panel", "fabric", "dia", "gsm", "plan_qty","colour"].forEach(f => {
                fabric_grid.toggle_enable(f, is_editable);

                
                frappe.meta.get_docfield("Purchase Order Fabric Items", f, frm.doc.name).read_only = !is_editable;
            });
            frm.refresh_field("fabric_details");
        }

        // -------- YARN DETAILS --------
        let yarn_grid = frm.fields_dict.yarn_details?.grid;
        if (yarn_grid) {
            ["yarn",  "plan_qty","weight","mill"].forEach(f => {
                yarn_grid.toggle_enable(f, is_editable);
                frappe.meta.get_docfield("Purchase Order Yarn Items", f, frm.doc.name).read_only = !is_editable;
            });
            frm.refresh_field("yarn_details");
        }

       
    });
}

frappe.ui.form.on("PO Yarn Print Dtls", {

    weight: function(frm, cdt, cdn) {
		calculate_yarn_sum_total(frm, cdt, cdn)
        calc_tax(frm);
		grand_total(frm);
       
    },
  gst_per: function(frm, cdt, cdn) {
		calculate_yarn_sum_total(frm, cdt, cdn)
        calc_tax(frm);
		grand_total(frm);
       
    },
    // bagwt: function(frm, cdt, cdn) {
		// calculate_yarn_sum_total(frm, cdt, cdn)
        // calc_tax(frm);
        
    // },

    rate: function(frm, cdt, cdn) {
      
        calc_tax(frm);
        
        final_total(frm);
        
    },

    amount: function(frm, cdt, cdn) {
       
        calc_tax(frm);
        final_total(frm);
        
    },

    yarn_sum_dtls_remove: function(frm, cdt, cdn) {
        final_total(frm);
    }
});

frappe.ui.form.on("Purchase Order Yarn Items", {
    button: function(frm, cdt, cdn) {
        get_yarn(frm, cdt, cdn);
    },

    
    weight: function(frm, cdt, cdn) {
        calculate_yarn_total(frm, cdt, cdn);
        
        grand_total(frm);
        get_budget_new(frm, cdt, cdn);
    },

    rate: function(frm, cdt, cdn) {
        calculate_yarn_total(frm, cdt, cdn);
        
        grand_total(frm);

        get_budget(frm, cdt, cdn);
    },

    amount: function(frm, cdt, cdn) {
        grand_total(frm);
      
        get_budget_new(frm, cdt, cdn);
    },

    yarn_details_add: function(frm, cdt, cdn) {
        var child = locals[cdt][cdn];
        frappe.model.set_value(cdt, cdn, "due_date", frm.doc.due_date);
    },

    yarn_details_remove: function(frm, cdt, cdn) {
        grand_total(frm);
       
    }
});

frappe.ui.form.on("Purchase Order Fabric Items", {
    button: function(frm, cdt, cdn) {
        get_fabric(frm, cdt, cdn);
    },

    qty: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        calc_tax(frm);
        grand_total(frm);
        get_budget_new(frm, cdt, cdn);
    },

    rate: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        calc_tax(frm);
        grand_total(frm);
        final_total(frm);
        get_budget_new(frm, cdt, cdn);
    },

    amount: function(frm, cdt, cdn) {
        calc_tax(frm);
        grand_total(frm);
        final_total(frm);
        get_budget_new(frm, cdt, cdn);
    },

    fabric_details_add: function(frm, cdt, cdn) {
        var child = locals[cdt][cdn];
        frappe.model.set_value(cdt, cdn, "due_date", frm.doc.due_date);
    },

    fabric_details_remove: function(frm, cdt, cdn) {
        final_total(frm);
        grand_total(frm);
    }
});

frappe.ui.form.on("Purchase Order Accessory Items", {
    qty: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        calc_tax(frm);
        grand_total(frm);
        get_budget_new(frm, cdt, cdn);
    },

    rate: function(frm, cdt, cdn) {
        calculate_total(frm, cdt, cdn);
        calc_tax(frm);
        grand_total(frm);
        final_total(frm);
        get_budget(frm, cdt, cdn);
    },

    amount: function(frm, cdt, cdn) {
        calc_tax(frm);
        grand_total(frm);
        final_total(frm);
    },

    accessory_details_add: function(frm, cdt, cdn) {
        frappe.model.set_value(cdt, cdn, "due_date", frm.doc.due_date);
    },

    accessory_details_remove: function(frm, cdt, cdn) {
        final_total(frm);
        grand_total(frm);
    }
});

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
    },

    charge_amount: function(frm, cdt, cdn) {
        calculate_tax_total(frm, cdt, cdn);
        final_total(frm);
    }
});

frappe.ui.form.on("Purchase Order Other Charges", {
    amount: function(frm, cdt, cdn) {
        final_total(frm);
    },

    charge_a: function(frm, cdt, cdn) {
        calculate_charges_per(frm, cdt, cdn);
    },

    percentage_oc: function(frm, cdt, cdn) {
        calculate_charges_per(frm, cdt, cdn);
        final_total(frm);
    }
});

var calculate_yarn_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    // frappe.model.set_value(cdt, cdn, "weight", (child.bags * child.bag_wt).toFixed(3));
    frappe.model.set_value(cdt, cdn, "amount", (child.weight * child.rate).toFixed(2));
    if (child.discount) {
        frappe.model.set_value(cdt, cdn, "amount", ((child.weight * child.rate) - (child.weight * child.rate) * child.discount * 0.01).toFixed(2));
    }
};

var calculate_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "amount", (child.qty * child.rate).toFixed(2));
    if (child.discount) {
        frappe.model.set_value(cdt, cdn, "amount", ((child.qty * child.rate) - (child.qty * child.rate) * child.discount * 0.01).toFixed(2));
    }
};

var calculate_discount_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "amount", (frm.doc.total_amount * 0.01 * child.percentage).toFixed(2));
};

var calculate_charges_per = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    var calculatedAmount = Number(child.charge_a) * (0.01 * Number(child.percentage_oc)).toFixed(2);
    var calc_amt = Number(child.charge_a) + Number(calculatedAmount);
    frappe.model.set_value(cdt, cdn, "amount", calc_amt);
};

var calculate_tax_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "amount", (frm.doc.before_tax_amount * 0.01 * child.rate).toFixed(2));
};

var grand_total = function(frm) {
    var total = 0;
    var iqty = 0;
	var blsqty = 0;

    if (frm.doc.type === "Yarn") {
        var yarn_details = frm.doc.yarn_details || [];
        for (var i = 0; i < yarn_details.length; i++) {
            total += Number(yarn_details[i].amount || 0);
            iqty += Number(yarn_details[i].weight || 0);
            blsqty += Number(yarn_details[i].plan_qty || 0);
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
    var blsqty1 = Number(blsqty);
    cur_frm.set_value("tot_bal_qty", blsqty1);
    cur_frm.set_value("total_qty", itQty);
    cur_frm.set_value("total_amount", nettotal);
    final_total(frm);
};

var final_total = function(frm) {
    var dtls = frm.doc.type === "Yarn" ? frm.doc.yarn_sum_dtls :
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

    cur_frm.set_value("before_tax_amount", total + distotal + (frm.doc.freight_charges || 0));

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

var qty_checking = function(frm) {
    if (frm.doc.type === "Fabric") {
        var dtls = frm.doc.fabric_details || [];
        for (var i = 0; i < dtls.length; i++) {
            if (dtls[i].qty) {
                if (Number(dtls[i].amount) === 0) {
                    msgprint('Rate is Mandatory!!! Row no: ' + dtls[i].idx);
                    validated = false;
                }
            }
        }
    }

    if (frm.doc.type === "Accessory") {
        var dtls = frm.doc.accessory_details || [];
        for (var i = 0; i < dtls.length; i++) {
            if (dtls[i].qty) {
                if (Number(dtls[i].amount) === 0) {
                    msgprint('Rate is Mandatory!!! Row no: ' + dtls[i].idx);
                    validated = false;
                }
            }
        }
    }

    if (frm.doc.type === "Yarn") {
        var dtls = frm.doc.yarn_details || [];
        for (var i = 0; i < dtls.length; i++) {
            if (dtls[i].weight) {
                if (Number(dtls[i].amount) === 0) {
                    msgprint('Rate is Mandatory!!! Row no: ' + dtls[i].idx);
                    validated = false;
                }
            }
        }
    }
};

var weight_checking = function(frm) {
    if (frm.doc.need_holiday === 1) {
        frappe.call({
            method: "regent.purchase.client.get_perod_cap_supp",
            args: { "supplier": frm.doc.supplier, "po_date": frm.doc.date, "due_date": frm.doc.due_date },
            callback: function(r) {
                if (!r.exc && r.message) {
                    var style = r.message[0];
                    var prod_per_cap = style['production_per_day_capacity'];
                    var wrk_days = style['working_days'];
                    var result = prod_per_cap * wrk_days;

                    if (frm.doc.total_qty > result) {
                        msgprint('Please check weight!!!');
                        validated = false;
                    }
                }
            }
        });
    }

    if (frm.doc.need_holiday === 0) {
        frappe.call({
            method: "regent.purchase.client.get_perod_cap_supp_wo_holdy",
            args: { "supplier": frm.doc.supplier, "po_date": frm.doc.date, "due_date": frm.doc.due_date },
            callback: function(r) {
                if (!r.exc && r.message) {
                    var style = r.message[0];
                    var prod_per_cap = style['production_per_day_capacity'];
                    var tot_days = style['total_days'];
                    var result = prod_per_cap * tot_days;

                    if (frm.doc.total_qty > result) {
                        msgprint('Please check weight!!!');
                        validated = false;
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

var load_dtls = function(frm, ordno) {
    if (frm.doc.type && frm.doc.date && frm.doc.due_date && ordno) {
        if (frm.doc.type === "Yarn") {
            frappe.call({
                method: "regent.purchase.client.get_oe_yarn_dtls",
                args: { "ord_entry_no": ordno },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        for (var i = 0; i < r.message.length; i++) {
                            var d = frm.add_child("yarn_details");
                            var item = r.message[i];
                            for (var key in item) {
                                if (!is_null(item[key])) {
                                    d.order_no = ordno;
                                    if (key === 'ref_no') d.ref_no = item[key];
                                    if (key === 'yarn') d.yarn = item[key];
                                    if (key === 'panel') d.panel = item[key];
                                    d.mill = frm.doc.supplier;
									// d.colour="CORA";
                                    if (key === 'item_code') d.item_code = item[key];
                                    if (key === 'item_name') d.item_name = item[key];
                                    if (key === 'balanceqty') d.plan_qty = item[key];
                                    if (key === 'stock') d.stock_qty = item[key];
                                    if (key === 'rate') d.rate = item[key];
                                    if (key === 'rate') d.planning_rate = item[key];
                                    d.amount = d.rate * d.weight;
                                    if (key === 'gst_per') d.gst_per = item[key];
                                    if (key === 'hsn') d.hsn = item[key];
                                }
                            }
                        }
                        frm.refresh_field("yarn_details");
                        grand_total(frm);
                        final_total(frm);
                    }
                }
            });
        }

        if (frm.doc.type === "Fabric") {
            frappe.call({
                method: "regent.purchase.client.get_oe_fabric_dtls",
                args: { "ord_entry_no": ordno },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        for (var i = 0; i < r.message.length; i++) {
                            var d = frm.add_child("fabric_details");
                            var item = r.message[i];
                            for (var key in item) {
                                if (!is_null(item[key])) {
                                    d.order_no = ordno;
                                    if (key === 'ref_no') d.ref_no = item[key];
                                    if (key === 'fabric') d.fabric = item[key];
                                    if (key === 'panel') d.panel = item[key];
                                    if (key === 'gsm') d.gsm = item[key];
                                    if (key === 'colour') d.colour = item[key];
                                    if (key === 'dia') d.dia = item[key];
                                    if (key === 'balanceqty') d.plan_qty = item[key];
                                    if (key === 'stock') d.stock_qty = item[key];
                                    if (key === 'item_code') d.item_code = item[key];
                                    if (key === 'item_name') d.item_name = item[key];
                                    if (key === 'gst_per') d.gst_per = item[key];
                                    if (key === 'hsn') d.hsn = item[key];
                                    if (key === 'uom') d.uom = item[key];
                                }
                            }
                        }
                        frm.refresh_field("fabric_details");
                        grand_total(frm);
                        final_total(frm);
                    }
                }
            });
        }

        if (frm.doc.type === "Accessory") {
			if (!frm.doc.acc_group) {
				frappe.throw("Please select Accessory Group");
			}


            frappe.call({
                method: "regent.purchase.client.get_oe_accessory_dtls",
                args: { "ord_entry_no": ordno, "type": frm.doc.accessory_type, "acc_grp": frm.doc.acc_group, "supplier": frm.doc.supplier },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        for (var i = 0; i < r.message.length; i++) {
                            var d = frm.add_child("accessory_details");
                            var item = r.message[i];
                            for (var key in item) {
                                if (!is_null(item[key])) {
                                    d.order_no = ordno;
                                    if (key === 'ref_no') d.ref_no = item[key];
                                    if (key === 'accessory') d.accessory = item[key];
                                    if (key === 'panel') d.panel = item[key];
                                    if (key === 'colour') d.colour = item[key];
                                    if (key === 'acc_colour') d.acc_colour = item[key];
                                    if (key === 'size') d.size = item[key];
                                    if (key === 'uom') d.uom = item[key];
                                    if (key === 'qty') d.qty = item[key];
                                    if (key === 'qty') d.plan_qty = item[key];
                                    if (key === 'rate') d.rate = item[key];
                                    if (key === 'acc_grp') d.acc_type = item[key];
                                    if (key === 'fibre_content') d.fibre_content = item[key];
                                    if (key === 'wc_code') d.wc_code = item[key];
                                    d.amount = d.rate * d.qty;
                                    if (key === 'gst_per') d.gst_per = item[key];
                                    if (key === 'hsn') d.hsn = item[key];
                                    if (key === 'style_no') d.style_no = item[key];
                                    if (key === 'spl_inst') d.type = item[key];
                                    if (key === 'attach_image') d.attach_aq_image = item[key];
                                }
                            }
                        }
                        frm.refresh_field("accessory_details");
                        grand_total(frm);
                        final_total(frm);
                    }
                }
            });
            if (ordno && frm.doc.accessory_type && frm.doc.acc_group) {
            frappe.call({
                method: "regent.purchase.client.get_oe_acce_refno_dtls",
                args: { "ord_entry_no": ordno, "type": frm.doc.accessory_type, "acc_grp": frm.doc.acc_group },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        for (var i = 0; i < r.message.length; i++) {
                            var d = frm.add_child("acc_ratio_refno_details");
                            var item = r.message[i];
                            for (var key in item) {
                                if (!is_null(item[key])) {
                                    d.order_no = ordno;
                                    if (key === 'ref_no') d.ref_no = item[key];
                                }
                            }
                        }
                        frm.refresh_field("acc_ratio_refno_details");
                    }
                }
            });

            frappe.call({
                method: "regent.purchase.client.get_oe_acce_size_dtls",
                args: { "ord_entry_no": ordno, "type": frm.doc.accessory_type, "acc_grp": frm.doc.acc_group },
                callback: function(r) {
                    if (!r.exc && r.message) {
                        cur_frm.clear_table("acc_size_dtls");
                        for (var i = 0; i < r.message.length; i++) {
                            var d = frm.add_child("acc_size_dtls");
                            var item = r.message[i];
                            for (var key in item) {
                                if (!is_null(item[key])) {
                                    if (key === 'size') d.size = item[key];
                                    if (key === 'ref_no') d.ref_no = item[key];
                                }
                            }
                        }
                        frm.refresh_field("acc_size_dtls");
                    }
                }
            });
        }
        }
    }

    if (!frm.doc.type) {
        msgprint("Please check Type !!!");
    }
    if (!frm.doc.supplier) {
        msgprint("Please check Supplier !!!");
    }
    if (!frm.doc.due_date) {
        msgprint("Please check Due Date !!!");
    }
    if (!frm.doc.date) {
        msgprint("Please check Date !!!");
    }
};

var load_si_details = function(frm, ordno) {
    if (frm.doc.type === "Accessory") {
        frappe.call({
            method: "regent.purchase.client.get_si_accessory_dtls",
            args: { "ord_entry_no": ordno, "type": frm.doc.accessory_type, "acc_grp": frm.doc.acc_group, "supplier": frm.doc.supplier },
            callback: function(r) {
                if (!r.exc && r.message) {
                    for (var i = 0; i < r.message.length; i++) {
                        var d = frm.add_child("accessory_details");
                        var item = r.message[i];
                        for (var key in item) {
                            if (!is_null(item[key])) {
                                d.order_no = ordno;
                                if (key === 'ref_no') d.ref_no = item[key];
                                if (key === 'accessory') d.accessory = item[key];
                                if (key === 'panel') d.panel = item[key];
                                if (key === 'colour') d.colour = item[key];
                                if (key === 'size') d.size = item[key];
                                if (key === 'uom') d.uom = item[key];
                                if (key === 'qty') d.qty = item[key];
                                if (key === 'qty') d.plan_qty = item[key];
                                if (key === 'rate') d.rate = item[key];
                                d.amount = d.rate * d.qty;
                                if (key === 'gst_per') d.gst_per = item[key];
                                if (key === 'hsn') d.hsn = item[key];
                                if (key === 'attach_image') d.attach_aq_image = item[key];
                                if (key === 'buyer_colour') d.po_colour = item[key];
                                if (key === 'po_season') d.po_season = item[key];
                                if (key === 'mrp') d.mrp = item[key];
                                if (key === 'item_code') d.po_item_code = item[key];
                                if (key === 'ean_code') d.ean_code = item[key];
                                if (key === 'order_ref_no') d.po_style = item[key];
                            }
                        }
                    }
                    frm.refresh_field("accessory_details");
                    grand_total(frm);
                    final_total(frm);
                }
            }
        });
    }
};

var get_yarn = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    if (child.order_no && child.panel) {
        frappe.call({
            method: "regent.purchase.client.get_oe_oneyarn_dtls",
            args: { "name": child.order_no, "panel": child.panel },
            callback: function(r) {
                if (!r.exc && r.message) {
                    var uom = r.message[0];
                    frappe.model.set_value(cdt, cdn, "ref_no", uom['ref_no']);
                    frappe.model.set_value(cdt, cdn, "yarn", uom['yarn']);
                    frappe.model.set_value(cdt, cdn, "mill", frm.doc.supplier);
                    frappe.model.set_value(cdt, cdn, "item_code", uom['item_code']);
                    frappe.model.set_value(cdt, cdn, "item_name", uom['item_name']);
                    frappe.model.set_value(cdt, cdn, "plan_qty", uom['balanceqty']);
                    frappe.model.set_value(cdt, cdn, "rate", uom['rate']);
                    frappe.model.set_value(cdt, cdn, "gst_per", uom['gst_per']);
                    frappe.model.set_value(cdt, cdn, "hsn", uom['hsn']);
                    frappe.model.set_value(cdt, cdn, "amount", child.rate * child.weight);
                }
                grand_total(frm);
                final_total(frm);
            }
        });
    }
};

var get_fabric = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    if (child.order_no && child.panel) {
        frappe.call({
            method: "regent.purchase.client.get_oe_onefabric_dtls",
            args: { "name": child.order_no, "panel": child.panel },
            callback: function(r) {
                if (!r.exc && r.message) {
                    var uom = r.message[0];
                    frappe.model.set_value(cdt, cdn, "ref_no", uom['ref_no']);
                    frappe.model.set_value(cdt, cdn, "fabric", uom['fabric']);
                    frappe.model.set_value(cdt, cdn, "gsm", uom['gsm']);
                    frappe.model.set_value(cdt, cdn, "colour", uom['colour']);
                    frappe.model.set_value(cdt, cdn, "dia", uom['dia']);
                    frappe.model.set_value(cdt, cdn, "plan_qty", (uom['balanceqty'] + child.qty));
                    frappe.model.set_value(cdt, cdn, "item_code", uom['item_code']);
                    frappe.model.set_value(cdt, cdn, "item_name", uom['item_name']);
                    frappe.model.set_value(cdt, cdn, "gst_per", uom['gst_per']);
                    frappe.model.set_value(cdt, cdn, "uom", uom['uom']);
                    frappe.model.set_value(cdt, cdn, "hsn", uom['hsn']);
                    frappe.model.set_value(cdt, cdn, "item_code", uom['item_code']);
                }
                grand_total(frm);
                final_total(frm);
            }
        });
    }
};

var calc_tax = function(frm) {
    clear_child_table(frm);
   
	 var dtls = frm.doc.type === "Yarn" ? frm.doc.yarn_sum_dtls :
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

            if (total > 0) {
                if (tax_items.indexOf(tax) === -1) {
                    tax_items.push(tax);

                    if (frm.doc.bp_tax_cat === "INTRA STATE") {
                        var r1 = frappe.model.add_child(cur_frm.doc, "Purchase Order Tax", "tax_details");
                        r1.gst_per = "CGST";
                        r1.rate = tax / 2;
                        var temp = total * (tax / 2) * 0.01;
                        r1.amount = temp.toFixed(2);
                        frm.refresh_field('tax_details');

                        var r2 = frappe.model.add_child(cur_frm.doc, "Purchase Order Tax", "tax_details");
                        r2.gst_per = "SGST";
                        r2.rate = tax / 2;
                        var temp = total * (tax / 2) * 0.01;
                        r2.amount = temp.toFixed(2);
                        frm.refresh_field('tax_details');
                    }
                    if (frm.doc.bp_tax_cat === "INTER STATE") {
                        var r1 = frappe.model.add_child(cur_frm.doc, "Purchase Order Tax", "tax_details");
                        r1.gst_per = "IGST";
                        r1.rate = tax;
                        var temp = total * tax * 0.01;
                        r1.amount = temp.toFixed(2);
                        frm.refresh_field('tax_details');
                    }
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

var load_fab_breakup = function(frm) {
    var dtls = frm.doc.fabric_details || [];
    cur_frm.clear_table("po_breakup_details");

    for (var i in dtls) {
        var d = frm.add_child("po_breakup_details");
        d.fabric = dtls[i].fabric;
        d.colour = dtls[i].colour;
        d.gsm = dtls[i].gsm;
        d.dia = dtls[i].dia;
        d.po_qty = dtls[i].qty;
    }
    frm.refresh_field("po_breakup_details");
};

var load_yarn_breakup = function(frm) {
    var dtls = frm.doc.yarn_details || [];
    cur_frm.clear_table("po_breakup_details_yarn");

    for (var i in dtls) {
        var d = frm.add_child("po_breakup_details_yarn");
        d.yarn = dtls[i].yarn;
        d.colour = dtls[i].colour;
        d.mill = dtls[i].mill;
        d.po_qty = dtls[i].weight;
    }
    frm.refresh_field("po_breakup_details_yarn");
};

var breakup_validate = function(frm) {
    var del_tot = 0;
    var dtl = frm.doc.po_breakup_details || [];
    frm.refresh_field("po_breakup_details");

    for (var i in dtl) {
        del_tot = Number(dtl[i].kgs_1 || 0) + Number(dtl[i].kgs_2 || 0) + Number(dtl[i].kgs_3 || 0) + Number(dtl[i].kgs_4 || 0) + Number(dtl[i].kgs_5 || 0);
        if (Number(dtl[i].po_qty) !== del_tot) {
            validated = false;
            msgprint("Qty mismatch at Breakup listing!!!");
        }
    }
};

var breakup_validate_yarn = function(frm) {
    var del_tot = 0;
    var dtl = frm.doc.po_breakup_details_yarn || [];
    frm.refresh_field("po_breakup_details_yarn");

    for (var i in dtl) {
        del_tot = Number(dtl[i].kgs_1 || 0) + Number(dtl[i].kgs_2 || 0) + Number(dtl[i].kgs_3 || 0) + Number(dtl[i].kgs_4 || 0) + Number(dtl[i].kgs_5 || 0);
        if (Number(dtl[i].po_qty) !== del_tot) {
            validated = false;
            msgprint("Qty mismatch at Breakup listing!!!");
        }
    }
};

frappe.ui.form.on('PO Break Up', {
    kgs_1: function(frm, cdt, cdn) {
        calc_breakup_balance_1(frm, cdt, cdn);
    },

    kgs_2: function(frm, cdt, cdn) {
        calc_breakup_balance_2(frm, cdt, cdn);
    },

    kgs_3: function(frm, cdt, cdn) {
        calc_breakup_balance_3(frm, cdt, cdn);
    },

    kgs_4: function(frm, cdt, cdn) {
        calc_breakup_balance_4(frm, cdt, cdn);
    }
});

var calc_breakup_balance_1 = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_2", (child.po_qty - (child.kgs_1 || 0)).toFixed(3));
};

var calc_breakup_balance_2 = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_3", (child.po_qty - (child.kgs_1 || 0) - (child.kgs_2 || 0)).toFixed(3));
};

var calc_breakup_balance_3 = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_4", (child.po_qty - (child.kgs_1 || 0) - (child.kgs_2 || 0) - (child.kgs_3 || 0)).toFixed(3));
};

var calc_breakup_balance_4 = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_5", (child.po_qty - (child.kgs_1 || 0) - (child.kgs_2 || 0) - (child.kgs_3 || 0) - (child.kgs_4 || 0)).toFixed(3));
};

frappe.ui.form.on('PO Break Up Yarn', {
    kgs_1: function(frm, cdt, cdn) {
        calc_breakup_balance_1_Yarn(frm, cdt, cdn);
    },

    kgs_2: function(frm, cdt, cdn) {
        calc_breakup_balance_2_Yarn(frm, cdt, cdn);
    },

    kgs_3: function(frm, cdt, cdn) {
        calc_breakup_balance_3_Yarn(frm, cdt, cdn);
    },

    kgs_4: function(frm, cdt, cdn) {
        calc_breakup_balance_4_Yarn(frm, cdt, cdn);
    }
});

var calc_breakup_balance_1_Yarn = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_2", (child.po_qty - (child.kgs_1 || 0)).toFixed(3));
};

var calc_breakup_balance_2_Yarn = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_3", (child.po_qty - (child.kgs_1 || 0) - (child.kgs_2 || 0)).toFixed(3));
};

var calc_breakup_balance_3_Yarn = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_4", (child.po_qty - (child.kgs_1 || 0) - (child.kgs_2 || 0) - (child.kgs_3 || 0)).toFixed(3));
};

var calc_breakup_balance_4_Yarn = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    frappe.model.set_value(cdt, cdn, "kgs_5", (child.po_qty - (child.kgs_1 || 0) - (child.kgs_2 || 0) - (child.kgs_3 || 0) - (child.kgs_4 || 0)).toFixed(3));
};

var get_budget = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
    var pino = '';
    if (child.order_no && child.item_code && frm.doc.date) {
        frappe.call({
            method: "regent.purchase.client.get_pino",
            args: { "orderno": child.order_no },
            async: false,
            callback: (r) => {
                if (r.message.length > 0) {
                    var company = r.message[0];
                    pino = company['pino'];

                    if (pino) {
                        frappe.call({
                            method: "regent.purchase.client.get_pi_budget",
                            args: { "pino": pino, "item": child.item_code, "date": frm.doc.date },
                            async: false,
                            callback: (r) => {
                                if (r.message.length > 0) {
                                    var company = r.message[0];
                                    var balance = Number(company['balance']);
                                    var budget = Number(company['budget_value']);
                                    frappe.model.set_value(cdt, cdn, "budget_value", budget.toFixed(2));
                                    frappe.model.set_value(cdt, cdn, "budget_balance", balance.toFixed(2));
                                }
                            }
                        });
                    }
                }
            }
        });
    }
};

var get_budget_new = function(frm, cdt, cdn) {
    var budget_group = frm.doc.type === "Fabric" ? "Yarn To Grey" :
                      frm.doc.type === "Yarn" ? "Yarn To Grey" :
                      "Accessories";

    var child = locals[cdt][cdn];
    var pino = '';
    if (child.order_no && frm.doc.date) {
        frappe.call({
            method: "regent.purchase.client.get_pino",
            args: { "orderno": child.order_no },
            async: false,
            callback: (r) => {
                if (r.message.length > 0) {
                    var company = r.message[0];
                    pino = company['pino'];

                    if (pino && budget_group && frm.doc.date) {
                        frappe.call({
                            method: "regent.purchase.client.get_pi_budget_group",
                            args: { "pino": pino, "budget_group": budget_group, "date": frm.doc.date },
                            async: false,
                            callback: (r) => {
                                if (r.message.length > 0) {
                                    var company = r.message[0];
                                    var balance = Number(company['balance']);
                                    var budget = Number(company['budget_value']);
                                    frappe.model.set_value(cdt, cdn, "budget_value", budget.toFixed(2));
                                    frappe.model.set_value(cdt, cdn, "budget_balance", balance.toFixed(2));
                                }
                            }
                        });
                    }
                }
            }
        });
    }
};
frappe.ui.form.on('PO Yarn Print Dtls', {
   
    rate: function(frm, cdt, cdn) {
        calculate_row(frm, cdt, cdn);
    }
});
function calculate_row(frm, cdt, cdn) {
    let row = locals[cdt][cdn];


    /* ---- Amount calculation ---- */
    let weight = row.weight || 0;
    let rate = row.rate || 0;

    row.amount = weight * rate;

    frm.refresh_field('yarn_sum_dtls');
}




var calculate_yarn_sum_total = function(frm, cdt, cdn) {
    var child = locals[cdt][cdn];
   
    frappe.model.set_value(cdt, cdn, "amount", (child.weight * child.rate).toFixed(2));
    if (child.discount) {
        frappe.model.set_value(cdt, cdn, "amount", ((child.weight * child.rate) - (child.weight * child.rate) * child.discount * 0.01).toFixed(2));
    }
};