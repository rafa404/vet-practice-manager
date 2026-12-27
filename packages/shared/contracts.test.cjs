const {test} = require('node:test')
const assert = require('node:assert/strict')
const {PatientSchema, InvoiceLineItemSchema, UserSchema, PrescriptionItemSchema} = require('./dist')

test('patients require an owner', () => {
  assert.equal(PatientSchema.safeParse({name:'Pip',species:'Cat',sex:'Unknown'}).success,false)
})
test('negative charges and zero quantities are invalid', () => {
  assert.equal(InvoiceLineItemSchema.safeParse({description:'Demo',unitPrice:-2}).success,false)
  assert.equal(InvoiceLineItemSchema.safeParse({description:'Demo',quantity:0}).success,false)
})
test('unknown staff roles are rejected', () => {
  assert.equal(UserSchema.safeParse({name:'Staff',email:'visitor@example.invalid',role:'Other'}).success,false)
})
test('incomplete sample items cannot be printed', () => {
  assert.equal(PrescriptionItemSchema.safeParse({medicineName:'Demo'}).success,false)
})
