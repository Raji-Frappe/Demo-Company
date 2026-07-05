from __future__ import unicode_literals
import frappe
from frappe.model.document import Document
import json
import frappe.utils
from frappe.utils import cstr, flt, getdate, cint, nowdate, add_days, get_link_to_form
from frappe import _
from six import string_types
from frappe.model.utils import get_fetch_values
from frappe.model.mapper import get_mapped_doc
from frappe.model.naming import set_name_by_naming_series
from regent.purchase.client import get_po_yarn_stock,get_pi_yarn_stock,get_po_fabric_stock,get_pi_fabric_stock,get_po_accessory_stock,get_pi_accessory_stock

class PI(Document):
    def validate(self):
        self.pi_validate()
        self.supplier_validate()
        self.supplier_invoice_validate()
        if self.type=='Yarn':
            self.yarn_pi_validate()
        if self.type=='Fabric':
            self.fab_pi_validate()
        if self.type=='Accessory':
            self.acc_pi_validate()

        for fab in self.fabric_details:
            if not fab.roll:
                frappe.throw(_('Invalid Rolls in Row No {}'.format(fab.idx)))
            if fab.roll=='0':
                frappe.throw(_('Invalid Rolls in Row No {}'.format(fab.idx)))
        if not self.is_new():
            self.add_rolls()
    def pi_validate(self):
        sle = frappe.db.get_values("PR", {'pino':self.name}, ["name"], as_dict=True)
        if sle:
            frappe.throw(("Return already raised, Can't able to edit this Inward").format(self.name))
    def supplier_invoice_validate(self):
        sbe = frappe.db.get_values("Supplier Invoice Item", {'receipt_no':self.name}, ["name"], as_dict=True)
        if sbe:
            frappe.throw(("Supplier Bill Entry already raised, Can't able to edit this Inward").format(self.name))        
            
    def yarn_pi_validate(self):
        for item in self.yarn_details:
            allowance = float(frappe.get_single('General Settings').yarn_allowance)
            pi_stock = get_pi_yarn_stock(self.pono,item.yarn,item.colour)

            po_stock = get_po_yarn_stock(self.pono,item.yarn,item.colour)


            if pi_stock:
                try:
                    pi_rpt = float(pi_stock[0]['weight'])
                except (TypeError, ValueError):
                    pi_rpt = 0
            else:
                pi_rpt = 0

            if po_stock:
                try:
                    po_rpt = float(po_stock[0]['weight'])
                except (TypeError, ValueError):
                    po_rpt = 0

            else:
                po_rpt = 0
            if self.is_new():
                pre_stock=float(0)
            else:
                pre_stock = float(frappe.db.get_value('Purchase Inward Yarn Items', {"parent": self.name,"idx" : item.idx }, 'weight'))

            # Check if stock is available
            if pi_rpt is not None:
                pi_qty = float(pi_rpt)
                po_qty = float(po_rpt)
                po_qty = po_qty + (po_qty * allowance *.01)
                cur_qty = float(item.weight)
                chk_qty=pi_qty-pre_stock+cur_qty
                if chk_qty>po_qty:
                    frappe.throw(_('Cannot allow more than Purchase order entry - Yarn :{0}'.format(item.yarn)))
            else:
                frappe.throw(_('plz check the conditions {0}'.format(item.yarn)))
                
    def fab_pi_validate(self):
        for item in self.fabric_details:
            allowance = float(frappe.get_single('General Settings').fabric_allowance)
            pi_stock = get_pi_fabric_stock(self.pono,item.fabric,item.colour,item.gsm,item.dia)

            po_stock = get_po_fabric_stock(self.pono,item.fabric,item.colour,item.gsm,item.dia)


            if pi_stock:
                try:
                    pi_rpt = float(pi_stock[0]['qty'])
                    # frappe.throw(_('{}'.format(pi_rpt)))
                except (TypeError, ValueError):
                    pi_rpt = 0
            else:
                pi_rpt = 0

            if po_stock:
                try:
                    po_rpt = float(po_stock[0]['qty'])
                except (TypeError, ValueError):
                    po_rpt = 0

            else:
                po_rpt = 0
            if self.is_new():
                pre_stock=float(0)
            else:
                pre_stock = float(frappe.db.get_value('Purchase Inward Fabric Items', {"parent": self.name,"idx" : item.idx }, 'qty'))

            # Check if stock is available
            if pi_rpt is not None:
                pi_qty = float(pi_rpt)
                po_qty = float(po_rpt)
                po_qty = po_qty + (po_qty * allowance *.01)
                cur_qty = float(item.qty)
                chk_qty=pi_qty-pre_stock+cur_qty
                if chk_qty>po_qty:
                    frappe.throw(_('Cannot allow more than Purchase order entry - Fabric :{0}'.format(item.fabric)))
            else:
                frappe.throw(_('plz check the conditions {0}'.format(item.fabric)))
                
    def acc_pi_validate(self):
        for item in self.accessory_details:
            if item.size:
                size = item.size
                
            else:
                size = '-'
                
            allowance = float(frappe.get_single('General Settings').acc_allowance)
            pi_stock = get_pi_accessory_stock(self.pono,item.accessory,size,item.uom)

            po_stock = get_po_accessory_stock(self.pono,item.accessory,size,item.uom)


            if pi_stock:
                try:
                    pi_rpt = float(pi_stock[0]['qty'])
                    # frappe.throw(_('{}'.format(pi_rpt)))
                except (TypeError, ValueError):
                    pi_rpt = 0
            else:
                pi_rpt = 0

            if po_stock:
                try:
                    po_rpt = float(po_stock[0]['qty'])
                except (TypeError, ValueError):
                    po_rpt = 0

            else:
                po_rpt = 0
            if self.is_new():
                pre_stock=float(0)
            else:
                pre_stock = float(frappe.db.get_value('Purchase Inward Accessory Items', {"parent": self.name,"idx" : item.idx }, 'qty'))

            # Check if stock is available
            if pi_rpt is not None:
                pi_qty = float(pi_rpt)
                po_qty = float(po_rpt)
                po_qty = po_qty + (po_qty * allowance *.01)
                cur_qty = float(item.qty)
                chk_qty=pi_qty-pre_stock+cur_qty
                if chk_qty>po_qty:               
                    frappe.throw(_('Cannot allow more than Purchase order entry - Accessory :{0}{1}'.format(item.accessory,po_qty)))
            else:
                frappe.throw(_('plz check the conditions {0}'.format(item.accessory)))

    def supplier_validate(self):
        sle = frappe.db.get_values("PO", {'name':self.pono}, ["supplier"], as_dict=True)
        for result in sle:
            # frappe.msgprint(_('{}'.format(result[0])))
            if (result['supplier']!=self.supplier):
                frappe.throw(("Supplier mismatch Please check"))

    def after_insert(self):
        self.add_rolls()

    def on_trash(self):
        for fab in self.roll_details:
            frappe.delete_doc("Purchase Fabric Rolls", fab.roll_no,ignore_permissions=True)
            frappe.db.commit()

    def add_rolls(self):
        if self.type=='Fabric':
            for fab in self.roll_details:
                roll_entry_validate=validate_roll_entry(fab.roll_no)
                # frappe.msgprint(_("{},{}".format(roll_entry_validate,fab.roll_no)))
                if roll_entry_validate:
                    # frappe.msgprint("test")
                    frappe.delete_doc("Purchase Fabric Rolls", fab.roll_no,ignore_permissions=True)
                    frappe.db.commit()
                # frappe.msgprint(_("{}".format(self.name)))
                roll = frappe.get_doc({
                    'doctype': 'Purchase Fabric Rolls',
                    'roll_no': fab.roll_no,
                    'order_no': fab.order_no,
                    'voucher_no': self.name,
                    'ref_no':fab.ref_no,
                    'panel': fab.panel,
                    'fabric': fab.fabric,
                    'colour':fab.colour,
                    'gsm':fab.gsm,
                    'dia':fab.dia,
                    'uom':fab.uom,
                    'weight':fab.weight
					})
                roll.insert(ignore_permissions=True)





    # frappe.msgprint({title: __('Notification'),indicator: 'green',message: __('Document updated successfully')});
            frappe.msgprint(("Roll Entry Created - for " + self.name ))

def validate_roll_entry(roll_no):
    result = frappe.db.sql("SELECT ifnull(voucher_no,0) as result FROM  `tabPurchase Fabric Rolls` WHERE roll_no=%(string1)s ",{'string1': roll_no})

    return result

@frappe.whitelist()

def make_yarn_bill_entry(source_name, target_doc=None):
    def set_missing_values(source, target):
        target.run_method("get_total")

    def update_item(obj, target, source_parent):
        target.uom='KGS'
        target.order_no = source_parent.ord_entry_no
        target.party_dc_no=source_parent.supp_refno
        target.party_dc_date=source_parent.supp_refdate
        target.doc_type="PI"
        target.warehouse=source_parent.warehouse
        # tax_cat = frappe.db.get_value("Supplier", source_parent.supplier, 's_taxcategory')
        # if tax_cat=="INTRA STATE":
        #     target.cgst=(obj.amount * (obj.gst_per/2)*0.01)
        #     target.sgst=(obj.amount * (obj.gst_per/2)*0.01)
        #     target.cgst_per=((obj.gst_per/2))
        #     target.sgst_per=((obj.gst_per/2))
        #     target.tax_amount= (obj.amount) + (target.cgst)+ (target.sgst)
        # if tax_cat=="INTER STATE":
        #     target.igst=(obj.amount * (obj.gst_per)*0.01)
        #     target.igst_per=(obj.gst_per)
        #     target.tax_amount= (obj.amount) + (target.igst)



    doclist = get_mapped_doc("PI", source_name, {
        "PI": {
            "doctype": "Supplier Invoice",
            "field_map": [

            ]
        },
        "Purchase Inward Yarn Items": {
            "doctype": "Supplier Invoice Item",
            "field_map": {
                'parent':'receipt_no',
                'item_code':'item_code',
                'item_name':'item_name',
                'rate':'rate',
                'weight':'received_qty',
                'weight':'qty',
                'yarn':'particular'

                # 'parent':'receipt_no',
                # 'item':'particular',
                # 'colour':'shade',
                # 'mill':'mill',
                # 'rate':'quote_rate',
                # 'weight':'qty'

            },
            "postprocess": update_item,
        }
    }, target_doc, set_missing_values)

    return doclist

@frappe.whitelist()

def make_fab_bill_entry(source_name, target_doc=None):
    def update_item(obj, target, source_parent):
        target.order_no = source_parent.ord_entry_no
        target.party_dc_no=source_parent.supp_refno
        target.party_dc_date=source_parent.supp_refdate
        target.doc_type="PI"
        target.warehouse=source_parent.warehouse

        # tax_cat = frappe.db.get_value("Supplier", source_parent.supplier, 's_taxcategory')
        # if tax_cat=="INTRA STATE":
        #     target.cgst=(float(obj.amount) * (float(obj.gst_per)/2)*0.01)
        #     target.sgst=(float(obj.amount) * (float(obj.gst_per)/2)*0.01)
        #     target.cgst_per=((float(obj.gst_per)/2))
        #     target.sgst_per=((float(obj.gst_per)/2))
        #     target.tax_amount= float(obj.amount) + (target.cgst)+ (target.sgst)
        # if tax_cat=="INTER STATE":
        #     target.igst=(float(obj.amount) * float(obj.gst_per)*0.01)
        #     target.igst_per=float(obj.gst_per)
        #     target.tax_amount= float(obj.amount) + float(target.igst)

    doclist = get_mapped_doc("PI", source_name, {
        "PI": {
            "doctype": "Supplier Invoice",
            "field_map": [

            ]
        },
        "Purchase Inward Fabric Items": {
            "doctype": "Supplier Invoice Item",
            "field_map": {
                'parent':'receipt_no',
                'fabric':'particular',
                'item_code':'item_code',
                'order_no':'order_no',
                'order_no':'order_no1',
                'item_name':'item_name',
                'rate':'rate',
                'qty':'received_qty',
                'uom':'uom'

            },
            "postprocess": update_item,
        }
    }, target_doc)

    return doclist

@frappe.whitelist()

def make_acc_bill_entry(source_name, target_doc=None):
    doclist = get_mapped_doc("PI", source_name, {
        "PI": {
            "doctype": "Bill Entry",
            "field_map": [
                # ['total_qty','total_psc_qty'],
                 # ['total_amount','total_psc_amount'],
                 # ['bill_entry_naming_series','naming_series']

            ]
        },
        "Purchase Inward Accessory Items": {
            "doctype": "Bill Entry Receipt Details",
            "field_map": [
                ['parent','receipt_no'],
                ['accessory','particular'],
                ['colour','shade'],
                ['qty','qty'],

            ]
        }
    }, target_doc)

    return doclist
