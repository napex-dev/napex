// A standard field only an insert may set, given another value and null: on clones, records whose Id was removed, queried and new records, by dot and by put.
public void put(String label, SObject c, String field, Object value) {
    try { c.put(field, value); System.debug(label + ' put ok'); } catch (Exception e) { System.debug(label + ' put ' + e.getTypeName() + ' ' + e.getMessage()); }
}
Account one = new Account(Name = 'so one');
Account two = new Account(Name = 'so two');
insert new List<Account>{ one, two };
insert new Attachment(ParentId = one.Id, Name = 'so.txt', Body = Blob.valueOf('so'));
Attachment f = [SELECT Id, ParentId, Name FROM Attachment WHERE ParentId = :one.Id];
try { Attachment c = f.clone(); c.ParentId = two.Id; System.debug('1 clone set other ok'); } catch (Exception e) { System.debug('1 ' + e.getMessage()); }
try { Attachment c = f.clone(); c.ParentId = null; System.debug('2 clone set null ok'); } catch (Exception e) { System.debug('2 ' + e.getMessage()); }
try { Attachment c = f.clone(true); c.Id = null; c.ParentId = two.Id; System.debug('3 idRemoved set other ok'); } catch (Exception e) { System.debug('3 ' + e.getMessage()); }
put('4 clone other', f.clone(), 'ParentId', two.Id);
try { Attachment c = f.clone(false, true, false, false); c.ParentId = two.Id; System.debug('7 deep clone set other ok'); } catch (Exception e) { System.debug('7 ' + e.getMessage()); }
try { Attachment c = new Attachment(ParentId = one.Id); c.ParentId = two.Id; System.debug('8 new set other ok'); } catch (Exception e) { System.debug('8 ' + e.getMessage()); }
try { Attachment c = new Attachment(Id = f.Id); c.ParentId = two.Id; System.debug('9 new with Id set ok'); } catch (Exception e) { System.debug('9 ' + e.getMessage()); }
put('10 new with Id', new Attachment(Id = f.Id), 'ParentId', two.Id);
try { Attachment c = f.clone(); c.ParentId = two.Id; insert c; System.debug('11 inserted under other ' + ([SELECT ParentId FROM Attachment WHERE Id = :c.Id].ParentId == two.Id)); } catch (Exception e) { System.debug('11 ' + e.getMessage()); }
Opportunity a = new Opportunity(Name = 'so a', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
Opportunity b = new Opportunity(Name = 'so b', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
insert new List<Opportunity>{ a, b };
Contact con = new Contact(LastName = 'so');
insert con;
insert new OpportunityContactRole(OpportunityId = a.Id, ContactId = con.Id);
OpportunityContactRole r = [SELECT Id, OpportunityId FROM OpportunityContactRole WHERE OpportunityId = :a.Id];
try { OpportunityContactRole c = r.clone(); c.OpportunityId = b.Id; System.debug('12 role clone set other ok'); } catch (Exception e) { System.debug('12 ' + e.getMessage()); }
put('13 role clone other', r.clone(), 'OpportunityId', b.Id);
Product2 product = new Product2(Name = 'so');
insert product;
insert new PricebookEntry(Product2Id = product.Id, Pricebook2Id = [SELECT Id FROM Pricebook2 WHERE IsStandard = true].Id, UnitPrice = 1, IsActive = true);
PricebookEntry e1 = [SELECT Id, Product2Id, Pricebook2Id FROM PricebookEntry WHERE Product2Id = :product.Id];
try { e1.Product2Id = product.Id; System.debug('14 entry queried set ok'); } catch (Exception e) { System.debug('14 ' + e.getMessage()); }
try { PricebookEntry c = e1.clone(); c.Product2Id = null; System.debug('15 entry clone set ok'); } catch (Exception e) { System.debug('15 ' + e.getMessage()); }
put('16 entry queried', e1, 'Product2Id', product.Id);
put('17 entry clone', e1.clone(), 'Product2Id', product.Id);
