# -*- coding: utf-8 -*-
# Copyright (c) 2021, Regent and contributors
# For license information, please see license.txt

from __future__ import unicode_literals
import frappe
import math
from frappe.model.document import Document
from frappe import msgprint, _

class PO(Document):
    def validate(self):
        if self.type=='Yarn' and self.general_order == 0:
            self.yarn_validate()
           

        if self.type=='Fabric' and self.general_order == 0:
            self.fabric_validate()
           

        if self.type=='Accessory' and self.general_order == 0:
            self.acc_validate()
            
        if self.general_order == 0:
            self.get_order_no()
       
        
    @frappe.whitelist()
    def load_yarn_summary(self):
        BAG_WT = 60

        grouped = {}

       
        for row in self.yarn_details:
            key = (row.yarn, row.colour)

            if key not in grouped:
                grouped[key] = {
                    "yarn": row.yarn,
                    "colour": row.colour,
                    "gst_per":row.gst_per,
                    "weight": 0,
                    "rate": row.rate or 0  
                }

            grouped[key]["weight"] += float(row.weight or 0)

       
        self.yarn_sum_dtls = []

       
        for key, data in grouped.items():
            total_weight = data["weight"]
            rate = data["rate"]
            gst = data["gst_per"]

           
            raw_bags = total_weight / BAG_WT if BAG_WT else 0
            rounded_bags = math.ceil(raw_bags)  

            # ---- AMOUNT CALCULATION ----
            amount = total_weight * rate

            self.append("yarn_sum_dtls", {
                "yarn": data["yarn"],
                "colour": data["colour"],
                "weight": total_weight,
                "bagwt": BAG_WT,
                "gst_per": gst,
                "bags": rounded_bags,
                "round_bag": 0,  
                "rate": rate,
                "amount": amount
            })

    def yarn_validate(self):
        allowance  = float(frappe.db.get_single_value('General Settings', 'yarn_allowance'))
        for i in self.yarn_details:
            ord_allowance = float(frappe.db.get_value('Order Entry', i.order_no, 'excess'))

            allowance+=ord_allowance
            allow_wt=round(float(i.plan_qty) + (float(i.plan_qty)*float(allowance)*.01),2)
            if(float(i.weight)>float(allow_wt)):
                frappe.throw(_('PO Qty goes more than Planning Qty!!! Row no: {0}'.format(i.idx)))

    def fabric_validate(self):
        allowance  = float(frappe.db.get_single_value('General Settings', 'fabric_allowance'))
        for i in self.fabric_details:
            ord_allowance = float(frappe.db.get_value('Order Entry', i.order_no, 'excess'))

            allowance+=ord_allowance
            allow_wt=round(float(i.plan_qty) + (float(i.plan_qty)*allowance*.01),2)
            if(float(i.qty)>allow_wt):
                frappe.throw(_('PO Qty goes more than Planning Qty!!! Row no: {0}'.format(i.idx)))

    def acc_validate(self):
        allowance  = float(frappe.db.get_single_value('General Settings', 'acc_allowance'))
        for i in self.accessory_details:
            ord_allowance = float(frappe.db.get_value('Order Entry', i.order_no, 'excess'))

            allowance+=ord_allowance
            plan_qty = float(i.plan_qty or 0)
            allow_wt = round(plan_qty + (plan_qty * allowance * .01), 2)
            if(i.qty>i.plan_qty):
                frappe.throw(_('PO Qty goes more than Planning Qty!!! Row no: {0}'.format(i.idx)))

   
    def get_order_no(self):
        if not self.general_order:
            order_no=''
            ref_no=''
            if self.type=='Yarn':
                for i in self.yarn_details:
                    order_no+=i.order_no
                    ref_no+=i.ref_no

            if self.type=='Fabric':
                for i in self.fabric_details:
                    order_no+=i.order_no
                    ref_no+=i.ref_no

            if self.type=='Accessory':
                for i in self.accessory_details:
                    order_no+=i.order_no
                    ref_no+=i.ref_no

            self.order_nos=order_no
            self.ref_nos=ref_no

    def budget_validate(self):
        po_value=0
        budget_value=0
        if self.type=='Yarn':
            for i in self.yarn_details:
                if float(i.budget_balance)==0:
                    frappe.throw(_('Budget value not allocated,Please check!!! Row no: {0}'.format(i.idx)))

                budget_balance=float(i.budget_balance)

                if not self.is_new():
                    budget_balance += frappe.db.get_value('Purchase Order Yarn Items', {'parent':self.name}, 'amount')
                if float(i.amount)>float(budget_balance):
                    frappe.throw(_('Cannot allow more than budget value!!! Row no: {0}'.format(i.idx)))


    def on_update(self):
        if self.workflow_state =='Approved':
            check_state(self)

@frappe.whitelist()
def check_state(self):

    for i in self.ord_entry_no:
        item = frappe.db.sql("select tm.name,tm.workflow_state from `tabBudget Allocation` tm left join `tabProforma Invoice Details` tx on tm.pi_no=tx.parent left join `tabOrder Entry` oe on tx.ordnum=oe.order_conform_num where oe.name=%(string1)s and tm.workflow_state='Approval Pending'  group by tm.name,oe.name",{'string1': i.order_no}, as_dict=1)

        if item:
            frappe.throw(_('{} need to Approve'.format(item[0]['name'])))
